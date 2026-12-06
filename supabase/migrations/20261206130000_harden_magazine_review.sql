BEGIN;

DROP POLICY IF EXISTS "authenticated_insert_magazine_articles" ON public.magazine_articles;
CREATE POLICY "authenticated_insert_magazine_articles"
ON public.magazine_articles FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND (
    public.is_full_admin()
    OR (
      status = 'pending_review'
      AND review_notes IS NULL
      AND reviewed_by IS NULL
      AND reviewed_at IS NULL
    )
  )
);

CREATE OR REPLACE FUNCTION public.review_magazine_article(
  p_article_id uuid,
  p_action text,
  p_notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin uuid := auth.uid();
  v_notes text := NULLIF(btrim(p_notes), '');
BEGIN
  IF v_admin IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF NOT public.is_full_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;
  IF p_action IS NULL OR p_action NOT IN ('approve', 'reject') THEN
    RAISE EXCEPTION 'Invalid review action (use approve or reject)';
  END IF;
  IF p_article_id IS NULL THEN
    RAISE EXCEPTION 'Article id is required';
  END IF;
  IF p_action = 'reject' AND v_notes IS NULL THEN
    RAISE EXCEPTION 'Review notes are required when returning an article';
  END IF;

  UPDATE public.magazine_articles
  SET status = CASE p_action WHEN 'approve' THEN 'approved' ELSE 'rejected' END,
      review_notes = v_notes,
      reviewed_by = v_admin,
      reviewed_at = now()
  WHERE id = p_article_id AND status IN ('pending_review', 'rejected');

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Article not found or no longer awaiting review';
  END IF;
END;
$$;

COMMIT;
