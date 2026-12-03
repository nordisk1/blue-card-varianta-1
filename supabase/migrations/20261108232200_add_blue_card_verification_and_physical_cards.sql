CREATE TABLE IF NOT EXISTS public.blue_card_quiz_keys (
  profession text PRIMARY KEY,
  correct_answers boolean[] NOT NULL CHECK (cardinality(correct_answers) = 10)
);

REVOKE ALL ON public.blue_card_quiz_keys FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.blue_card_quiz_keys TO service_role;

INSERT INTO public.blue_card_quiz_keys (profession, correct_answers) VALUES
  ('Zugrav', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Faianțar', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Fierar', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Dulgher', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Parchetar', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Tâmplar', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Electrician', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Lăcătuș', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Montator termopane', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Montator gips-carton', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Montator aer condiționat', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Montator termosistem', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Hidroizolator', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Pietrar', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Montator tablă', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Tehnician în construcții', ARRAY[true, true, true, false, true, true, false, true, false, true]),
  ('Instalator', ARRAY[true, true, true, false, true, true, false, true, false, true])
ON CONFLICT (profession) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.blue_card_verification_applications (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  profession text NOT NULL,
  quiz_score integer NOT NULL CHECK (quiz_score BETWEEN 7 AND 10),
  quiz_answers boolean[] NOT NULL CHECK (cardinality(quiz_answers) = 10),
  has_diploma boolean NOT NULL,
  diploma_storage_path text,
  references_data jsonb NOT NULL CHECK (jsonb_typeof(references_data) = 'array'),
  work_samples jsonb NOT NULL CHECK (
    jsonb_typeof(work_samples) = 'array' AND jsonb_array_length(work_samples) = 3
  ),
  review_status text NOT NULL DEFAULT 'pending_review'
    CHECK (review_status IN ('pending_review', 'approved', 'rejected')),
  review_notes text,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (has_diploma AND diploma_storage_path IS NOT NULL)
    OR (NOT has_diploma AND diploma_storage_path IS NULL)
  ),
  CHECK (
    jsonb_array_length(references_data) >= CASE WHEN has_diploma THEN 2 ELSE 4 END
  )
);

ALTER TABLE public.blue_card_verification_applications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.blue_card_verification_applications FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.blue_card_verification_applications TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.blue_card_verification_applications TO service_role;

DROP POLICY IF EXISTS "blue_card_applicant_or_admin_read_verification" ON public.blue_card_verification_applications;
CREATE POLICY "blue_card_applicant_or_admin_read_verification"
ON public.blue_card_verification_applications FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR public.is_full_admin());

DROP POLICY IF EXISTS "blue_card_admin_review_verification" ON public.blue_card_verification_applications;
CREATE POLICY "blue_card_admin_review_verification"
ON public.blue_card_verification_applications FOR UPDATE
TO authenticated
USING (public.is_full_admin())
WITH CHECK (
  public.is_full_admin()
  AND review_status IN ('pending_review', 'approved', 'rejected')
);
CREATE INDEX IF NOT EXISTS idx_blue_card_verification_review
  ON public.blue_card_verification_applications(review_status, submitted_at);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'blue-card-verification',
  'blue-card-verification',
  false,
  15728640,
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 15728640,
    allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "blue_card_verification_upload_own" ON storage.objects;
CREATE POLICY "blue_card_verification_upload_own"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'blue-card-verification'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "blue_card_verification_read_own_or_admin" ON storage.objects;
CREATE POLICY "blue_card_verification_read_own_or_admin"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'blue-card-verification'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.is_full_admin()
  )
);

CREATE OR REPLACE FUNCTION public.submit_blue_card_verification(
  p_profession text,
  p_answers jsonb,
  p_has_diploma boolean,
  p_diploma_storage_path text,
  p_references jsonb,
  p_work_samples jsonb
)
RETURNS TABLE (review_status text, quiz_score integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, storage, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_expected boolean[];
  v_answers boolean[];
  v_score integer;
  v_required_references integer;
  v_reference_count integer;
  v_account_category text;
  v_profile_profession text;
  v_profile_completed boolean;
  v_age integer;
  v_work jsonb;
  v_photo text;
  v_reference jsonb;
  v_phone text;
  v_name text;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_has_diploma IS NULL OR jsonb_typeof(p_answers) IS DISTINCT FROM 'array'
    OR jsonb_typeof(p_references) IS DISTINCT FROM 'array'
    OR jsonb_typeof(p_work_samples) IS DISTINCT FROM 'array'
  THEN
    RAISE EXCEPTION 'Invalid verification data';
  END IF;

  SELECT correct_answers INTO v_expected
  FROM public.blue_card_quiz_keys
  WHERE profession = p_profession;
  IF v_expected IS NULL THEN
    RAISE EXCEPTION 'No curated questionnaire exists for this profession';
  END IF;

  SELECT array_agg(
    CASE
      WHEN jsonb_typeof(answer.value) = 'boolean' THEN (answer.value #>> '{}')::boolean
      ELSE NULL
    END
    ORDER BY answer.ordinality
  )
  INTO v_answers
  FROM jsonb_array_elements(p_answers) WITH ORDINALITY AS answer(value, ordinality);
  IF cardinality(v_answers) <> 10
    OR jsonb_array_length(p_answers) <> 10
    OR array_position(v_answers, NULL) IS NOT NULL
  THEN
    RAISE EXCEPTION 'The questionnaire must contain exactly 10 yes/no answers';
  END IF;

  SELECT count(*)::integer INTO v_score
  FROM generate_subscripts(v_expected, 1) AS item(index)
  WHERE v_answers[item.index] = v_expected[item.index];
  IF v_score < 7 THEN
    RAISE EXCEPTION 'At least 7 correct answers are required';
  END IF;

  SELECT account_category, profession, profile_completed, age
  INTO v_account_category, v_profile_profession, v_profile_completed, v_age
  FROM public.profiles
  WHERE user_id = v_user_id;
  IF NOT FOUND
    OR v_account_category <> 'individual'
    OR v_profile_profession IS DISTINCT FROM p_profession
    OR v_profile_completed IS DISTINCT FROM true
    OR v_age IS NULL
    OR v_age < 18
  THEN
    RAISE EXCEPTION 'A matching individual profile is required';
  END IF;

  v_required_references := CASE WHEN p_has_diploma THEN 2 ELSE 4 END;
  v_reference_count := jsonb_array_length(p_references);
  IF v_reference_count < v_required_references THEN
    RAISE EXCEPTION 'More client or collaborator references are required';
  END IF;
  FOR v_reference IN SELECT value FROM jsonb_array_elements(p_references)
  LOOP
    v_name := btrim(v_reference ->> 'name');
    v_phone := btrim(v_reference ->> 'phone');
    IF coalesce(length(v_name), 0) < 2 OR coalesce(length(v_name), 0) > 120
      OR coalesce(v_phone, '') !~ '^[+0-9 ()-]{6,30}$'
      OR coalesce(length(btrim(v_reference ->> 'relationship')), 0) < 2
    THEN
      RAISE EXCEPTION 'Each reference needs a name, valid phone number, and relationship';
    END IF;
  END LOOP;

  IF p_has_diploma THEN
    IF p_diploma_storage_path IS NULL
      OR (storage.foldername(p_diploma_storage_path))[1] <> v_user_id::text
      OR NOT EXISTS (
        SELECT 1 FROM storage.objects
        WHERE bucket_id = 'blue-card-verification' AND name = p_diploma_storage_path
      )
    THEN
      RAISE EXCEPTION 'A qualification document must be uploaded';
    END IF;
  ELSIF p_diploma_storage_path IS NOT NULL THEN
    RAISE EXCEPTION 'A diploma cannot be attached when the applicant declares having none';
  END IF;

  IF jsonb_array_length(p_work_samples) <> 3 THEN
    RAISE EXCEPTION 'Exactly three completed works are required';
  END IF;
  FOR v_work IN SELECT value FROM jsonb_array_elements(p_work_samples)
  LOOP
    IF coalesce(length(btrim(v_work ->> 'address')), 0) < 5
      OR jsonb_typeof(v_work -> 'photos') IS DISTINCT FROM 'array'
      OR coalesce(jsonb_array_length(v_work -> 'photos'), 0) <> 2
    THEN
      RAISE EXCEPTION 'Each work needs an address and exactly two photos';
    END IF;
    FOR v_photo IN SELECT value #>> '{}' FROM jsonb_array_elements(v_work -> 'photos')
    LOOP
      IF (storage.foldername(v_photo))[1] <> v_user_id::text
        OR NOT EXISTS (
          SELECT 1 FROM storage.objects
          WHERE bucket_id = 'blue-card-verification' AND name = v_photo
        )
      THEN
        RAISE EXCEPTION 'A work photo is missing or does not belong to the applicant';
      END IF;
    END LOOP;
  END LOOP;

  IF EXISTS (
    SELECT 1 FROM public.blue_card_verification_applications
    WHERE user_id = v_user_id AND review_status = 'approved'
  ) THEN
    RAISE EXCEPTION 'This Blue Card application has already been approved';
  END IF;

  RETURN QUERY
  INSERT INTO public.blue_card_verification_applications AS application (
    user_id, profession, quiz_score, quiz_answers, has_diploma, diploma_storage_path,
    references_data, work_samples, review_status, review_notes, reviewed_by, reviewed_at,
    submitted_at, updated_at
  )
  VALUES (
    v_user_id, p_profession, v_score, v_answers, p_has_diploma, p_diploma_storage_path,
    p_references, p_work_samples, 'pending_review', NULL, NULL, NULL, now(), now()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    profession = EXCLUDED.profession,
    quiz_score = EXCLUDED.quiz_score,
    quiz_answers = EXCLUDED.quiz_answers,
    has_diploma = EXCLUDED.has_diploma,
    diploma_storage_path = EXCLUDED.diploma_storage_path,
    references_data = EXCLUDED.references_data,
    work_samples = EXCLUDED.work_samples,
    review_status = 'pending_review',
    review_notes = NULL,
    reviewed_by = NULL,
    reviewed_at = NULL,
    submitted_at = now(),
    updated_at = now()
  RETURNING application.review_status, application.quiz_score;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_blue_card_verification(text, jsonb, boolean, text, jsonb, jsonb)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_blue_card_verification(text, jsonb, boolean, text, jsonb, jsonb)
TO authenticated;

CREATE TABLE IF NOT EXISTS public.blue_card_physical_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_checkout_session_id text UNIQUE,
  stripe_payment_intent_id text,
  order_type text NOT NULL CHECK (order_type IN ('initial', 'replacement')),
  delivery_address text NOT NULL CHECK (char_length(btrim(delivery_address)) >= 8),
  lost_card_declared boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment', 'paid', 'fulfilled', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  fulfilled_at timestamptz,
  CHECK (
    (order_type = 'initial' AND NOT lost_card_declared)
    OR (order_type = 'replacement' AND lost_card_declared)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_blue_card_one_pending_physical_order_per_user
  ON public.blue_card_physical_orders(user_id)
  WHERE status = 'pending_payment';
CREATE INDEX IF NOT EXISTS idx_blue_card_physical_orders_user_created
  ON public.blue_card_physical_orders(user_id, created_at DESC);

ALTER TABLE public.blue_card_physical_orders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.blue_card_physical_orders FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.blue_card_physical_orders TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.blue_card_physical_orders TO service_role;

DROP POLICY IF EXISTS "blue_card_user_or_admin_read_physical_orders" ON public.blue_card_physical_orders;
CREATE POLICY "blue_card_user_or_admin_read_physical_orders"
ON public.blue_card_physical_orders FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.is_full_admin());

DROP POLICY IF EXISTS "blue_card_admin_update_physical_orders" ON public.blue_card_physical_orders;
CREATE POLICY "blue_card_admin_update_physical_orders"
ON public.blue_card_physical_orders FOR UPDATE TO authenticated
USING (public.is_full_admin())
WITH CHECK (public.is_full_admin());
