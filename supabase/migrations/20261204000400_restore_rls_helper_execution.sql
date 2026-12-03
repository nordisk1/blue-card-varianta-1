-- RLS policies for public pages call these SECURITY DEFINER predicates. The
-- functions do not expose records; they return authorization booleans based on
-- auth.uid() and the admin/role tables.

GRANT EXECUTE ON FUNCTION public.is_full_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_content_moderator() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_manage_membership(uuid) TO anon, authenticated;
