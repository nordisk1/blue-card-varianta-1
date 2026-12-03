/*
# Magazine review workflow (reportages, advertorials, news, tech)

## Purpose
Adds an approval workflow on top of magazine_articles so reporter submissions
(advertorials, reportages, etc.) are reviewed by an admin before going public.

- New columns on magazine_articles:
  - status ('pending_review' | 'approved' | 'rejected'), default 'pending_review'
    for new submissions. Existing rows are backfilled to 'approved' so the
    already-public archive stays public.
  - review_notes: admin message with suggestions for the author.
  - reviewed_by / reviewed_at: who/when reviewed.
  - media: jsonb array of {type:'image'|'video', url, ...} for short videos and
    extra photos uploaded by the reporter.
- RLS: public sees only 'approved'; authors see their own (any status); admins
  see all. Authors can only edit their own pending/rejected rows and cannot
  self-approve (a trigger forces status back to 'pending_review' and clears
  review fields on any author update).
- Storage bucket 'magazine-media' (public read, owner write/delete) for the
  photos and short videos attached to articles.
- RPC review_magazine_article(article_id, action, notes): admin-only, sets
  status/notes/reviewer server-side.

## Apply order
Run after 20261115020000_create_magazine_articles.sql and after the
20261108210000 admin roles migration (uses public.is_full_admin()).
*/

-- =====================================================================
-- 1. New columns
-- =====================================================================

ALTER TABLE public.magazine_articles
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS review_notes text,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS media jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(media) = 'array');

-- Backfill already-published articles as approved so they stay public.
UPDATE public.magazine_articles SET status = 'approved' WHERE status = 'pending_review';

CREATE INDEX IF NOT EXISTS idx_magazine_articles_status
  ON public.magazine_articles(status, created_at DESC);

-- =====================================================================
-- 2. RLS: public sees approved; author sees own; admin sees all
-- =====================================================================
-- Guard is_full_admin() behind auth.uid() IS NOT NULL so anon (which lacks
-- EXECUTE on is_full_admin) never calls it.

DROP POLICY IF EXISTS "public_read_magazine_articles" ON public.magazine_articles;
DROP POLICY IF EXISTS "read_approved_or_own_or_admin_magazine_articles" ON public.magazine_articles;
CREATE POLICY "read_approved_or_own_or_admin_magazine_articles"
ON public.magazine_articles FOR SELECT
TO anon, authenticated
USING (
  status = 'approved'
  OR (auth.uid() IS NOT NULL AND (user_id = auth.uid() OR public.is_full_admin()))
);

DROP POLICY IF EXISTS "authenticated_insert_magazine_articles" ON public.magazine_articles;
CREATE POLICY "authenticated_insert_magazine_articles"
ON public.magazine_articles FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() IS NOT NULL
  AND user_id = auth.uid()
  AND (status = 'pending_review' OR public.is_full_admin())
);

DROP POLICY IF EXISTS "author_or_admin_update_magazine_articles" ON public.magazine_articles;
CREATE POLICY "author_or_admin_update_magazine_articles"
ON public.magazine_articles FOR UPDATE
TO authenticated
USING (
  (user_id = auth.uid() AND status IN ('pending_review', 'rejected'))
  OR public.is_full_admin()
)
WITH CHECK (
  (user_id = auth.uid() AND status = 'pending_review')
  OR public.is_full_admin()
);

-- DELETE policy is unchanged (author or admin); restate for clarity.
DROP POLICY IF EXISTS "author_or_admin_delete_magazine_articles" ON public.magazine_articles;
CREATE POLICY "author_or_admin_delete_magazine_articles"
ON public.magazine_articles FOR DELETE
TO authenticated
USING (
  user_id = auth.uid()
  OR public.is_full_admin()
);

-- =====================================================================
-- 3. Trigger: authors cannot self-approve or set review fields
-- =====================================================================

CREATE OR REPLACE FUNCTION public.enforce_magazine_review_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- service_role (edge functions) and full admins manage review fields freely.
  IF COALESCE(auth.role(), '') = 'service_role' OR public.is_full_admin() THEN
    RETURN NEW;
  END IF;

  -- Non-admin author edit: resubmit as pending, clear admin review fields,
  -- and keep ownership unchanged.
  NEW.status := 'pending_review';
  NEW.review_notes := NULL;
  NEW.reviewed_by := NULL;
  NEW.reviewed_at := NULL;
  NEW.user_id := OLD.user_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS magazine_articles_enforce_review_fields ON public.magazine_articles;
CREATE TRIGGER magazine_articles_enforce_review_fields
BEFORE UPDATE ON public.magazine_articles
FOR EACH ROW EXECUTE FUNCTION public.enforce_magazine_review_fields();

-- =====================================================================
-- 4. Storage bucket for photos and short videos
-- =====================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'magazine-media',
  'magazine-media',
  true,
  52428800, -- 50 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 52428800,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'];

DROP POLICY IF EXISTS "public_read_magazine_media" ON storage.objects;
CREATE POLICY "public_read_magazine_media"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'magazine-media');

DROP POLICY IF EXISTS "author_insert_magazine_media" ON storage.objects;
CREATE POLICY "author_insert_magazine_media"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'magazine-media'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "author_delete_magazine_media" ON storage.objects;
CREATE POLICY "author_delete_magazine_media"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'magazine-media'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- =====================================================================
-- 5. Admin review RPC
-- =====================================================================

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
  IF p_action NOT IN ('approve', 'reject') THEN
    RAISE EXCEPTION 'Invalid review action (use approve or reject)';
  END IF;
  IF p_article_id IS NULL THEN
    RAISE EXCEPTION 'Article id is required';
  END IF;

  UPDATE public.magazine_articles
  SET status = CASE p_action WHEN 'approve' THEN 'approved' ELSE 'rejected' END,
      review_notes = v_notes,
      reviewed_by = v_admin,
      reviewed_at = now()
  WHERE id = p_article_id;
END;
$$;

REVOKE ALL ON FUNCTION public.review_magazine_article(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_magazine_article(uuid, text, text) TO authenticated, service_role;


-- =====================================================================
-- 6. Article slug — every publication gets its own shareable URL
-- =====================================================================
-- Without a slug the /revista/:slug route cannot resolve. Generate a URL-safe
-- slug from the title on insert (with a short random suffix for uniqueness)
-- and backfill existing rows.

ALTER TABLE public.magazine_articles
  ADD COLUMN IF NOT EXISTS slug text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_magazine_articles_slug
  ON public.magazine_articles(slug);

CREATE OR REPLACE FUNCTION public.generate_magazine_article_slug()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_base text;
  v_slug text;
  v_attempts integer := 0;
BEGIN
  IF NEW.slug IS NOT NULL THEN
    RETURN NEW;
  END IF;

  v_base := lower(regexp_replace(trim(coalesce(NEW.title, 'articol')), '[^a-zA-Z0-9ăâîșțĂÂÎȘȚ]+', '-', 'g'));
  v_base := btrim(regexp_replace(v_base, '-+', '-', 'g'), '-');
  IF v_base = '' THEN
    v_base := 'articol';
  END IF;

  LOOP
    v_slug := v_base || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
    v_attempts := v_attempts + 1;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.magazine_articles WHERE slug = v_slug) OR v_attempts > 12;
  END LOOP;

  NEW.slug := v_slug;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS magazine_articles_generate_slug ON public.magazine_articles;
CREATE TRIGGER magazine_articles_generate_slug
BEFORE INSERT ON public.magazine_articles
FOR EACH ROW EXECUTE FUNCTION public.generate_magazine_article_slug();

-- Backfill slugs for existing rows.
DO $$
DECLARE
  rec RECORD;
  v_base text;
  v_slug text;
BEGIN
  FOR rec IN SELECT id, title FROM public.magazine_articles WHERE slug IS NULL
  LOOP
    v_base := lower(regexp_replace(trim(coalesce(rec.title, 'articol')), '[^a-zA-Z0-9ăâîșțĂÂÎȘȚ]+', '-', 'g'));
    v_base := btrim(regexp_replace(v_base, '-+', '-', 'g'), '-');
    IF v_base = '' THEN v_base := 'articol'; END IF;
    v_slug := v_base || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
    UPDATE public.magazine_articles SET slug = v_slug WHERE id = rec.id;
  END LOOP;
END $$;
