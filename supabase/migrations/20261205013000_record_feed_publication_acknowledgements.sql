-- Audit evidence that the publisher acknowledged the public exposure of the
-- post, location and uploaded media.

ALTER TABLE public.feed_posts
  ADD COLUMN IF NOT EXISTS privacy_publication_acknowledged_at timestamptz;

ALTER TABLE public.portfolio_works
  ADD COLUMN IF NOT EXISTS privacy_publication_acknowledged_at timestamptz;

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
    portfolio_work_id,
    privacy_publication_acknowledged_at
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
    NEW.id,
    NEW.privacy_publication_acknowledged_at
  )
  ON CONFLICT (portfolio_work_id) WHERE portfolio_work_id IS NOT NULL
  DO UPDATE SET
    author_id = EXCLUDED.author_id,
    category = EXCLUDED.category,
    title = EXCLUDED.title,
    body = EXCLUDED.body,
    privacy_publication_acknowledged_at = EXCLUDED.privacy_publication_acknowledged_at;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS portfolio_work_feed_sync ON public.portfolio_works;
CREATE TRIGGER portfolio_work_feed_sync
AFTER INSERT OR UPDATE ON public.portfolio_works
FOR EACH ROW EXECUTE FUNCTION public.sync_portfolio_work_to_feed();
