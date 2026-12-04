-- Blue Card verification and the company base subscription are independent.
-- A manual Blue Card approval must never mark a company subscription as paid.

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

UPDATE public.profiles profile
SET account_status = 'pending_payment',
    updated_at = now()
WHERE profile.account_category = 'company'
  AND profile.account_status = 'active'
  AND NOT EXISTS (
    SELECT 1
    FROM public.company_subscriptions subscription
    WHERE subscription.user_id = profile.user_id
      AND subscription.plan IN ('company', 'company_marketplace', 'unionist')
      AND subscription.status IN ('active', 'trialing')
      AND (
        subscription.current_period_end IS NULL
        OR subscription.current_period_end > now()
      )
  );

DROP POLICY IF EXISTS "public_select_profiles" ON public.profiles;
CREATE POLICY "public_select_profiles"
ON public.profiles FOR SELECT
TO anon, authenticated
USING (
  account_status = 'active'
  OR blue_card_active = true
  OR auth.uid() = user_id
  OR public.is_full_admin()
  OR public.is_secondary_admin()
  OR public.can_view_regional_profile(user_id)
);

CREATE OR REPLACE FUNCTION public.get_verified_union_members()
RETURNS TABLE (
  user_id uuid,
  full_name text,
  slug text,
  avatar_url text,
  account_category text,
  profession text,
  county text,
  city text,
  blue_card_active boolean,
  union_member boolean,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    profile.user_id,
    profile.full_name,
    profile.slug,
    profile.avatar_url,
    profile.account_category,
    profile.profession,
    profile.county,
    profile.city,
    profile.blue_card_active,
    (
      EXISTS (
        SELECT 1 FROM public.blue_card_subscriptions subscription
        WHERE subscription.user_id = profile.user_id
          AND subscription.plan = 'unionist'
          AND subscription.status IN ('active', 'trialing')
          AND (subscription.current_period_end IS NULL OR subscription.current_period_end > now())
      )
      OR EXISTS (
        SELECT 1 FROM public.company_subscriptions subscription
        WHERE subscription.user_id = profile.user_id
          AND subscription.plan = 'unionist'
          AND subscription.status IN ('active', 'trialing')
          AND (subscription.current_period_end IS NULL OR subscription.current_period_end > now())
      )
    ) AS union_member,
    profile.created_at
  FROM public.profiles profile
  WHERE profile.profile_completed = true
    AND profile.blue_card_active = true
    AND profile.slug IS NOT NULL
  ORDER BY union_member DESC, profile.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.get_verified_union_members() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_verified_union_members() TO anon, authenticated;
