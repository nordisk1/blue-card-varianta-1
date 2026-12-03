/*
# Create magazine_articles table

1. New Tables
- `magazine_articles`: Articles, news, site reportages, and advertorials published on the Revista page.
  - `id` (uuid, primary key)
  - `user_id` (uuid, references auth.users)
  - `author_name` (text, required)
  - `author_role` (text)
  - `title` (text, required)
  - `lead` (text, required)
  - `content` (text, required)
  - `category` (text, required: 'reportage', 'news', 'advertorial', 'tech')
  - `site_location` (text)
  - `county` (text)
  - `image_url` (text)
  - `external_link` (text)
  - `is_sponsored` (boolean, default false)
  - `views_count` (integer, default 0)
  - `likes_count` (integer, default 0)
  - `created_at` (timestamptz, default now())

2. Security
- Enable RLS on `magazine_articles`
- Anyone can read articles (anon and authenticated)
- Any authenticated user can insert articles (acting as reporter)
- Authors or admins can update or delete their own articles
*/

CREATE TABLE IF NOT EXISTS public.magazine_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name text NOT NULL,
  author_role text,
  title text NOT NULL,
  lead text NOT NULL,
  content text NOT NULL,
  category text NOT NULL CHECK (category IN ('reportage', 'news', 'advertorial', 'tech')),
  site_location text,
  county text,
  image_url text NOT NULL,
  external_link text,
  is_sponsored boolean NOT NULL DEFAULT false,
  views_count integer NOT NULL DEFAULT 0,
  likes_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.magazine_articles ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read articles
DROP POLICY IF EXISTS "public_read_magazine_articles" ON public.magazine_articles;
CREATE POLICY "public_read_magazine_articles" ON public.magazine_articles
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Allow any authenticated user to publish articles as a reporter
DROP POLICY IF EXISTS "authenticated_insert_magazine_articles" ON public.magazine_articles;
CREATE POLICY "authenticated_insert_magazine_articles" ON public.magazine_articles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

-- Allow authors or admins to update articles
DROP POLICY IF EXISTS "author_or_admin_update_magazine_articles" ON public.magazine_articles;
CREATE POLICY "author_or_admin_update_magazine_articles" ON public.magazine_articles
  FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (SELECT 1 FROM public.admin_users WHERE admin_users.user_id = auth.uid())
  )
  WITH CHECK (
    user_id = auth.uid() OR
    EXISTS (SELECT 1 FROM public.admin_users WHERE admin_users.user_id = auth.uid())
  );

-- Allow authors or admins to delete articles
DROP POLICY IF EXISTS "author_or_admin_delete_magazine_articles" ON public.magazine_articles;
CREATE POLICY "author_or_admin_delete_magazine_articles" ON public.magazine_articles
  FOR DELETE
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (SELECT 1 FROM public.admin_users WHERE admin_users.user_id = auth.uid())
  );

CREATE INDEX IF NOT EXISTS idx_magazine_articles_category ON public.magazine_articles(category, created_at DESC);
