CREATE TABLE IF NOT EXISTS public.user_access_roles (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role_key text NOT NULL CHECK (role_key IN ('moderator', 'regional_representative')),
  county text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role_key),
  CHECK (
    (role_key = 'regional_representative' AND county IS NOT NULL AND char_length(btrim(county)) > 0)
    OR (role_key = 'moderator' AND county IS NULL)
  )
);

ALTER TABLE public.user_access_roles ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.user_access_roles TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.user_access_roles FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_full_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_content_moderator()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.is_full_admin()
    OR EXISTS (
      SELECT 1
      FROM public.user_access_roles
      WHERE user_id = auth.uid()
        AND role_key = 'moderator'
    );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_membership(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.is_full_admin()
    OR EXISTS (
      SELECT 1
      FROM public.user_access_roles AS role
      JOIN public.profiles AS target_profile
        ON target_profile.user_id = p_user_id
      WHERE role.user_id = auth.uid()
        AND role.role_key = 'regional_representative'
        AND role.county = target_profile.county
    );
$$;

CREATE OR REPLACE FUNCTION public.get_user_access_assignments()
RETURNS TABLE (
  user_id uuid,
  email text,
  full_name text,
  county text,
  account_category text,
  is_admin boolean,
  is_moderator boolean,
  representative_county text,
  is_blue_card_member boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
  IF NOT public.is_full_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  RETURN QUERY
  SELECT
    users.id,
    users.email::text,
    COALESCE(profiles.full_name, users.raw_user_meta_data ->> 'full_name', users.email)::text,
    profiles.county,
    profiles.account_category,
    EXISTS (SELECT 1 FROM public.admin_users AS admins WHERE admins.user_id = users.id),
    EXISTS (
      SELECT 1
      FROM public.user_access_roles AS roles
      WHERE roles.user_id = users.id AND roles.role_key = 'moderator'
    ),
    (
      SELECT roles.county
      FROM public.user_access_roles AS roles
      WHERE roles.user_id = users.id AND roles.role_key = 'regional_representative'
    ),
    EXISTS (SELECT 1 FROM public.blue_card_members AS members WHERE members.user_id = users.id)
  FROM auth.users AS users
  LEFT JOIN public.profiles AS profiles ON profiles.user_id = users.id
  ORDER BY COALESCE(profiles.full_name, users.email);
END;
$$;

CREATE OR REPLACE FUNCTION public.set_user_access_role(
  p_user_id uuid,
  p_role text,
  p_enabled boolean,
  p_county text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_county text := NULLIF(btrim(p_county), '');
BEGIN
  IF auth.uid() IS NULL OR p_user_id IS NULL OR p_enabled IS NULL THEN
    RAISE EXCEPTION 'Invalid role assignment request';
  END IF;

  IF p_role = 'blue_card_member' THEN
    IF NOT public.can_manage_membership(p_user_id) THEN
      RAISE EXCEPTION 'Not authorized to manage membership in this county';
    END IF;

    IF p_enabled THEN
      INSERT INTO public.blue_card_members (user_id)
      VALUES (p_user_id)
      ON CONFLICT (user_id) DO NOTHING;
    ELSE
      DELETE FROM public.blue_card_members WHERE user_id = p_user_id;
    END IF;
    RETURN;
  END IF;

  IF NOT public.is_full_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  IF p_role = 'admin' THEN
    IF p_enabled THEN
      INSERT INTO public.admin_users (user_id)
      VALUES (p_user_id)
      ON CONFLICT (user_id) DO NOTHING;
    ELSE
      IF p_user_id = auth.uid() THEN
        RAISE EXCEPTION 'You cannot revoke your own administrator access';
      END IF;
      IF EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = p_user_id)
        AND (SELECT count(*) FROM public.admin_users) <= 1 THEN
        RAISE EXCEPTION 'The last administrator cannot be removed';
      END IF;
      DELETE FROM public.admin_users WHERE user_id = p_user_id;
    END IF;
    RETURN;
  END IF;

  IF p_role = 'moderator' THEN
    IF p_enabled THEN
      INSERT INTO public.user_access_roles (user_id, role_key, county)
      VALUES (p_user_id, p_role, NULL)
      ON CONFLICT (user_id, role_key)
      DO UPDATE SET county = NULL;
    ELSE
      DELETE FROM public.user_access_roles
      WHERE user_id = p_user_id AND role_key = p_role;
    END IF;
    RETURN;
  END IF;

  IF p_role = 'regional_representative' THEN
    IF p_enabled THEN
      IF v_county IS NULL THEN
        RAISE EXCEPTION 'A county is required for regional representatives';
      END IF;
      INSERT INTO public.user_access_roles (user_id, role_key, county)
      VALUES (p_user_id, p_role, v_county)
      ON CONFLICT (user_id, role_key)
      DO UPDATE SET county = EXCLUDED.county;
    ELSE
      DELETE FROM public.user_access_roles
      WHERE user_id = p_user_id AND role_key = p_role;
    END IF;
    RETURN;
  END IF;

  RAISE EXCEPTION 'Unsupported role';
END;
$$;

REVOKE ALL ON FUNCTION public.is_full_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_content_moderator() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_manage_membership(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_user_access_assignments() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_user_access_role(uuid, text, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_full_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_content_moderator() TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_manage_membership(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_access_assignments() TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_user_access_role(uuid, text, boolean, text) TO authenticated;

DROP POLICY IF EXISTS "select_own_or_admin_user_access_roles" ON public.user_access_roles;
CREATE POLICY "select_own_or_admin_user_access_roles"
ON public.user_access_roles FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR public.is_full_admin());

DROP POLICY IF EXISTS "select_all_admin_rows" ON public.admin_users;
CREATE POLICY "select_all_admin_rows"
ON public.admin_users FOR SELECT
TO authenticated
USING (public.is_full_admin());

DROP POLICY IF EXISTS "select_own_or_admin_membership" ON public.blue_card_members;
CREATE POLICY "select_own_or_admin_membership"
ON public.blue_card_members FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR public.can_manage_membership(user_id));

DROP POLICY IF EXISTS "admin_insert_membership" ON public.blue_card_members;
CREATE POLICY "admin_insert_membership"
ON public.blue_card_members FOR INSERT
TO authenticated
WITH CHECK (public.can_manage_membership(user_id));

DROP POLICY IF EXISTS "admin_delete_membership" ON public.blue_card_members;
CREATE POLICY "admin_delete_membership"
ON public.blue_card_members FOR DELETE
TO authenticated
USING (public.can_manage_membership(user_id));

DROP POLICY IF EXISTS "admin_select_content_reports" ON public.content_reports;
CREATE POLICY "admin_select_content_reports" ON public.content_reports FOR SELECT
TO authenticated
USING (public.is_content_moderator());

DROP POLICY IF EXISTS "admin_update_content_reports" ON public.content_reports;
CREATE POLICY "admin_update_content_reports" ON public.content_reports FOR UPDATE
TO authenticated
USING (public.is_content_moderator())
WITH CHECK (public.is_content_moderator());

DROP POLICY IF EXISTS "admin_delete_feed_posts" ON public.feed_posts;
CREATE POLICY "admin_delete_feed_posts" ON public.feed_posts FOR DELETE
TO authenticated
USING (public.is_content_moderator());

DROP POLICY IF EXISTS "admin_delete_feed_comments" ON public.feed_comments;
CREATE POLICY "admin_delete_feed_comments" ON public.feed_comments FOR DELETE
TO authenticated
USING (public.is_content_moderator());
