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
        SELECT 1
        FROM public.blue_card_subscriptions subscription
        WHERE subscription.user_id = profile.user_id
          AND subscription.plan = 'unionist'
          AND subscription.status IN ('active', 'trialing')
          AND (
            subscription.current_period_end IS NULL
            OR subscription.current_period_end > now()
          )
      )
      OR EXISTS (
        SELECT 1
        FROM public.company_subscriptions subscription
        WHERE subscription.user_id = profile.user_id
          AND subscription.plan = 'unionist'
          AND subscription.status IN ('active', 'trialing')
          AND (
            subscription.current_period_end IS NULL
            OR subscription.current_period_end > now()
          )
      )
    ) AS union_member,
    profile.created_at
  FROM public.profiles profile
  WHERE profile.profile_completed = true
    AND profile.account_status = 'active'
    AND profile.blue_card_active = true
    AND profile.slug IS NOT NULL
  ORDER BY union_member DESC, profile.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.get_verified_union_members() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_verified_union_members() TO anon, authenticated;
