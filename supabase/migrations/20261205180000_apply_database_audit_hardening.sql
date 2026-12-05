-- Database audit hardening. Apply as a forward migration; do not edit historical migrations.

BEGIN;

-- The original migrations exposed a reusable administrator password. Replace it with
-- an unknown random hash and revoke active sessions; the owner must use password reset.
DO $$
DECLARE
  v_admin_id uuid;
BEGIN
  SELECT id INTO v_admin_id
  FROM auth.users
  WHERE lower(email) = 'nordiskgrup@gmail.com';

  IF v_admin_id IS NOT NULL THEN
    UPDATE auth.users
    SET encrypted_password = extensions.crypt(
          extensions.gen_random_uuid()::text || extensions.gen_random_uuid()::text,
          extensions.gen_salt('bf')
        ),
        updated_at = now()
    WHERE id = v_admin_id;

    DELETE FROM auth.sessions WHERE user_id = v_admin_id;
  END IF;
END;
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.portfolio_photos ph
    JOIN public.portfolio_works pw ON pw.id = ph.work_id
    WHERE ph.user_id <> pw.user_id
  ) THEN
    RAISE EXCEPTION 'portfolio_photos contains work/user ownership mismatches';
  END IF;
END;
$$;

ALTER TABLE public.portfolio_works
  DROP CONSTRAINT IF EXISTS portfolio_works_id_user_key;
ALTER TABLE public.portfolio_works
  ADD CONSTRAINT portfolio_works_id_user_key UNIQUE (id, user_id);

ALTER TABLE public.portfolio_photos
  DROP CONSTRAINT IF EXISTS portfolio_photos_work_user_fk;
ALTER TABLE public.portfolio_photos
  ADD CONSTRAINT portfolio_photos_work_user_fk
  FOREIGN KEY (work_id, user_id)
  REFERENCES public.portfolio_works (id, user_id)
  ON DELETE CASCADE;

DROP POLICY IF EXISTS insert_own_portfolio_photos ON public.portfolio_photos;
CREATE POLICY insert_own_portfolio_photos
ON public.portfolio_photos FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.portfolio_works pw
    WHERE pw.id = work_id
      AND pw.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS update_own_portfolio_photos ON public.portfolio_photos;
CREATE POLICY update_own_portfolio_photos
ON public.portfolio_photos FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.portfolio_works pw
    WHERE pw.id = work_id
      AND pw.user_id = auth.uid()
  )
);

ALTER TABLE public.profile_reputation_adjustments
  ALTER COLUMN granted_by DROP NOT NULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.marketplace_reviews mr
    JOIN public.marketplace_sales ms ON ms.id = mr.sale_id
    WHERE mr.seller_id <> ms.seller_id
       OR mr.reviewer_id <> ms.buyer_id
  ) THEN
    RAISE EXCEPTION 'marketplace_reviews contains sale-party mismatches';
  END IF;
END;
$$;

ALTER TABLE public.marketplace_sales
  DROP CONSTRAINT IF EXISTS marketplace_sales_id_parties_key;
ALTER TABLE public.marketplace_sales
  ADD CONSTRAINT marketplace_sales_id_parties_key UNIQUE (id, seller_id, buyer_id);

ALTER TABLE public.marketplace_reviews
  DROP CONSTRAINT IF EXISTS marketplace_reviews_sale_parties_fk;
ALTER TABLE public.marketplace_reviews
  ADD CONSTRAINT marketplace_reviews_sale_parties_fk
  FOREIGN KEY (sale_id, seller_id, reviewer_id)
  REFERENCES public.marketplace_sales (id, seller_id, buyer_id)
  ON DELETE CASCADE;

-- Ethics mutations are server-authorized and vote totals are server-derived.
DROP POLICY IF EXISTS ethics_cases_insert_authenticated ON public.ethics_cases;
DROP POLICY IF EXISTS ethics_cases_update_authenticated ON public.ethics_cases;
DROP POLICY IF EXISTS ethics_votes_insert_own ON public.ethics_votes;
REVOKE INSERT, UPDATE, DELETE ON public.ethics_cases FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.ethics_votes FROM authenticated;

CREATE OR REPLACE FUNCTION public.create_ethics_case(
  p_defendant_name text,
  p_initiator_name text,
  p_motive_text text,
  p_proposed_sanction text
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_case_id bigint;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid()
      AND blue_card_active = true
      AND can_propose_sanctions = true
  ) AND NOT public.is_full_admin() THEN
    RAISE EXCEPTION 'Nu ai permisiunea de a publica sesizări.';
  END IF;

  IF char_length(btrim(p_defendant_name)) NOT BETWEEN 2 AND 120
     OR char_length(btrim(p_initiator_name)) NOT BETWEEN 2 AND 120
     OR char_length(btrim(p_motive_text)) NOT BETWEEN 10 AND 3000
     OR char_length(btrim(p_proposed_sanction)) NOT BETWEEN 3 AND 500 THEN
    RAISE EXCEPTION 'Datele sesizării sunt invalide.';
  END IF;

  INSERT INTO public.ethics_cases (
    defendant_name, initiator_name, motive_text, proposed_sanction
  )
  VALUES (
    btrim(p_defendant_name), btrim(p_initiator_name),
    btrim(p_motive_text), btrim(p_proposed_sanction)
  )
  RETURNING id INTO v_case_id;

  RETURN v_case_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.cast_ethics_vote(
  p_case_id bigint,
  p_vote_type text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid()
      AND blue_card_active = true
      AND can_vote = true
  ) AND NOT public.is_full_admin() THEN
    RAISE EXCEPTION 'Nu ai permisiunea de a vota.';
  END IF;

  IF p_vote_type NOT IN ('DA', 'NU') THEN
    RAISE EXCEPTION 'Tip de vot invalid.';
  END IF;

  INSERT INTO public.ethics_votes (case_id, user_id, vote_type)
  SELECT p_case_id, auth.uid(), p_vote_type
  FROM public.ethics_cases
  WHERE id = p_case_id AND is_active = true
  ON CONFLICT (case_id, user_id) DO NOTHING;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sesizarea nu este activă sau ai votat deja.';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.add_ethics_defense(
  p_case_id bigint,
  p_defense_text text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid()
      AND blue_card_active = true
  ) AND NOT public.is_full_admin() THEN
    RAISE EXCEPTION 'Nu ai permisiunea de a adăuga o replică.';
  END IF;

  IF char_length(btrim(p_defense_text)) NOT BETWEEN 3 AND 3000 THEN
    RAISE EXCEPTION 'Replica este invalidă.';
  END IF;

  UPDATE public.ethics_cases
  SET defense_text = btrim(p_defense_text)
  WHERE id = p_case_id AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sesizarea nu este activă.';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_ethics_vote_totals()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE public.ethics_cases ec
  SET votes_yes = totals.votes_yes,
      votes_no = totals.votes_no
  FROM (
    SELECT case_id,
      count(*) FILTER (WHERE vote_type = 'DA')::integer AS votes_yes,
      count(*) FILTER (WHERE vote_type = 'NU')::integer AS votes_no
    FROM public.ethics_votes
    WHERE case_id = NEW.case_id
    GROUP BY case_id
  ) totals
  WHERE ec.id = totals.case_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_ethics_vote_totals ON public.ethics_votes;
CREATE TRIGGER sync_ethics_vote_totals
AFTER INSERT ON public.ethics_votes
FOR EACH ROW EXECUTE FUNCTION public.sync_ethics_vote_totals();

REVOKE ALL ON FUNCTION public.create_ethics_case(text, text, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.cast_ethics_vote(bigint, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.add_ethics_defense(bigint, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_ethics_case(text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cast_ethics_vote(bigint, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_ethics_defense(bigint, text) TO authenticated;

-- Public profiles expose only fields documented as public profile content.
CREATE OR REPLACE VIEW public.public_profiles
WITH (security_invoker = false) AS
SELECT
  user_id,
  account_category,
  company_type,
  full_name,
  phone,
  county,
  city,
  null::integer AS age,
  profession,
  null::text AS cui,
  null::text AS address,
  null::text AS administrator,
  website,
  null::text AS email,
  founded_year,
  services,
  avatar_url,
  bio,
  profile_completed,
  account_status,
  false AS marketplace_access,
  blue_card_active,
  null::text AS referral_code,
  slug,
  blue_card_since,
  created_at,
  created_at AS updated_at
FROM public.profiles
WHERE profile_completed = true
  AND (account_status = 'active' OR blue_card_active = true);

GRANT SELECT ON public.public_profiles TO anon, authenticated;
REVOKE SELECT ON public.profiles FROM anon;

CREATE INDEX IF NOT EXISTS idx_feed_posts_created_at
  ON public.feed_posts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_magazine_articles_status_created
  ON public.magazine_articles (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_portfolio_works_user_position
  ON public.portfolio_works (user_id, position);
CREATE INDEX IF NOT EXISTS idx_portfolio_photos_work_position
  ON public.portfolio_photos (work_id, position);
CREATE INDEX IF NOT EXISTS idx_profiles_blue_card_since
  ON public.profiles (blue_card_active, blue_card_since DESC)
  WHERE blue_card_active = true;
CREATE INDEX IF NOT EXISTS idx_marketplace_seller_type_created
  ON public.marketplace_products (seller_id, listing_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_answers_question_accept_created
  ON public.community_answers (question_id, is_accepted DESC, created_at);

DROP INDEX IF EXISTS public.idx_profiles_slug;
DROP INDEX IF EXISTS public.idx_profiles_referral_code_lookup;

COMMIT;
