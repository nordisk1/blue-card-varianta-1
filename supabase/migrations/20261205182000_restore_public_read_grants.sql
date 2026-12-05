BEGIN;

-- RLS remains the source of row-level authorization. These grants restore the
-- table-level privilege required by PostgREST for intentionally public reads.
GRANT SELECT ON public.marketplace_products TO anon, authenticated;
GRANT SELECT ON public.feed_posts TO anon, authenticated;
GRANT SELECT ON public.portfolio_works TO anon, authenticated;
GRANT SELECT ON public.portfolio_photos TO anon, authenticated;

COMMIT;
