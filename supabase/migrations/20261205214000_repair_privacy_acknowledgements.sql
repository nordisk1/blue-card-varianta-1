BEGIN;

CREATE TABLE IF NOT EXISTS public.privacy_acknowledgements (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  privacy_notice_version text NOT NULL,
  profile_promotion_version text NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.privacy_acknowledgements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.privacy_acknowledgements FROM anon;
GRANT SELECT ON public.privacy_acknowledgements TO authenticated;

DROP POLICY IF EXISTS read_own_privacy_acknowledgement
  ON public.privacy_acknowledgements;
CREATE POLICY read_own_privacy_acknowledgement
ON public.privacy_acknowledgements
FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.accept_current_privacy_policy()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Autentificarea este necesară.';
  END IF;

  INSERT INTO public.privacy_acknowledgements (
    user_id,
    privacy_notice_version,
    profile_promotion_version
  )
  VALUES (auth.uid(), '2026-12-05-v2', '2026-12-05-v2')
  ON CONFLICT (user_id) DO UPDATE
  SET privacy_notice_version = EXCLUDED.privacy_notice_version,
      profile_promotion_version = EXCLUDED.profile_promotion_version,
      accepted_at = now();
END;
$$;

CREATE OR REPLACE FUNCTION public.require_profile_privacy_acknowledgement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF COALESCE(auth.role(), '') = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.privacy_acknowledgements
    WHERE user_id = NEW.user_id
      AND privacy_notice_version = '2026-12-05-v2'
      AND profile_promotion_version = '2026-12-05-v2'
  ) THEN
    RAISE EXCEPTION 'Confirmă informarea privind publicarea și contactarea înainte de salvare.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_signup_privacy_acknowledgement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF COALESCE(NEW.raw_app_meta_data->>'provider', 'email') <> 'email' THEN
    RETURN NEW;
  END IF;

  IF NEW.raw_user_meta_data->>'privacy_policy_version' IS DISTINCT FROM '2026-12-05-v2'
     OR NEW.raw_user_meta_data->>'profile_promotion_version' IS DISTINCT FROM '2026-12-05-v2' THEN
    RAISE EXCEPTION 'Confirmarea informării, promovării și contactării este necesară.';
  END IF;

  INSERT INTO public.privacy_acknowledgements (
    user_id,
    privacy_notice_version,
    profile_promotion_version
  )
  VALUES (NEW.id, '2026-12-05-v2', '2026-12-05-v2')
  ON CONFLICT (user_id) DO UPDATE
  SET privacy_notice_version = EXCLUDED.privacy_notice_version,
      profile_promotion_version = EXCLUDED.profile_promotion_version,
      accepted_at = now();

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.record_signup_privacy_acknowledgement()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.require_profile_privacy_acknowledgement()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.accept_current_privacy_policy()
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_current_privacy_policy()
  TO authenticated;

DROP TRIGGER IF EXISTS record_signup_privacy_acknowledgement ON auth.users;
CREATE TRIGGER record_signup_privacy_acknowledgement
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.record_signup_privacy_acknowledgement();

DROP TRIGGER IF EXISTS require_profile_privacy_acknowledgement ON public.profiles;
CREATE TRIGGER require_profile_privacy_acknowledgement
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.require_profile_privacy_acknowledgement();

COMMIT;
