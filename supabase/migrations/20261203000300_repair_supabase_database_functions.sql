-- Repair database functions reported by Supabase lint and close direct REST
-- access to trigger-only SECURITY DEFINER functions.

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
#variable_conflict use_column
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
    SELECT 1
    FROM public.blue_card_verification_applications AS existing_application
    WHERE existing_application.user_id = v_user_id
      AND existing_application.review_status = 'approved'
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

REVOKE ALL ON FUNCTION public.submit_blue_card_verification(
  text, jsonb, boolean, text, jsonb, jsonb, text, text, integer
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_blue_card_verification(
  text, jsonb, boolean, text, jsonb, jsonb, text, text, integer
) TO authenticated;

-- This legacy database RPC is not used by the current Edge Function flow. It
-- references obsolete columns (plan_id) and invalid account status values.
DROP FUNCTION IF EXISTS public.handle_stripe_webhook(json, text);

-- Trigger functions cannot be called usefully through the REST API. Revoking
-- direct EXECUTE privileges keeps them available to PostgreSQL triggers.
REVOKE ALL ON FUNCTION public.assign_marketplace_listing_type() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.create_affiliate_account_for_profile() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_magazine_review_fields() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ensure_profile_referral_code() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.generate_magazine_article_slug() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_frontend_user_signup() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_ethics_case_fields() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_profile_account_status() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_portfolio_photos_to_feed() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_portfolio_work_to_feed() FROM PUBLIC, anon, authenticated;
