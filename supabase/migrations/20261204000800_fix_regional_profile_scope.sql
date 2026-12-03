CREATE OR REPLACE FUNCTION public.can_view_regional_profile(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_access_roles role
    JOIN public.profiles target ON target.user_id = p_user_id
    WHERE role.user_id = auth.uid()
      AND role.role_key = 'regional_representative'
      AND role.county = target.county
  );
$$;

REVOKE ALL ON FUNCTION public.can_view_regional_profile(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_regional_profile(uuid) TO authenticated;

DROP POLICY IF EXISTS "public_select_profiles" ON public.profiles;
CREATE POLICY "public_select_profiles"
ON public.profiles FOR SELECT
TO anon, authenticated
USING (
  account_status = 'active'
  OR auth.uid() = user_id
  OR public.is_full_admin()
  OR public.is_secondary_admin()
  OR public.can_view_regional_profile(user_id)
);
