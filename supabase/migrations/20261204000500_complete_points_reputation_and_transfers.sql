-- Complete the points system:
-- - +10 points for every authenticated question, once
-- - +50 points for an accepted answer, once
-- - atomic authenticated point transfers by referral code
-- - persistent cross-device profile appreciations feeding reputation stars

ALTER TABLE public.affiliate_transactions
  ADD COLUMN IF NOT EXISTS source_reference_id uuid;

ALTER TABLE public.affiliate_transactions
  DROP CONSTRAINT IF EXISTS affiliate_transactions_reason_check;
ALTER TABLE public.affiliate_transactions
  ADD CONSTRAINT affiliate_transactions_reason_check
  CHECK (reason IN (
    'referral_blue_card',
    'referral_unionist',
    'referral_company',
    'referral_company_marketplace',
    'referral_marketplace_access',
    'community_question_created',
    'community_answer_accepted',
    'points_transfer_sent',
    'points_transfer_received',
    'claim',
    'admin_adjustment'
  ));

CREATE UNIQUE INDEX IF NOT EXISTS idx_affiliate_transactions_source_unique
  ON public.affiliate_transactions(user_id, reason, source_reference_id)
  WHERE source_reference_id IS NOT NULL;

-- =====================================================================
-- Question creation and +10 award are one atomic operation.
-- =====================================================================

CREATE OR REPLACE FUNCTION public.create_community_question(
  p_title text,
  p_content text,
  p_category text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_question_id uuid;
  v_new_balance integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF coalesce(length(btrim(p_title)), 0) NOT BETWEEN 5 AND 180 THEN
    RAISE EXCEPTION 'Question title must contain between 5 and 180 characters';
  END IF;
  IF coalesce(length(btrim(p_content)), 0) NOT BETWEEN 10 AND 10000 THEN
    RAISE EXCEPTION 'Question content must contain between 10 and 10000 characters';
  END IF;
  IF coalesce(length(btrim(p_category)), 0) NOT BETWEEN 2 AND 80 THEN
    RAISE EXCEPTION 'Question category is invalid';
  END IF;

  INSERT INTO public.community_questions (author_id, title, content, category)
  VALUES (v_user_id, btrim(p_title), btrim(p_content), btrim(p_category))
  RETURNING id INTO v_question_id;

  INSERT INTO public.affiliate_accounts (user_id, affiliate_points)
  VALUES (v_user_id, 0)
  ON CONFLICT (user_id) DO NOTHING;

  UPDATE public.affiliate_accounts
  SET affiliate_points = affiliate_points + 10,
      updated_at = now()
  WHERE user_id = v_user_id
  RETURNING affiliate_points INTO v_new_balance;

  INSERT INTO public.affiliate_transactions (
    user_id,
    delta,
    balance_after,
    reason,
    source_reference_id,
    note
  )
  VALUES (
    v_user_id,
    10,
    v_new_balance,
    'community_question_created',
    v_question_id,
    'Întrebare publicată: ' || left(btrim(p_title), 120)
  );

  RETURN v_question_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_community_question(text, text, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_community_question(text, text, text)
  TO authenticated;

-- Prevent bypassing the atomic RPC by inserting directly.
DROP POLICY IF EXISTS "insert_own_community_questions" ON public.community_questions;
REVOKE INSERT ON public.community_questions FROM authenticated;

-- Backfill the +10 award for questions created before the RPC was introduced.
DO $$
DECLARE
  question_row record;
  v_new_balance integer;
BEGIN
  FOR question_row IN
    SELECT q.id, q.author_id, q.title
    FROM public.community_questions q
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.affiliate_transactions t
      WHERE t.user_id = q.author_id
        AND t.reason = 'community_question_created'
        AND t.source_reference_id = q.id
    )
  LOOP
    INSERT INTO public.affiliate_accounts (user_id, affiliate_points)
    VALUES (question_row.author_id, 0)
    ON CONFLICT (user_id) DO NOTHING;

    UPDATE public.affiliate_accounts
    SET affiliate_points = affiliate_points + 10,
        updated_at = now()
    WHERE user_id = question_row.author_id
    RETURNING affiliate_points INTO v_new_balance;

    INSERT INTO public.affiliate_transactions (
      user_id,
      delta,
      balance_after,
      reason,
      source_reference_id,
      note
    )
    VALUES (
      question_row.author_id,
      10,
      v_new_balance,
      'community_question_created',
      question_row.id,
      'Întrebare publicată: ' || left(question_row.title, 120)
    )
    ON CONFLICT DO NOTHING;
  END LOOP;
END;
$$;

-- Ensure accepted-answer rewards are explicitly idempotent and traceable.
CREATE OR REPLACE FUNCTION public.accept_community_answer(p_answer_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_question public.community_questions%ROWTYPE;
  v_answer public.community_answers%ROWTYPE;
  v_new_balance integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_answer
  FROM public.community_answers
  WHERE id = p_answer_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Răspunsul nu există.';
  END IF;

  SELECT *
  INTO v_question
  FROM public.community_questions
  WHERE id = v_answer.question_id
  FOR UPDATE;

  IF v_question.author_id <> v_user_id THEN
    RAISE EXCEPTION 'Doar autorul întrebării poate accepta un răspuns.';
  END IF;
  IF v_question.is_closed THEN
    RAISE EXCEPTION 'Întrebarea are deja o soluție acceptată.';
  END IF;
  IF v_answer.author_id = v_question.author_id THEN
    RAISE EXCEPTION 'Nu poți accepta propriul răspuns.';
  END IF;

  UPDATE public.community_answers
  SET is_accepted = true
  WHERE id = v_answer.id;

  UPDATE public.community_questions
  SET is_closed = true
  WHERE id = v_question.id;

  INSERT INTO public.affiliate_accounts (user_id, affiliate_points)
  VALUES (v_answer.author_id, 0)
  ON CONFLICT (user_id) DO NOTHING;

  UPDATE public.affiliate_accounts
  SET affiliate_points = affiliate_points + 50,
      updated_at = now()
  WHERE user_id = v_answer.author_id
  RETURNING affiliate_points INTO v_new_balance;

  INSERT INTO public.affiliate_transactions (
    user_id,
    delta,
    balance_after,
    reason,
    reference_user_id,
    source_reference_id,
    note
  )
  VALUES (
    v_answer.author_id,
    50,
    v_new_balance,
    'community_answer_accepted',
    v_question.author_id,
    v_answer.id,
    'Soluție acceptată pentru întrebarea ' || v_question.id::text
  );
END;
$$;

REVOKE ALL ON FUNCTION public.accept_community_answer(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_community_answer(uuid) TO authenticated;

-- =====================================================================
-- Atomic point transfer using the recipient's public referral code.
-- =====================================================================

CREATE OR REPLACE FUNCTION public.transfer_affiliate_points(
  p_recipient_referral_code text,
  p_points integer
)
RETURNS TABLE (
  recipient_user_id uuid,
  amount integer,
  remaining_points integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_sender_id uuid := auth.uid();
  v_recipient_id uuid;
  v_sender_balance integer;
  v_recipient_balance integer;
  v_transfer_id uuid := gen_random_uuid();
  v_code text := upper(btrim(p_recipient_referral_code));
  v_locked record;
BEGIN
  IF v_sender_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF v_code = '' THEN
    RAISE EXCEPTION 'Recipient code is required';
  END IF;
  IF p_points IS NULL OR p_points <= 0 THEN
    RAISE EXCEPTION 'Points must be a positive integer';
  END IF;

  SELECT user_id
  INTO v_recipient_id
  FROM public.profiles
  WHERE referral_code = v_code;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Recipient not found';
  END IF;
  IF v_recipient_id = v_sender_id THEN
    RAISE EXCEPTION 'Cannot transfer points to yourself';
  END IF;

  INSERT INTO public.affiliate_accounts (user_id, affiliate_points)
  VALUES (v_sender_id, 0), (v_recipient_id, 0)
  ON CONFLICT (user_id) DO NOTHING;

  FOR v_locked IN
    SELECT account.user_id
    FROM public.affiliate_accounts account
    WHERE account.user_id IN (v_sender_id, v_recipient_id)
    ORDER BY account.user_id
    FOR UPDATE
  LOOP
    NULL;
  END LOOP;

  SELECT affiliate_points INTO v_sender_balance
  FROM public.affiliate_accounts
  WHERE user_id = v_sender_id;
  IF v_sender_balance < p_points THEN
    RAISE EXCEPTION 'Insufficient points';
  END IF;

  UPDATE public.affiliate_accounts
  SET affiliate_points = affiliate_points - p_points,
      updated_at = now()
  WHERE user_id = v_sender_id
  RETURNING affiliate_points INTO v_sender_balance;

  UPDATE public.affiliate_accounts
  SET affiliate_points = affiliate_points + p_points,
      updated_at = now()
  WHERE user_id = v_recipient_id
  RETURNING affiliate_points INTO v_recipient_balance;

  INSERT INTO public.affiliate_transactions (
    user_id, delta, balance_after, reason, reference_user_id,
    source_reference_id, note
  )
  VALUES
    (
      v_sender_id,
      -p_points,
      v_sender_balance,
      'points_transfer_sent',
      v_recipient_id,
      v_transfer_id,
      'Transfer către codul ' || v_code
    ),
    (
      v_recipient_id,
      p_points,
      v_recipient_balance,
      'points_transfer_received',
      v_sender_id,
      v_transfer_id,
      'Transfer primit de la ' || v_sender_id::text
    );

  RETURN QUERY SELECT v_recipient_id, p_points, v_sender_balance;
END;
$$;

REVOKE ALL ON FUNCTION public.transfer_affiliate_points(text, integer)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transfer_affiliate_points(text, integer)
  TO authenticated;

-- =====================================================================
-- Persistent profile appreciation (stars are based on database totals).
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.profile_appreciations (
  profile_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_user_id, user_id),
  CHECK (profile_user_id <> user_id)
);

CREATE INDEX IF NOT EXISTS idx_profile_appreciations_user
  ON public.profile_appreciations(user_id);

ALTER TABLE public.profile_appreciations ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.profile_appreciations TO anon, authenticated;
GRANT INSERT, DELETE ON public.profile_appreciations TO authenticated;

DROP POLICY IF EXISTS "public_select_profile_appreciations"
  ON public.profile_appreciations;
CREATE POLICY "public_select_profile_appreciations"
ON public.profile_appreciations FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "insert_own_profile_appreciation"
  ON public.profile_appreciations;
CREATE POLICY "insert_own_profile_appreciation"
ON public.profile_appreciations FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND profile_user_id <> auth.uid()
);

DROP POLICY IF EXISTS "delete_own_profile_appreciation"
  ON public.profile_appreciations;
CREATE POLICY "delete_own_profile_appreciation"
ON public.profile_appreciations FOR DELETE
TO authenticated
USING (user_id = auth.uid());

CREATE OR REPLACE VIEW public.member_appreciation
WITH (security_invoker = true)
AS
SELECT user_id, sum(total)::int AS total
FROM (
  SELECT p.author_id AS user_id, count(*) AS total
  FROM public.feed_post_likes l
  JOIN public.feed_posts p ON p.id = l.post_id
  GROUP BY p.author_id
  UNION ALL
  SELECT p.seller_id AS user_id, count(*) AS total
  FROM public.marketplace_product_likes l
  JOIN public.marketplace_products p ON p.id = l.product_id
  GROUP BY p.seller_id
  UNION ALL
  SELECT appreciation.profile_user_id AS user_id, count(*) AS total
  FROM public.profile_appreciations appreciation
  GROUP BY appreciation.profile_user_id
) totals
GROUP BY user_id;

GRANT SELECT ON public.member_appreciation TO anon, authenticated;
