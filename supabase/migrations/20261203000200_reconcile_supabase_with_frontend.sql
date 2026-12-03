-- Reconcile the Supabase schema and security policies with the current frontend.
-- This migration is intentionally additive and idempotent: no existing user data
-- is deleted.

-- =====================================================================
-- 1. Profile columns and entitlement protection
-- =====================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS website text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS founded_year integer,
  ADD COLUMN IF NOT EXISTS services text[],
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS account_status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS marketplace_access boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS blue_card_active boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS referral_code text,
  ADD COLUMN IF NOT EXISTS is_blue_card_member boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS blue_card_since timestamptz,
  ADD COLUMN IF NOT EXISTS can_vote boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS can_answer boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS can_propose_sanctions boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS can_delegate boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_special_member boolean NOT NULL DEFAULT false;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_account_status_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_account_status_check
  CHECK (account_status IN ('pending_payment', 'active', 'past_due', 'canceled'))
  NOT VALID;

CREATE OR REPLACE FUNCTION public.protect_profile_account_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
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
      NEW.is_blue_card_member := false;
      NEW.blue_card_since := NULL;
      NEW.can_vote := false;
      NEW.can_answer := false;
      NEW.can_propose_sanctions := false;
      NEW.can_delegate := false;
      NEW.is_special_member := false;
    ELSE
      NEW.account_category := OLD.account_category;
      NEW.account_status := OLD.account_status;
      NEW.marketplace_access := OLD.marketplace_access;
      NEW.blue_card_active := OLD.blue_card_active;
      NEW.is_blue_card_member := OLD.is_blue_card_member;
      NEW.blue_card_since := OLD.blue_card_since;
      NEW.can_vote := OLD.can_vote;
      NEW.can_answer := OLD.can_answer;
      NEW.can_propose_sanctions := OLD.can_propose_sanctions;
      NEW.can_delegate := OLD.can_delegate;
      NEW.is_special_member := OLD.is_special_member;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_account_status ON public.profiles;
CREATE TRIGGER protect_profile_account_status
BEFORE INSERT OR UPDATE OF
  account_category,
  account_status,
  marketplace_access,
  blue_card_active,
  is_blue_card_member,
  blue_card_since,
  can_vote,
  can_answer,
  can_propose_sanctions,
  can_delegate,
  is_special_member
ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_account_status();

-- =====================================================================
-- 2. Create a complete profile directly from validated signup metadata
-- =====================================================================

CREATE OR REPLACE FUNCTION public.handle_frontend_user_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_meta jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  v_category text := v_meta ->> 'account_category';
BEGIN
  -- OAuth or password users without completed registration data can create the
  -- profile later through the frontend profile form.
  IF v_category NOT IN ('individual', 'company')
    OR NULLIF(btrim(v_meta ->> 'full_name'), '') IS NULL
    OR NULLIF(btrim(v_meta ->> 'phone'), '') IS NULL
    OR NULLIF(btrim(v_meta ->> 'county'), '') IS NULL
  THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.profiles (
    user_id,
    account_category,
    company_type,
    full_name,
    phone,
    county,
    city,
    age,
    profession,
    cui,
    address,
    administrator,
    website,
    email,
    founded_year,
    services,
    bio,
    profile_completed,
    account_status
  )
  VALUES (
    NEW.id,
    v_category,
    NULLIF(v_meta ->> 'company_type', ''),
    btrim(v_meta ->> 'full_name'),
    btrim(v_meta ->> 'phone'),
    btrim(v_meta ->> 'county'),
    NULLIF(btrim(v_meta ->> 'city'), ''),
    CASE
      WHEN v_category = 'individual'
        AND (v_meta ->> 'age') ~ '^[0-9]+$'
      THEN (v_meta ->> 'age')::integer
      ELSE NULL
    END,
    CASE WHEN v_category = 'individual'
      THEN NULLIF(btrim(v_meta ->> 'profession'), '')
      ELSE NULL
    END,
    CASE WHEN v_category = 'company'
      THEN NULLIF(btrim(v_meta ->> 'cui'), '')
      ELSE NULL
    END,
    CASE WHEN v_category = 'company'
      THEN NULLIF(btrim(v_meta ->> 'address'), '')
      ELSE NULL
    END,
    CASE WHEN v_category = 'company'
      THEN NULLIF(btrim(v_meta ->> 'administrator'), '')
      ELSE NULL
    END,
    NULLIF(btrim(v_meta ->> 'website'), ''),
    NULLIF(btrim(v_meta ->> 'email'), ''),
    CASE
      WHEN (v_meta ->> 'founded_year') ~ '^[0-9]{4}$'
      THEN (v_meta ->> 'founded_year')::integer
      ELSE NULL
    END,
    CASE
      WHEN jsonb_typeof(v_meta -> 'services') = 'array'
      THEN ARRAY(SELECT jsonb_array_elements_text(v_meta -> 'services'))
      ELSE NULL
    END,
    NULLIF(btrim(v_meta ->> 'bio'), ''),
    true,
    CASE WHEN v_category = 'company' THEN 'pending_payment' ELSE 'active' END
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_frontend_auth_user_created ON auth.users;
CREATE TRIGGER on_frontend_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_frontend_user_signup();

-- =====================================================================
-- 3. Profile RLS: public active profiles, owner access, scoped admin access
-- =====================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.profiles TO anon, authenticated;
GRANT INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO service_role;

DROP POLICY IF EXISTS "public_select_profiles" ON public.profiles;
CREATE POLICY "public_select_profiles"
ON public.profiles FOR SELECT
TO anon, authenticated
USING (
  account_status = 'active'
  OR auth.uid() = user_id
  OR public.is_full_admin()
  OR public.can_manage_membership(user_id)
);

DROP POLICY IF EXISTS "insert_own_profile" ON public.profiles;
CREATE POLICY "insert_own_profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_profile" ON public.profiles;
CREATE POLICY "update_own_profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- =====================================================================
-- 4. Storage buckets aligned with the frontend upload limits
-- =====================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('profile-avatars', 'profile-avatars', true, 2097152,
    ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('portfolio-photos', 'portfolio-photos', true, 8388608,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('marketplace-photos', 'marketplace-photos', true, 8388608,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('feed-photos', 'feed-photos', true, 26214400,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']),
  ('magazine-media', 'magazine-media', true, 52428800,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']),
  ('blue-card-verification', 'blue-card-verification', false, 15728640,
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Profile avatars: every authenticated account may manage only its own folder.
DROP POLICY IF EXISTS "public_read_profile_avatars" ON storage.objects;
CREATE POLICY "public_read_profile_avatars"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'profile-avatars');

DROP POLICY IF EXISTS "insert_own_profile_avatars" ON storage.objects;
CREATE POLICY "insert_own_profile_avatars"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'profile-avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "update_own_profile_avatars" ON storage.objects;
CREATE POLICY "update_own_profile_avatars"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'profile-avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'profile-avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "delete_own_profile_avatars" ON storage.objects;
CREATE POLICY "delete_own_profile_avatars"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'profile-avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Public media: uploads stay restricted to the owner's UUID-prefixed folder.
DROP POLICY IF EXISTS "public_read_portfolio_photos" ON storage.objects;
CREATE POLICY "public_read_portfolio_photos"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'portfolio-photos');

DROP POLICY IF EXISTS "insert_own_portfolio_photos" ON storage.objects;
CREATE POLICY "insert_own_portfolio_photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'portfolio-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND account_status = 'active'
  )
);

DROP POLICY IF EXISTS "update_own_portfolio_photos" ON storage.objects;
CREATE POLICY "update_own_portfolio_photos"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'portfolio-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'portfolio-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "delete_own_portfolio_photos" ON storage.objects;
CREATE POLICY "delete_own_portfolio_photos"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'portfolio-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "public_read_feed_photos" ON storage.objects;
CREATE POLICY "public_read_feed_photos"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'feed-photos');

DROP POLICY IF EXISTS "member_insert_feed_photos" ON storage.objects;
CREATE POLICY "member_insert_feed_photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'feed-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND account_status = 'active'
  )
);

DROP POLICY IF EXISTS "delete_own_feed_photos" ON storage.objects;
CREATE POLICY "delete_own_feed_photos"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'feed-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "public_read_marketplace_photos" ON storage.objects;
CREATE POLICY "public_read_marketplace_photos"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'marketplace-photos');

DROP POLICY IF EXISTS "member_insert_marketplace_photos" ON storage.objects;
CREATE POLICY "member_insert_marketplace_photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'marketplace-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND EXISTS (
    SELECT 1
    FROM public.profiles seller
    WHERE seller.user_id = auth.uid()
      AND seller.account_status = 'active'
      AND (
        seller.marketplace_access
        OR NOT EXISTS (
          SELECT 1
          FROM public.marketplace_free_listing_claims claim
          WHERE claim.user_id = auth.uid()
        )
      )
  )
);

DROP POLICY IF EXISTS "delete_own_marketplace_photos" ON storage.objects;
CREATE POLICY "delete_own_marketplace_photos"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'marketplace-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "public_read_magazine_media" ON storage.objects;
CREATE POLICY "public_read_magazine_media"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'magazine-media');

DROP POLICY IF EXISTS "author_insert_magazine_media" ON storage.objects;
CREATE POLICY "author_insert_magazine_media"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'magazine-media'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "author_delete_magazine_media" ON storage.objects;
CREATE POLICY "author_delete_magazine_media"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'magazine-media'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Verification files remain private for the applicant and full administrators.
DROP POLICY IF EXISTS "blue_card_verification_upload_own" ON storage.objects;
CREATE POLICY "blue_card_verification_upload_own"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'blue-card-verification'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "blue_card_verification_read_own_or_admin" ON storage.objects;
CREATE POLICY "blue_card_verification_read_own_or_admin"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'blue-card-verification'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.is_full_admin()
  )
);

DROP POLICY IF EXISTS "blue_card_verification_delete_own" ON storage.objects;
CREATE POLICY "blue_card_verification_delete_own"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'blue-card-verification'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Ensure new profiles receive the points account even if an older trigger was
-- absent when they were created.
INSERT INTO public.affiliate_accounts (user_id, affiliate_points)
SELECT user_id, 0
FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;
