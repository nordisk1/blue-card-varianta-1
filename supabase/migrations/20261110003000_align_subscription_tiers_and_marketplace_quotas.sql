ALTER TABLE public.company_subscriptions
  ADD COLUMN IF NOT EXISTS current_period_start timestamptz;

ALTER TABLE public.company_subscriptions
  DROP CONSTRAINT IF EXISTS company_subscriptions_pkey;
ALTER TABLE public.company_subscriptions
  ADD CONSTRAINT company_subscriptions_pkey PRIMARY KEY (user_id, plan);

ALTER TABLE public.blue_card_subscriptions
  ADD COLUMN IF NOT EXISTS plan text NOT NULL DEFAULT 'blue_card',
  ADD COLUMN IF NOT EXISTS current_period_start timestamptz;

ALTER TABLE public.blue_card_verification_applications
  ADD COLUMN IF NOT EXISTS applicant_name text,
  ADD COLUMN IF NOT EXISTS applicant_phone text,
  ADD COLUMN IF NOT EXISTS applicant_age integer;

UPDATE public.blue_card_verification_applications AS application
SET applicant_name = profile.full_name,
    applicant_phone = profile.phone,
    applicant_age = profile.age
FROM public.profiles AS profile
WHERE profile.user_id = application.user_id
  AND (application.applicant_name IS NULL OR application.applicant_phone IS NULL OR application.applicant_age IS NULL);

ALTER TABLE public.blue_card_verification_applications
  ALTER COLUMN applicant_name SET NOT NULL,
  ALTER COLUMN applicant_phone SET NOT NULL,
  ALTER COLUMN applicant_age SET NOT NULL,
  ADD CONSTRAINT blue_card_application_applicant_age_check CHECK (applicant_age BETWEEN 18 AND 100);

DROP FUNCTION IF EXISTS public.submit_blue_card_verification(text, jsonb, boolean, text, jsonb, jsonb);

CREATE OR REPLACE FUNCTION public.submit_blue_card_verification(
  p_profession text,
  p_answers jsonb,
  p_has_diploma boolean,
  p_diploma_storage_path text,
  p_references jsonb,
  p_work_samples jsonb,
  p_applicant_name text,
  p_applicant_phone text,
  p_applicant_age integer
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
    OR coalesce(length(btrim(p_applicant_name)), 0) NOT BETWEEN 2 AND 120
    OR coalesce(btrim(p_applicant_phone), '') !~ '^[+0-9 ()-]{6,30}$'
    OR p_applicant_age IS NULL
    OR p_applicant_age NOT BETWEEN 18 AND 100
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

  SELECT account_category, profession, profile_completed
  INTO v_account_category, v_profile_profession, v_profile_completed
  FROM public.profiles
  WHERE user_id = v_user_id;
  IF NOT FOUND OR v_account_category NOT IN ('individual', 'company')
    OR v_profile_completed IS DISTINCT FROM true
    OR (v_account_category = 'individual' AND v_profile_profession IS DISTINCT FROM p_profession)
  THEN
    RAISE EXCEPTION 'A complete matching profile is required';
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
    user_id, profession, applicant_name, applicant_phone, applicant_age,
    quiz_score, quiz_answers, has_diploma, diploma_storage_path,
    references_data, work_samples, review_status, review_notes, reviewed_by, reviewed_at,
    submitted_at, updated_at
  )
  VALUES (
    v_user_id, p_profession, btrim(p_applicant_name), btrim(p_applicant_phone), p_applicant_age,
    v_score, v_answers, p_has_diploma, p_diploma_storage_path,
    p_references, p_work_samples, 'pending_review', NULL, NULL, NULL, now(), now()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    profession = EXCLUDED.profession,
    applicant_name = EXCLUDED.applicant_name,
    applicant_phone = EXCLUDED.applicant_phone,
    applicant_age = EXCLUDED.applicant_age,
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

REVOKE ALL ON FUNCTION public.submit_blue_card_verification(text, jsonb, boolean, text, jsonb, jsonb, text, text, integer)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_blue_card_verification(text, jsonb, boolean, text, jsonb, jsonb, text, text, integer)
TO authenticated;

CREATE TABLE IF NOT EXISTS public.marketplace_listing_usage (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_subscription_id text NOT NULL,
  period_start timestamptz NOT NULL,
  period_end timestamptz NOT NULL,
  listing_count integer NOT NULL DEFAULT 0 CHECK (listing_count BETWEEN 0 AND 20),
  PRIMARY KEY (user_id, stripe_subscription_id, period_start),
  CHECK (period_end > period_start)
);

ALTER TABLE public.marketplace_listing_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.marketplace_listing_usage FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.marketplace_listing_usage TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.marketplace_listing_usage TO service_role;

CREATE POLICY "users_read_own_marketplace_listing_usage"
ON public.marketplace_listing_usage FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.assign_marketplace_listing_type()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  seller_category text;
  seller_status text;
  seller_marketplace_access boolean;
  free_claim_user_id uuid;
  subscription_id text;
  period_start timestamptz;
  period_end timestamptz;
  claimed_period_start timestamptz;
BEGIN
  SELECT account_category, account_status, marketplace_access
  INTO seller_category, seller_status, seller_marketplace_access
  FROM public.profiles
  WHERE user_id = NEW.seller_id;

  IF seller_status IS DISTINCT FROM 'active' THEN
    RAISE EXCEPTION 'An active account is required to publish a listing';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.seller_id <> OLD.seller_id THEN
      RAISE EXCEPTION 'A listing cannot be transferred to another seller';
    END IF;
    NEW.is_free_listing := OLD.is_free_listing;
  ELSIF seller_marketplace_access THEN
    SELECT stripe_subscription_id,
      coalesce(current_period_start, current_period_end - interval '1 month'),
      current_period_end
    INTO subscription_id, period_start, period_end
    FROM public.company_subscriptions
    WHERE user_id = NEW.seller_id
      AND plan IN ('marketplace_access', 'company_marketplace', 'unionist')
      AND status IN ('active', 'trialing')
      AND current_period_end > now()
    ORDER BY current_period_end DESC
    LIMIT 1;

    IF subscription_id IS NULL OR period_start IS NULL OR period_end IS NULL THEN
      RAISE EXCEPTION 'An active Marketplace subscription period is required';
    END IF;

    INSERT INTO public.marketplace_listing_usage AS current_usage (
      user_id, stripe_subscription_id, period_start, period_end, listing_count
    )
    VALUES (NEW.seller_id, subscription_id, period_start, period_end, 1)
    ON CONFLICT (user_id, stripe_subscription_id, period_start)
    DO UPDATE SET listing_count = current_usage.listing_count + 1,
                  period_end = EXCLUDED.period_end
    WHERE current_usage.listing_count < 20
    RETURNING period_start INTO claimed_period_start;

    IF claimed_period_start IS NULL THEN
      RAISE EXCEPTION 'The monthly Marketplace listing limit has been reached';
    END IF;
    NEW.is_free_listing := false;
  ELSE
    INSERT INTO public.marketplace_free_listing_claims (user_id)
    VALUES (NEW.seller_id)
    ON CONFLICT (user_id) DO NOTHING
    RETURNING user_id INTO free_claim_user_id;

    IF free_claim_user_id IS NULL THEN
      RAISE EXCEPTION 'The free Marketplace listing has already been used';
    END IF;
    NEW.is_free_listing := true;
  END IF;

  NEW.listing_type := CASE
    WHEN seller_category = 'company' THEN 'company_showcase'
    ELSE 'individual_sale'
  END;
  RETURN NEW;
END;
$$;
