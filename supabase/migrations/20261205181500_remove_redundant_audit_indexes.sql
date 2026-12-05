BEGIN;

-- The existing magazine status index already has the exact (status, created_at)
-- column order, so the new audit index would duplicate it.
DROP INDEX IF EXISTS public.idx_magazine_articles_status_created;

-- Composite indexes below cover the left-prefix lookups used by these older
-- single-column indexes.
DROP INDEX IF EXISTS public.idx_portfolio_works_user_id;
DROP INDEX IF EXISTS public.idx_portfolio_photos_work_id;

COMMIT;
