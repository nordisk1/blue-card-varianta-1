/*
# Create content reports and moderation access

1. New Tables
- `content_reports`: a signed-in member reports a feed post or a comment.
  - `reporter_id` (defaults to the signed-in user)
  - `post_id` or `comment_id` (exactly one is set)
  - `reason` (spam, inappropriate, scam or other)
  - `details` (optional, up to 500 characters)
  - `status` (open or dismissed) and `resolved_at`

2. Security
- Enable RLS on `content_reports`.
- Members can only insert reports in their own name. A member can report the same item only once.
- Only administrators can read reports, dismiss them, or change their status.
- Administrators can delete any feed post or comment, so moderation can remove unsafe content.
- No anonymous access.
*/

CREATE TABLE IF NOT EXISTS content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  post_id uuid REFERENCES feed_posts(id) ON DELETE CASCADE,
  comment_id uuid REFERENCES feed_comments(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (reason IN ('spam', 'inappropriate', 'scam', 'other')),
  details text CHECK (details IS NULL OR char_length(details) <= 500),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  CHECK ((post_id IS NOT NULL) <> (comment_id IS NOT NULL))
);

CREATE UNIQUE INDEX IF NOT EXISTS content_reports_reporter_post_idx
  ON content_reports (reporter_id, post_id) WHERE post_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS content_reports_reporter_comment_idx
  ON content_reports (reporter_id, comment_id) WHERE comment_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS content_reports_status_created_idx
  ON content_reports (status, created_at DESC);

ALTER TABLE content_reports ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON content_reports FROM anon;
GRANT INSERT ON content_reports TO authenticated;
GRANT SELECT ON content_reports TO authenticated;
GRANT UPDATE (status, resolved_at) ON content_reports TO authenticated;

DROP POLICY IF EXISTS "member_insert_content_reports" ON content_reports;
CREATE POLICY "member_insert_content_reports" ON content_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "admin_select_content_reports" ON content_reports;
CREATE POLICY "admin_select_content_reports" ON content_reports FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid()));

DROP POLICY IF EXISTS "admin_update_content_reports" ON content_reports;
CREATE POLICY "admin_update_content_reports" ON content_reports FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid()));

DROP POLICY IF EXISTS "admin_delete_feed_posts" ON feed_posts;
CREATE POLICY "admin_delete_feed_posts" ON feed_posts FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid()));

DROP POLICY IF EXISTS "admin_delete_feed_comments" ON feed_comments;
CREATE POLICY "admin_delete_feed_comments" ON feed_comments FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid()));
