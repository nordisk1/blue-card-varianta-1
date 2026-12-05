BEGIN;

CREATE OR REPLACE FUNCTION public.record_signup_privacy_acknowledgement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_provider text := COALESCE(NEW.raw_app_meta_data->>'provider', 'email');
BEGIN
  IF v_provider <> 'email' THEN
    -- Social identities are authenticated successfully, but do not receive a
    -- privacy acknowledgement here. PrivacyGate requires the user to confirm
    -- both consent options before any profile can be saved or used.
    RETURN NEW;
  END IF;

  IF NEW.raw_user_meta_data->>'privacy_policy_version' IS DISTINCT FROM '2026-12-05-v2'
     OR NEW.raw_user_meta_data->>'profile_promotion_version' IS DISTINCT FROM '2026-12-05-v2' THEN
    RAISE EXCEPTION 'Confirmarea informării, promovării și contactării este necesară.';
  END IF;

  INSERT INTO public.privacy_acknowledgements (user_id, privacy_notice_version, profile_promotion_version)
  VALUES (NEW.id, '2026-12-05-v2', '2026-12-05-v2');
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.record_signup_privacy_acknowledgement() FROM PUBLIC, anon, authenticated;

COMMIT;
