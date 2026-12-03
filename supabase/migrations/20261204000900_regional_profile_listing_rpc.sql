CREATE OR REPLACE FUNCTION public.get_regional_profiles()
RETURNS TABLE (
  user_id uuid,
  full_name text,
  county text,
  account_category text,
  blue_card_active boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_county text;
BEGIN
  SELECT role.county
  INTO v_county
  FROM public.user_access_roles role
  WHERE role.user_id = auth.uid()
    AND role.role_key = 'regional_representative';

  IF v_county IS NULL THEN
    RAISE EXCEPTION 'Regional representative access required';
  END IF;

  RETURN QUERY
  SELECT
    profile.user_id,
    profile.full_name,
    profile.county,
    profile.account_category,
    profile.blue_card_active
  FROM public.profiles profile
  WHERE profile.county = v_county
  ORDER BY profile.full_name;
END;
$$;

REVOKE ALL ON FUNCTION public.get_regional_profiles() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_regional_profiles() TO authenticated;
