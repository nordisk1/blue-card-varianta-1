/*
Track monthly company subscriptions and keep unpaid company accounts private
and inactive until Stripe confirms the subscription through its webhook.
*/

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_status text NOT NULL DEFAULT 'active';

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_account_status_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_account_status_check
  CHECK (account_status IN ('pending_payment', 'active', 'past_due', 'canceled'));

CREATE OR REPLACE FUNCTION public.protect_profile_account_status()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.account_status := CASE
        WHEN NEW.account_category = 'company' THEN 'pending_payment'
        ELSE 'active'
      END;
    ELSE
      NEW.account_category := OLD.account_category;
      NEW.account_status := OLD.account_status;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_account_status ON public.profiles;
CREATE TRIGGER protect_profile_account_status
BEFORE INSERT OR UPDATE OF account_status, account_category ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_account_status();

DROP POLICY IF EXISTS "public_select_profiles" ON public.profiles;
CREATE POLICY "public_select_profiles"
ON public.profiles FOR SELECT
TO anon, authenticated
USING (account_status = 'active' OR auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_portfolio_works" ON public.portfolio_works;
CREATE POLICY "insert_own_portfolio_works"
ON public.portfolio_works FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.account_status = 'active'
  )
);

DROP POLICY IF EXISTS "update_own_portfolio_works" ON public.portfolio_works;
CREATE POLICY "update_own_portfolio_works"
ON public.portfolio_works FOR UPDATE
TO authenticated
USING (
  auth.uid() = user_id
  AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.account_status = 'active'
  )
)
WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.account_status = 'active'
  )
);

DROP POLICY IF EXISTS "insert_own_portfolio_photos" ON public.portfolio_photos;
CREATE POLICY "insert_own_portfolio_photos"
ON public.portfolio_photos FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.account_status = 'active'
  )
);

DROP POLICY IF EXISTS "insert_own_portfolio_photos" ON storage.objects;
CREATE POLICY "insert_own_portfolio_photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'portfolio-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.account_status = 'active'
  )
);

DROP POLICY IF EXISTS "public_select_portfolio_works" ON public.portfolio_works;
CREATE POLICY "public_select_portfolio_works"
ON public.portfolio_works FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.user_id = portfolio_works.user_id
      AND profiles.account_status = 'active'
  )
);

DROP POLICY IF EXISTS "public_select_portfolio_photos" ON public.portfolio_photos;
CREATE POLICY "public_select_portfolio_photos"
ON public.portfolio_photos FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.user_id = portfolio_photos.user_id
      AND profiles.account_status = 'active'
  )
);

DROP POLICY IF EXISTS "public_read_portfolio_photos" ON storage.objects;
CREATE POLICY "public_read_portfolio_photos"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (
  bucket_id = 'portfolio-photos'
  AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.user_id::text = (storage.foldername(name))[1]
      AND profiles.account_status = 'active'
  )
);

DROP POLICY IF EXISTS "public_select_feed_posts" ON public.feed_posts;
CREATE POLICY "public_select_feed_posts"
ON public.feed_posts FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.user_id = feed_posts.author_id
      AND profiles.account_status = 'active'
  )
);

CREATE TABLE IF NOT EXISTS public.company_subscriptions (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_customer_id text,
  stripe_subscription_id text UNIQUE,
  status text NOT NULL,
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.company_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.company_subscriptions FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.company_subscriptions TO service_role;

CREATE INDEX IF NOT EXISTS idx_company_subscriptions_status
  ON public.company_subscriptions(status);
