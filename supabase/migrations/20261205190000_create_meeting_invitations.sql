BEGIN;

CREATE TABLE IF NOT EXISTS public.meeting_invitation_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  message text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 10 AND 2000),
  channels text[] NOT NULL CHECK (
    cardinality(channels) BETWEEN 1 AND 3
    AND channels <@ ARRAY['email', 'sms', 'internal']::text[]
  ),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.meeting_invitation_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.meeting_invitation_campaigns(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email_status text NOT NULL DEFAULT 'not_requested'
    CHECK (email_status IN ('not_requested', 'pending', 'sent', 'failed', 'not_configured')),
  sms_status text NOT NULL DEFAULT 'not_requested'
    CHECK (sms_status IN ('not_requested', 'pending', 'sent', 'failed', 'not_configured')),
  internal_status text NOT NULL DEFAULT 'not_requested'
    CHECK (internal_status IN ('not_requested', 'pending', 'sent', 'failed')),
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, recipient_id)
);

CREATE INDEX IF NOT EXISTS meeting_invitation_deliveries_campaign
  ON public.meeting_invitation_deliveries (campaign_id, created_at);
CREATE INDEX IF NOT EXISTS meeting_invitation_deliveries_recipient
  ON public.meeting_invitation_deliveries (recipient_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.admin_inbox_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  campaign_id uuid REFERENCES public.meeting_invitation_campaigns(id) ON DELETE SET NULL,
  title text NOT NULL DEFAULT 'Invitație Blue Card' CHECK (char_length(title) BETWEEN 1 AND 160),
  message text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 2000),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_inbox_messages_recipient_created
  ON public.admin_inbox_messages (recipient_id, created_at DESC);

ALTER TABLE public.meeting_invitation_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_invitation_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_inbox_messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.meeting_invitation_campaigns TO authenticated;
GRANT SELECT ON public.meeting_invitation_deliveries TO authenticated;
GRANT SELECT ON public.admin_inbox_messages TO authenticated;
GRANT UPDATE (read_at) ON public.admin_inbox_messages TO authenticated;

DROP POLICY IF EXISTS meeting_campaigns_admin_read ON public.meeting_invitation_campaigns;
CREATE POLICY meeting_campaigns_admin_read
ON public.meeting_invitation_campaigns FOR SELECT TO authenticated
USING (public.is_full_admin());

DROP POLICY IF EXISTS meeting_deliveries_admin_or_recipient_read
  ON public.meeting_invitation_deliveries;
CREATE POLICY meeting_deliveries_admin_or_recipient_read
ON public.meeting_invitation_deliveries FOR SELECT TO authenticated
USING (recipient_id = auth.uid() OR public.is_full_admin());

DROP POLICY IF EXISTS admin_inbox_own_read ON public.admin_inbox_messages;
CREATE POLICY admin_inbox_own_read
ON public.admin_inbox_messages FOR SELECT TO authenticated
USING (recipient_id = auth.uid() OR public.is_full_admin());

DROP POLICY IF EXISTS admin_inbox_own_read_update ON public.admin_inbox_messages;
CREATE POLICY admin_inbox_own_read_update
ON public.admin_inbox_messages FOR UPDATE TO authenticated
USING (recipient_id = auth.uid())
WITH CHECK (recipient_id = auth.uid());

CREATE OR REPLACE FUNCTION public.admin_search_meeting_invite_users(
  p_name text DEFAULT '',
  p_account_category text DEFAULT 'all',
  p_blue_card text DEFAULT 'all',
  p_limit integer DEFAULT 100
)
RETURNS TABLE (
  user_id uuid,
  full_name text,
  email text,
  phone text,
  account_category text,
  blue_card_active boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
  IF NOT public.is_full_admin() THEN
    RAISE EXCEPTION 'Numai Super Administratorul poate căuta destinatari.';
  END IF;

  IF p_account_category NOT IN ('all', 'individual', 'company') THEN
    RAISE EXCEPTION 'Tip de cont invalid.';
  END IF;
  IF p_blue_card NOT IN ('all', 'yes', 'no') THEN
    RAISE EXCEPTION 'Filtru Blue Card invalid.';
  END IF;

  RETURN QUERY
  SELECT
    p.user_id,
    p.full_name,
    COALESCE(p.email, u.email)::text,
    p.phone,
    p.account_category::text,
    p.blue_card_active
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.user_id
  WHERE (
      btrim(p_name) = ''
      OR p.full_name ILIKE '%' || btrim(p_name) || '%'
    )
    AND (
      p_account_category = 'all'
      OR p.account_category = p_account_category
    )
    AND (
      p_blue_card = 'all'
      OR (p_blue_card = 'yes' AND p.blue_card_active)
      OR (p_blue_card = 'no' AND NOT p.blue_card_active)
    )
  ORDER BY lower(p.full_name), p.created_at DESC
  LIMIT least(greatest(p_limit, 1), 500);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_search_meeting_invite_users(text, text, text, integer)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_search_meeting_invite_users(text, text, text, integer)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_get_meeting_invite_targets(p_user_ids uuid[])
RETURNS TABLE (user_id uuid, email text, phone text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
  IF NOT public.is_full_admin() THEN
    RAISE EXCEPTION 'Numai Super Administratorul poate încărca destinatarii.';
  END IF;
  IF cardinality(p_user_ids) IS NULL OR cardinality(p_user_ids) NOT BETWEEN 1 AND 500 THEN
    RAISE EXCEPTION 'Număr invalid de destinatari.';
  END IF;

  RETURN QUERY
  SELECT p.user_id, COALESCE(p.email, u.email)::text, p.phone
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.user_id
  WHERE p.user_id = ANY(p_user_ids);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_meeting_invite_targets(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_meeting_invite_targets(uuid[]) TO authenticated;

COMMIT;
