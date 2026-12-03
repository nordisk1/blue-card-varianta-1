-- A single owner account has unrestricted administrative powers. Delegated
-- roles remain scoped and cannot delete users, change Blue Card, alter balances,
-- reputation, or grant administrative access.

BEGIN;

ALTER TABLE public.user_access_roles
  DROP CONSTRAINT IF EXISTS user_access_roles_role_key_check,
  DROP CONSTRAINT IF EXISTS user_access_roles_role_key_fkey;

DO $$
BEGIN
  ALTER TABLE public.user_access_roles
    DROP CONSTRAINT IF EXISTS user_access_roles_check;
EXCEPTION WHEN undefined_object THEN
  NULL;
END $$;

ALTER TABLE public.user_access_roles
  ADD CONSTRAINT user_access_roles_role_key_check
  CHECK (role_key IN ('administrator_secondary', 'moderator', 'regional_representative')),
  ADD CONSTRAINT user_access_roles_assignment_shape_check
  CHECK (
    (role_key = 'regional_representative'
      AND county IS NOT NULL
      AND char_length(btrim(county)) > 0)
    OR
    (role_key IN ('administrator_secondary', 'moderator') AND county IS NULL)
  );

CREATE OR REPLACE FUNCTION public.is_full_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users admin
    JOIN auth.users users ON users.id = admin.user_id
    WHERE admin.user_id = auth.uid()
      AND lower(users.email) = 'nordiskgrup@gmail.com'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_secondary_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_access_roles role
    WHERE role.user_id = auth.uid()
      AND role.role_key = 'administrator_secondary'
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
    OR public.is_secondary_admin()
    OR EXISTS (
      SELECT 1
      FROM public.user_access_roles role
      WHERE role.user_id = auth.uid()
        AND role.role_key = 'moderator'
    );
$$;

-- Regional representatives may inspect, but may never award/revoke Blue Card.
CREATE OR REPLACE FUNCTION public.can_manage_membership(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.is_full_admin();
$$;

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

REVOKE ALL ON FUNCTION public.is_full_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_secondary_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_content_moderator() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_manage_membership(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_view_regional_profile(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_full_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_secondary_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_content_moderator() TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_manage_membership(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_regional_profile(uuid) TO authenticated;

DROP FUNCTION IF EXISTS public.get_user_access_assignments();

CREATE FUNCTION public.get_user_access_assignments()
RETURNS TABLE (
  user_id uuid,
  email text,
  full_name text,
  county text,
  account_category text,
  is_admin boolean,
  is_secondary_admin boolean,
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
    RAISE EXCEPTION 'Super administrator access required';
  END IF;

  RETURN QUERY
  SELECT
    users.id,
    users.email::text,
    COALESCE(profiles.full_name, users.raw_user_meta_data ->> 'full_name', users.email)::text,
    profiles.county,
    profiles.account_category,
    EXISTS (
      SELECT 1
      FROM public.admin_users admins
      JOIN auth.users owner ON owner.id = admins.user_id
      WHERE admins.user_id = users.id
        AND lower(owner.email) = 'nordiskgrup@gmail.com'
    ),
    EXISTS (
      SELECT 1 FROM public.user_access_roles roles
      WHERE roles.user_id = users.id AND roles.role_key = 'administrator_secondary'
    ),
    EXISTS (
      SELECT 1 FROM public.user_access_roles roles
      WHERE roles.user_id = users.id AND roles.role_key = 'moderator'
    ),
    (
      SELECT roles.county FROM public.user_access_roles roles
      WHERE roles.user_id = users.id AND roles.role_key = 'regional_representative'
    ),
    EXISTS (
      SELECT 1 FROM public.blue_card_members members
      WHERE members.user_id = users.id
    )
  FROM auth.users users
  LEFT JOIN public.profiles profiles ON profiles.user_id = users.id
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
  IF NOT public.is_full_admin() THEN
    RAISE EXCEPTION 'Super administrator access required';
  END IF;
  IF p_user_id IS NULL OR p_enabled IS NULL THEN
    RAISE EXCEPTION 'Invalid role assignment request';
  END IF;
  IF p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'The owner role cannot be changed here';
  END IF;
  IF p_role = 'administrator_secondary' THEN
    IF p_enabled THEN
      INSERT INTO public.user_access_roles (user_id, role_key, county)
      VALUES (p_user_id, p_role, NULL)
      ON CONFLICT (user_id, role_key) DO UPDATE SET county = NULL;
    ELSE
      DELETE FROM public.user_access_roles
      WHERE user_id = p_user_id AND role_key = p_role;
    END IF;
  ELSIF p_role = 'moderator' THEN
    IF p_enabled THEN
      INSERT INTO public.user_access_roles (user_id, role_key, county)
      VALUES (p_user_id, p_role, NULL)
      ON CONFLICT (user_id, role_key) DO UPDATE SET county = NULL;
    ELSE
      DELETE FROM public.user_access_roles
      WHERE user_id = p_user_id AND role_key = p_role;
    END IF;
  ELSIF p_role = 'regional_representative' THEN
    IF p_enabled THEN
      IF v_county IS NULL THEN
        RAISE EXCEPTION 'A county is required for regional representatives';
      END IF;
      INSERT INTO public.user_access_roles (user_id, role_key, county)
      VALUES (p_user_id, p_role, v_county)
      ON CONFLICT (user_id, role_key) DO UPDATE SET county = EXCLUDED.county;
    ELSE
      DELETE FROM public.user_access_roles
      WHERE user_id = p_user_id AND role_key = p_role;
    END IF;
  ELSE
    RAISE EXCEPTION 'Unsupported delegated role';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.get_user_access_assignments() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_user_access_role(uuid, text, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_access_assignments() TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_user_access_role(uuid, text, boolean, text) TO authenticated;

-- The entitlement trigger permits changes only from service_role or owner.
CREATE OR REPLACE FUNCTION public.protect_profile_account_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role'
    AND NOT public.is_full_admin()
  THEN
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

CREATE OR REPLACE FUNCTION public.admin_set_blue_card(
  p_user_id uuid,
  p_enabled boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_full_admin() THEN
    RAISE EXCEPTION 'Only the super administrator can change Blue Card status';
  END IF;
  IF p_user_id IS NULL OR p_enabled IS NULL THEN
    RAISE EXCEPTION 'User and status are required';
  END IF;

  UPDATE public.profiles
  SET blue_card_active = p_enabled,
      is_blue_card_member = p_enabled,
      blue_card_since = CASE WHEN p_enabled THEN COALESCE(blue_card_since, now()) ELSE NULL END,
      can_vote = p_enabled,
      can_answer = p_enabled,
      can_propose_sanctions = p_enabled,
      can_delegate = p_enabled,
      account_status = CASE
        WHEN p_enabled THEN 'active'
        ELSE account_status
      END,
      updated_at = now()
  WHERE user_id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;

  IF p_enabled THEN
    INSERT INTO public.blue_card_members (user_id)
    VALUES (p_user_id)
    ON CONFLICT (user_id) DO NOTHING;
  ELSE
    DELETE FROM public.blue_card_members WHERE user_id = p_user_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_blue_card(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_blue_card(uuid, boolean) TO authenticated;

CREATE TABLE IF NOT EXISTS public.profile_reputation_adjustments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  delta integer NOT NULL,
  note text NOT NULL CHECK (char_length(btrim(note)) BETWEEN 2 AND 500),
  granted_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profile_reputation_adjustments ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.profile_reputation_adjustments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profile_reputation_adjustments TO service_role;

DROP POLICY IF EXISTS "select_own_or_admin_reputation_adjustments"
  ON public.profile_reputation_adjustments;
CREATE POLICY "select_own_or_admin_reputation_adjustments"
ON public.profile_reputation_adjustments FOR SELECT
TO authenticated
USING (profile_user_id = auth.uid() OR public.is_full_admin());

CREATE OR REPLACE FUNCTION public.admin_adjust_profile_stats(
  p_user_id uuid,
  p_points_delta integer DEFAULT 0,
  p_reputation_delta integer DEFAULT 0,
  p_note text DEFAULT 'Ajustare manuală administrator'
)
RETURNS TABLE (points_balance integer, reputation_adjusted integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_points_balance integer;
  v_points_before integer;
  v_reputation_before integer;
BEGIN
  IF NOT public.is_full_admin() THEN
    RAISE EXCEPTION 'Only the super administrator can adjust points or reputation';
  END IF;
  IF p_user_id IS NULL OR coalesce(p_points_delta, 0) = 0 AND coalesce(p_reputation_delta, 0) = 0 THEN
    RAISE EXCEPTION 'At least one non-zero adjustment is required';
  END IF;
  IF coalesce(length(btrim(p_note)), 0) NOT BETWEEN 2 AND 500 THEN
    RAISE EXCEPTION 'A note between 2 and 500 characters is required';
  END IF;

  INSERT INTO public.affiliate_accounts (user_id, affiliate_points)
  VALUES (p_user_id, 0)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT affiliate_points INTO v_points_before
  FROM public.affiliate_accounts
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF v_points_before + coalesce(p_points_delta, 0) < 0 THEN
    RAISE EXCEPTION 'The adjustment cannot make the points balance negative';
  END IF;

  UPDATE public.affiliate_accounts
  SET affiliate_points = affiliate_points + coalesce(p_points_delta, 0),
      updated_at = now()
  WHERE user_id = p_user_id
  RETURNING affiliate_points INTO v_points_balance;

  IF coalesce(p_points_delta, 0) <> 0 THEN
    INSERT INTO public.affiliate_transactions (
      user_id, delta, balance_after, reason, reference_user_id, note
    )
    VALUES (
      p_user_id,
      p_points_delta,
      v_points_balance,
      'admin_adjustment',
      auth.uid(),
      btrim(p_note)
    );
  END IF;

  v_reputation_before := 0;
  IF coalesce(p_reputation_delta, 0) <> 0 THEN
    INSERT INTO public.profile_reputation_adjustments (
      profile_user_id, delta, note, granted_by
    )
    VALUES (
      p_user_id,
      p_reputation_delta,
      btrim(p_note),
      auth.uid()
    );
    v_reputation_before := p_reputation_delta;
  END IF;

  RETURN QUERY SELECT v_points_balance, v_reputation_before;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_adjust_profile_stats(uuid, integer, integer, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_profile_stats(uuid, integer, integer, text)
  TO authenticated;

CREATE OR REPLACE VIEW public.member_appreciation
WITH (security_invoker = true)
AS
SELECT user_id, greatest(0, sum(total))::int AS total
FROM (
  SELECT p.author_id AS user_id, count(*) AS total
  FROM public.feed_post_likes likes
  JOIN public.feed_posts p ON p.id = likes.post_id
  GROUP BY p.author_id
  UNION ALL
  SELECT p.seller_id AS user_id, count(*) AS total
  FROM public.marketplace_product_likes likes
  JOIN public.marketplace_products p ON p.id = likes.product_id
  GROUP BY p.seller_id
  UNION ALL
  SELECT appreciation.profile_user_id AS user_id, count(*) AS total
  FROM public.profile_appreciations appreciation
  GROUP BY appreciation.profile_user_id
  UNION ALL
  SELECT adjustment.profile_user_id AS user_id, adjustment.delta AS total
  FROM public.profile_reputation_adjustments adjustment
) totals
GROUP BY user_id;

GRANT SELECT ON public.member_appreciation TO anon, authenticated;

-- Existing membership policies must be super-admin only.
DROP POLICY IF EXISTS "admin_insert_membership" ON public.blue_card_members;
CREATE POLICY "admin_insert_membership"
ON public.blue_card_members FOR INSERT
TO authenticated
WITH CHECK (public.is_full_admin());

DROP POLICY IF EXISTS "admin_delete_membership" ON public.blue_card_members;
CREATE POLICY "admin_delete_membership"
ON public.blue_card_members FOR DELETE
TO authenticated
USING (public.is_full_admin());

-- Profiles are visible to staff according to scope.
DROP POLICY IF EXISTS "public_select_profiles" ON public.profiles;
CREATE POLICY "public_select_profiles"
ON public.profiles FOR SELECT
TO anon, authenticated
USING (
  account_status = 'active'
  OR auth.uid() = user_id
  OR public.is_full_admin()
  OR public.is_secondary_admin()
  OR public.can_manage_membership(user_id)
  OR public.can_view_regional_profile(user_id)
);

COMMIT;
