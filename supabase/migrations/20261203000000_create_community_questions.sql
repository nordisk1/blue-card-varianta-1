-- Community Q&A questions and accepted answers.

CREATE TABLE IF NOT EXISTS public.community_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 5 AND 180),
  content text NOT NULL CHECK (char_length(btrim(content)) BETWEEN 10 AND 10000),
  category text NOT NULL CHECK (char_length(btrim(category)) BETWEEN 2 AND 80),
  is_closed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.community_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES public.community_questions(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(btrim(content)) BETWEEN 10 AND 5000),
  is_accepted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_community_questions_created_at
  ON public.community_questions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_answers_question
  ON public.community_answers(question_id, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_community_answers_one_accepted
  ON public.community_answers(question_id)
  WHERE is_accepted = true;

ALTER TABLE public.community_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_answers ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.community_questions, public.community_answers TO anon, authenticated;
GRANT INSERT, DELETE ON public.community_questions, public.community_answers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.community_questions, public.community_answers TO service_role;

DROP POLICY IF EXISTS "public_select_community_questions" ON public.community_questions;
CREATE POLICY "public_select_community_questions"
ON public.community_questions FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_own_community_questions" ON public.community_questions;
CREATE POLICY "insert_own_community_questions"
ON public.community_questions FOR INSERT
TO authenticated WITH CHECK (author_id = auth.uid());

DROP POLICY IF EXISTS "delete_own_open_community_questions" ON public.community_questions;
CREATE POLICY "delete_own_open_community_questions"
ON public.community_questions FOR DELETE
TO authenticated USING (author_id = auth.uid() AND is_closed = false);

DROP POLICY IF EXISTS "public_select_community_answers" ON public.community_answers;
CREATE POLICY "public_select_community_answers"
ON public.community_answers FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_community_answers" ON public.community_answers;
CREATE POLICY "insert_community_answers"
ON public.community_answers FOR INSERT
TO authenticated
WITH CHECK (
  author_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.community_questions question
    WHERE question.id = question_id
      AND question.is_closed = false
      AND question.author_id <> auth.uid()
  )
);

DROP POLICY IF EXISTS "delete_own_unaccepted_community_answers" ON public.community_answers;
CREATE POLICY "delete_own_unaccepted_community_answers"
ON public.community_answers FOR DELETE
TO authenticated USING (author_id = auth.uid() AND is_accepted = false);

-- Extend the append-only points ledger with Q&A acceptance awards.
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
    'community_answer_accepted',
    'claim',
    'admin_adjustment'
  ));

CREATE OR REPLACE FUNCTION public.accept_community_answer(p_answer_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_question public.community_questions%ROWTYPE;
  v_answer public.community_answers%ROWTYPE;
  v_new_balance integer;
BEGIN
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

  IF v_question.author_id <> auth.uid() THEN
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
    note
  )
  VALUES (
    v_answer.author_id,
    50,
    v_new_balance,
    'community_answer_accepted',
    v_question.author_id,
    'Soluție acceptată pentru întrebarea ' || v_question.id::text
  );
END;
$$;

REVOKE ALL ON FUNCTION public.accept_community_answer(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_community_answer(uuid) TO authenticated;
