BEGIN;

DROP POLICY IF EXISTS public_select_products ON public.marketplace_products;
CREATE POLICY public_select_products
ON public.marketplace_products FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS public_select_feed_posts ON public.feed_posts;
CREATE POLICY public_select_feed_posts
ON public.feed_posts FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS public_select_portfolio_works ON public.portfolio_works;
CREATE POLICY public_select_portfolio_works
ON public.portfolio_works FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS public_select_portfolio_photos ON public.portfolio_photos;
CREATE POLICY public_select_portfolio_photos
ON public.portfolio_photos FOR SELECT
TO anon, authenticated
USING (true);

COMMIT;
