BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS country_code text NOT NULL DEFAULT 'RO'
    CHECK (country_code IN ('RO', 'EN', 'FR', 'DE', 'ES')),
  ADD COLUMN IF NOT EXISTS content_language text NOT NULL DEFAULT 'ro'
    CHECK (content_language IN ('ro', 'en', 'fr', 'de', 'es'));

ALTER TABLE public.feed_posts
  ADD COLUMN IF NOT EXISTS country_code text NOT NULL DEFAULT 'RO'
    CHECK (country_code IN ('RO', 'EN', 'FR', 'DE', 'ES')),
  ADD COLUMN IF NOT EXISTS source_language text NOT NULL DEFAULT 'ro'
    CHECK (source_language IN ('ro', 'en', 'fr', 'de', 'es'));

ALTER TABLE public.marketplace_products
  ADD COLUMN IF NOT EXISTS country_code text NOT NULL DEFAULT 'RO'
    CHECK (country_code IN ('RO', 'EN', 'FR', 'DE', 'ES')),
  ADD COLUMN IF NOT EXISTS source_language text NOT NULL DEFAULT 'ro'
    CHECK (source_language IN ('ro', 'en', 'fr', 'de', 'es'));

CREATE INDEX IF NOT EXISTS idx_feed_posts_country_created
  ON public.feed_posts (country_code, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_marketplace_products_country_created
  ON public.marketplace_products (country_code, created_at DESC);

CREATE OR REPLACE FUNCTION public.set_feed_content_locale()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_country text;
  v_language text;
BEGIN
  SELECT country_code, content_language
  INTO v_country, v_language
  FROM public.profiles
  WHERE user_id = NEW.author_id;

  NEW.country_code := COALESCE(v_country, 'RO');
  NEW.source_language := COALESCE(v_language, 'ro');
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_marketplace_content_locale()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_country text;
  v_language text;
BEGIN
  SELECT country_code, content_language
  INTO v_country, v_language
  FROM public.profiles
  WHERE user_id = NEW.seller_id;

  NEW.country_code := COALESCE(v_country, 'RO');
  NEW.source_language := COALESCE(v_language, 'ro');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_feed_content_locale ON public.feed_posts;
CREATE TRIGGER set_feed_content_locale
BEFORE INSERT OR UPDATE OF author_id ON public.feed_posts
FOR EACH ROW
EXECUTE FUNCTION public.set_feed_content_locale();

DROP TRIGGER IF EXISTS set_marketplace_content_locale ON public.marketplace_products;
CREATE TRIGGER set_marketplace_content_locale
BEFORE INSERT OR UPDATE OF seller_id ON public.marketplace_products
FOR EACH ROW
EXECUTE FUNCTION public.set_marketplace_content_locale();

REVOKE ALL ON FUNCTION public.set_feed_content_locale()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_marketplace_content_locale()
  FROM PUBLIC, anon, authenticated;

DROP VIEW IF EXISTS public.public_profiles;
CREATE VIEW public.public_profiles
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
  country_code,
  content_language,
  created_at,
  created_at AS updated_at
FROM public.profiles
WHERE profile_completed = true
  AND (account_status = 'active' OR blue_card_active = true);

GRANT SELECT ON public.public_profiles TO anon, authenticated;

COMMIT;
