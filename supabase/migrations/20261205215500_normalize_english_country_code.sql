BEGIN;

UPDATE public.profiles
SET country_code = 'EN'
WHERE country_code = 'GB';

UPDATE public.feed_posts
SET country_code = 'EN'
WHERE country_code = 'GB';

UPDATE public.marketplace_products
SET country_code = 'EN'
WHERE country_code = 'GB';

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_country_code_check;
ALTER TABLE public.feed_posts
  DROP CONSTRAINT IF EXISTS feed_posts_country_code_check;
ALTER TABLE public.marketplace_products
  DROP CONSTRAINT IF EXISTS marketplace_products_country_code_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_country_code_check
  CHECK (country_code IN ('RO', 'EN', 'FR', 'DE', 'ES'));
ALTER TABLE public.feed_posts
  ADD CONSTRAINT feed_posts_country_code_check
  CHECK (country_code IN ('RO', 'EN', 'FR', 'DE', 'ES'));
ALTER TABLE public.marketplace_products
  ADD CONSTRAINT marketplace_products_country_code_check
  CHECK (country_code IN ('RO', 'EN', 'FR', 'DE', 'ES'));

COMMIT;
