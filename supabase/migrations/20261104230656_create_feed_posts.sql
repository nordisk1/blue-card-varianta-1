/*
# Community feed posts

## Summary
Adds a community feed where Blue Card members publish short posts. Posts come in three
kinds: company updates, job openings and course announcements. Marketplace listings
are shown alongside these posts on the feed, so no listing data is copied here.

## New tables
1. `feed_posts`
   - `id`: unique identifier.
   - `author_id`: the member who wrote the post (defaults to the signed-in user).
   - `category`: one of `company`, `job`, `course`.
   - `title`: 3 to 120 characters.
   - `body`: 10 to 2000 characters.
   - `created_at`: when the post was published.

## Security
1. Row level security is enabled on `feed_posts`.
2. Anyone (including visitors who are not signed in) can read posts.
3. Only active members (Blue Card holders or administrators) can publish, and the author
   must be the signed-in user.
4. Authors can delete their own posts. Posts cannot be edited.
5. Grants are limited to the verbs the app uses.

## Notes
1. Additive change; no existing data is modified.
2. Safe to re-run: the table, index and policies are created only if missing.
*/

CREATE TABLE IF NOT EXISTS feed_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('company', 'job', 'course')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 120),
  body text NOT NULL CHECK (char_length(body) BETWEEN 10 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_feed_posts_category_created ON feed_posts(category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feed_posts_author ON feed_posts(author_id);

ALTER TABLE feed_posts ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON feed_posts TO anon, authenticated;
GRANT INSERT, DELETE ON feed_posts TO authenticated;

DROP POLICY IF EXISTS "public_select_feed_posts" ON feed_posts;
CREATE POLICY "public_select_feed_posts"
ON feed_posts FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "member_insert_feed_posts" ON feed_posts;
CREATE POLICY "member_insert_feed_posts"
ON feed_posts FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = author_id
  AND (
    EXISTS (SELECT 1 FROM blue_card_members WHERE blue_card_members.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
  )
);

DROP POLICY IF EXISTS "delete_own_feed_posts" ON feed_posts;
CREATE POLICY "delete_own_feed_posts"
ON feed_posts FOR DELETE
TO authenticated
USING (auth.uid() = author_id);
