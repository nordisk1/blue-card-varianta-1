-- Public profile policies evaluate these boolean-only predicates. Neither
-- function exposes records; with no auth session they simply return false.
GRANT EXECUTE ON FUNCTION public.is_secondary_admin() TO anon;
GRANT EXECUTE ON FUNCTION public.can_view_regional_profile(uuid) TO anon;
