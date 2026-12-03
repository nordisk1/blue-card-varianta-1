/*
Publish portfolio work as a feed item and keep its public post synchronized with
the owner's portfolio photos and work details.
*/

ALTER TABLE public.feed_posts
  DROP CONSTRAINT IF EXISTS feed_posts_category_check;

ALTER TABLE public.feed_posts
  ADD CONSTRAINT feed_posts_category_check
  CHECK (category IN ('company', 'job', 'course', 'completed_work'));

ALTER TABLE public.feed_posts
  ADD COLUMN IF NOT EXISTS portfolio_work_id uuid
  REFERENCES public.portfolio_works(id) ON DELETE CASCADE;

ALTER TABLE public.feed_posts
  DROP CONSTRAINT IF EXISTS feed_posts_photos_max_check;

ALTER TABLE public.feed_posts
  ADD CONSTRAINT feed_posts_photos_max_check
  CHECK (cardinality(photos) <= 6);

CREATE UNIQUE INDEX IF NOT EXISTS idx_feed_posts_portfolio_work_id
  ON public.feed_posts(portfolio_work_id)
  WHERE portfolio_work_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.sync_portfolio_work_to_feed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  post_body text;
BEGIN
  post_body := left(
    concat_ws(
      E'\n\n',
      'Tip lucrare: ' || NEW.work_type,
      nullif(btrim(NEW.description), ''),
      CASE
        WHEN nullif(btrim(NEW.address), '') IS NOT NULL
          THEN 'Locație: ' || btrim(NEW.address)
        ELSE NULL
      END
    ),
    2000
  );

  INSERT INTO public.feed_posts (
    author_id,
    category,
    title,
    body,
    photos,
    portfolio_work_id
  )
  VALUES (
    NEW.user_id,
    'completed_work',
    left('Lucrare efectuată: ' || NEW.title, 120),
    post_body,
    ARRAY(
      SELECT pp.storage_path
      FROM public.portfolio_photos pp
      WHERE pp.work_id = NEW.id
      ORDER BY pp.position, pp.created_at
      LIMIT 6
    ),
    NEW.id
  )
  ON CONFLICT (portfolio_work_id) WHERE portfolio_work_id IS NOT NULL
  DO UPDATE SET
    author_id = EXCLUDED.author_id,
    category = EXCLUDED.category,
    title = EXCLUDED.title,
    body = EXCLUDED.body;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS portfolio_work_feed_sync ON public.portfolio_works;
CREATE TRIGGER portfolio_work_feed_sync
AFTER INSERT OR UPDATE ON public.portfolio_works
FOR EACH ROW EXECUTE FUNCTION public.sync_portfolio_work_to_feed();

CREATE OR REPLACE FUNCTION public.sync_portfolio_photos_to_feed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  affected_work_id uuid;
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    affected_work_id := OLD.work_id;
    UPDATE public.feed_posts
    SET photos = ARRAY(
      SELECT pp.storage_path
      FROM public.portfolio_photos pp
      WHERE pp.work_id = affected_work_id
      ORDER BY pp.position, pp.created_at
      LIMIT 6
    )
    WHERE portfolio_work_id = affected_work_id;
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    affected_work_id := NEW.work_id;
    UPDATE public.feed_posts
    SET photos = ARRAY(
      SELECT pp.storage_path
      FROM public.portfolio_photos pp
      WHERE pp.work_id = affected_work_id
      ORDER BY pp.position, pp.created_at
      LIMIT 6
    )
    WHERE portfolio_work_id = affected_work_id;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS portfolio_photos_feed_sync ON public.portfolio_photos;
CREATE TRIGGER portfolio_photos_feed_sync
AFTER INSERT OR UPDATE OR DELETE ON public.portfolio_photos
FOR EACH ROW EXECUTE FUNCTION public.sync_portfolio_photos_to_feed();

INSERT INTO public.feed_posts (
  author_id,
  category,
  title,
  body,
  photos,
  portfolio_work_id,
  created_at
)
SELECT
  work.user_id,
  'completed_work',
  left('Lucrare efectuată: ' || work.title, 120),
  left(
    concat_ws(
      E'\n\n',
      'Tip lucrare: ' || work.work_type,
      nullif(btrim(work.description), ''),
      CASE
        WHEN nullif(btrim(work.address), '') IS NOT NULL
          THEN 'Locație: ' || btrim(work.address)
        ELSE NULL
      END
    ),
    2000
  ),
  ARRAY(
    SELECT photo.storage_path
    FROM public.portfolio_photos photo
    WHERE photo.work_id = work.id
    ORDER BY photo.position, photo.created_at
    LIMIT 6
  ),
  work.id,
  work.created_at
FROM public.portfolio_works work
ON CONFLICT (portfolio_work_id) WHERE portfolio_work_id IS NOT NULL
DO UPDATE SET
  author_id = EXCLUDED.author_id,
  category = EXCLUDED.category,
  title = EXCLUDED.title,
  body = EXCLUDED.body,
  photos = EXCLUDED.photos;

UPDATE storage.buckets
SET file_size_limit = 8388608,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
WHERE id = 'portfolio-photos';
