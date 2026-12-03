/*
# Likes for feed posts and marketplace listings

1. New Tables
- `feed_post_likes`: one row per user who liked a feed post (`post_id`, `user_id`, `created_at`). Primary key (post_id, user_id) prevents double likes.
- `marketplace_product_likes`: same idea for marketplace listings shown in the feed.

2. New Views (read-only, run with the caller's rights)
- `feed_post_like_counts`: number of likes per feed post.
- `marketplace_product_like_counts`: number of likes per marketplace listing.
- `member_appreciation`: total likes received by each member across all their feed posts and listings. Drives the star badge.

3. Security
- RLS enabled on both like tables.
- Anyone (anon and signed-in users) can read likes, so counts are visible.
- Only signed-in users can like, and only as themselves (`user_id` defaults to auth.uid()).
- Members cannot like their own posts or listings.
- Users can remove only their own likes. No updates are allowed.
- Views use security_invoker so they respect the underlying table rules.

4. Notes
- All statements are re-runnable.
*/

CREATE TABLE IF NOT EXISTS feed_post_likes (
  post_id uuid NOT NULL REFERENCES feed_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS marketplace_product_likes (
  product_id uuid NOT NULL REFERENCES marketplace_products(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (product_id, user_id)
);

CREATE INDEX IF NOT EXISTS feed_post_likes_user_idx ON feed_post_likes (user_id);
CREATE INDEX IF NOT EXISTS marketplace_product_likes_user_idx ON marketplace_product_likes (user_id);

ALTER TABLE feed_post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace_product_likes ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON feed_post_likes TO anon, authenticated;
GRANT INSERT, DELETE ON feed_post_likes TO authenticated;
GRANT SELECT ON marketplace_product_likes TO anon, authenticated;
GRANT INSERT, DELETE ON marketplace_product_likes TO authenticated;

DROP POLICY IF EXISTS "public_select_feed_post_likes" ON feed_post_likes;
CREATE POLICY "public_select_feed_post_likes" ON feed_post_likes FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "member_insert_feed_post_likes" ON feed_post_likes;
CREATE POLICY "member_insert_feed_post_likes" ON feed_post_likes FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND NOT EXISTS (
      SELECT 1 FROM feed_posts p WHERE p.id = post_id AND p.author_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "delete_own_feed_post_likes" ON feed_post_likes;
CREATE POLICY "delete_own_feed_post_likes" ON feed_post_likes FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "public_select_product_likes" ON marketplace_product_likes;
CREATE POLICY "public_select_product_likes" ON marketplace_product_likes FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "member_insert_product_likes" ON marketplace_product_likes;
CREATE POLICY "member_insert_product_likes" ON marketplace_product_likes FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND NOT EXISTS (
      SELECT 1 FROM marketplace_products p WHERE p.id = product_id AND p.seller_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "delete_own_product_likes" ON marketplace_product_likes;
CREATE POLICY "delete_own_product_likes" ON marketplace_product_likes FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE VIEW feed_post_like_counts WITH (security_invoker = true) AS
  SELECT post_id, count(*)::int AS likes
  FROM feed_post_likes
  GROUP BY post_id;

CREATE OR REPLACE VIEW marketplace_product_like_counts WITH (security_invoker = true) AS
  SELECT product_id, count(*)::int AS likes
  FROM marketplace_product_likes
  GROUP BY product_id;

CREATE OR REPLACE VIEW member_appreciation WITH (security_invoker = true) AS
  SELECT user_id, sum(total)::int AS total
  FROM (
    SELECT p.author_id AS user_id, count(*) AS total
    FROM feed_post_likes l
    JOIN feed_posts p ON p.id = l.post_id
    GROUP BY p.author_id
    UNION ALL
    SELECT p.seller_id AS user_id, count(*) AS total
    FROM marketplace_product_likes l
    JOIN marketplace_products p ON p.id = l.product_id
    GROUP BY p.seller_id
  ) AS totals
  GROUP BY user_id;

GRANT SELECT ON feed_post_like_counts TO anon, authenticated;
GRANT SELECT ON marketplace_product_like_counts TO anon, authenticated;
GRANT SELECT ON member_appreciation TO anon, authenticated;
