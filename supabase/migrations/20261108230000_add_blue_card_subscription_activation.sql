/*
Track paid Blue Card subscriptions for individual profiles and expose only the
active entitlement needed to distribute member posts in the public feed.
*/

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS blue_card_active boolean NOT NULL DEFAULT false;

UPDATE public.profiles AS profile
SET blue_card_active = true
WHERE EXISTS (
  SELECT 1
  FROM public.blue_card_members AS member
  WHERE member.user_id = profile.user_id
);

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
      NEW.marketplace_access := false;
      NEW.blue_card_active := false;
    ELSE
      NEW.account_category := OLD.account_category;
      NEW.account_status := OLD.account_status;
      NEW.marketplace_access := OLD.marketplace_access;
      NEW.blue_card_active := OLD.blue_card_active;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_account_status ON public.profiles;
CREATE TRIGGER protect_profile_account_status
BEFORE INSERT OR UPDATE OF account_status, account_category, marketplace_access, blue_card_active
ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_account_status();

CREATE TABLE IF NOT EXISTS public.blue_card_subscriptions (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_customer_id text,
  stripe_subscription_id text UNIQUE,
  status text NOT NULL,
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.blue_card_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.blue_card_subscriptions FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.blue_card_subscriptions TO service_role;
CREATE INDEX IF NOT EXISTS idx_blue_card_subscriptions_status
  ON public.blue_card_subscriptions(status);

CREATE OR REPLACE FUNCTION public.protect_blue_card_membership()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role'
    AND NOT EXISTS (
      SELECT 1 FROM public.admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  THEN
    RAISE EXCEPTION 'Blue Card membership is managed by verified payment or an administrator';
  END IF;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_blue_card_membership ON public.blue_card_members;
CREATE TRIGGER protect_blue_card_membership
BEFORE INSERT OR UPDATE OR DELETE ON public.blue_card_members
FOR EACH ROW EXECUTE FUNCTION public.protect_blue_card_membership();
