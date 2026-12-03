/*
# Comments on feed posts and marketplace listings

1. New Table
- `feed_comments`: a comment on either a feed post or a marketplace listing.
  - `post_id` (set for feed post comments) or `product_id` (set for listing comments). Exactly one must be set.
  - `author_id` (defaults to the signed-in user), `body` (1 to 1000 characters), `created_at`.

2. Security
- RLS enabled. Anyone can read comments, so visitors can follow discussions.
- Only signed-in users can comment, and only as themselves.
- Users can delete only their own comments. Comments cannot be edited.
- Grants: SELECT for anon and authenticated; INSERT and DELETE for authenticated.

3. Notes
- Comments are removed automatically when their post or listing is deleted.
- All statements are re-runnable.
*/

CREATE TABLE IF NOT EXISTS feed_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES feed_posts(id) ON DELETE CASCADE,
  product_id uuid REFERENCES marketplace_products(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((post_id IS NULL) <> (product_id IS NULL))
);

CREATE INDEX IF NOT EXISTS feed_comments_post_idx ON feed_comments (post_id, created_at);
CREATE INDEX IF NOT EXISTS feed_comments_product_idx ON feed_comments (product_id, created_at);

ALTER TABLE feed_comments ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON feed_comments TO anon, authenticated;
GRANT INSERT, DELETE ON feed_comments TO authenticated;

DROP POLICY IF EXISTS "public_select_feed_comments" ON feed_comments;
CREATE POLICY "public_select_feed_comments" ON feed_comments FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "author_insert_feed_comments" ON feed_comments;
CREATE POLICY "author_insert_feed_comments" ON feed_comments FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "delete_own_feed_comments" ON feed_comments;
CREATE POLICY "delete_own_feed_comments" ON feed_comments FOR DELETE
  TO authenticated USING (auth.uid() = author_id);
