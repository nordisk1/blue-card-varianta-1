/*
# Create in-app notifications for likes and comments

1. New Tables
- `notifications`: one row each time someone appreciates or comments on a member's feed post or marketplace listing.
  - `recipient_id` (the member who receives it), `actor_id` (the member who acted)
  - `kind` (post_like, post_comment, product_like, product_comment)
  - `post_id` or `product_id` (the item the notification is about)
  - `read_at` (empty until read) and `email_sent_at` (set when an email was sent)

2. Automatic creation
- Database triggers create a notification after a like or a comment is inserted.
- No notification is created when someone acts on their own item.
- Removing a like does not remove an earlier notification.

3. Security
- Enable RLS on `notifications`.
- Members can read only their own notifications and can only mark them as read.
- Triggers run with elevated rights, so members cannot create notifications for others.
- The email function (service role) can read rows and set `email_sent_at`.
- Trigger functions cannot be called directly by any role.
*/

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('post_like', 'post_comment', 'product_like', 'product_comment')),
  post_id uuid REFERENCES feed_posts(id) ON DELETE CASCADE,
  product_id uuid REFERENCES marketplace_products(id) ON DELETE CASCADE,
  email_sent_at timestamptz,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (actor_id <> recipient_id),
  CHECK ((kind IN ('post_like', 'post_comment')) = (post_id IS NOT NULL)),
  CHECK ((kind IN ('product_like', 'product_comment')) = (product_id IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS notifications_recipient_created_idx
  ON notifications (recipient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS notifications_recipient_target_idx
  ON notifications (recipient_id, post_id, product_id, created_at DESC);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON notifications FROM anon;
GRANT SELECT ON notifications TO authenticated;
GRANT UPDATE (read_at) ON notifications TO authenticated;
GRANT SELECT, UPDATE (email_sent_at) ON notifications TO service_role;

DROP POLICY IF EXISTS "select_own_notifications" ON notifications;
CREATE POLICY "select_own_notifications" ON notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = recipient_id);

DROP POLICY IF EXISTS "update_own_notifications" ON notifications;
CREATE POLICY "update_own_notifications" ON notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = recipient_id)
  WITH CHECK (auth.uid() = recipient_id);

CREATE OR REPLACE FUNCTION notify_post_like()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  owner_id uuid;
BEGIN
  SELECT author_id INTO owner_id FROM feed_posts WHERE id = NEW.post_id;
  IF owner_id IS NOT NULL AND owner_id <> NEW.user_id THEN
    INSERT INTO notifications (recipient_id, actor_id, kind, post_id)
    VALUES (owner_id, NEW.user_id, 'post_like', NEW.post_id);
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION notify_product_like()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  owner_id uuid;
BEGIN
  SELECT seller_id INTO owner_id FROM marketplace_products WHERE id = NEW.product_id;
  IF owner_id IS NOT NULL AND owner_id <> NEW.user_id THEN
    INSERT INTO notifications (recipient_id, actor_id, kind, product_id)
    VALUES (owner_id, NEW.user_id, 'product_like', NEW.product_id);
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION notify_feed_comment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  owner_id uuid;
BEGIN
  IF NEW.post_id IS NOT NULL THEN
    SELECT author_id INTO owner_id FROM feed_posts WHERE id = NEW.post_id;
    IF owner_id IS NOT NULL AND owner_id <> NEW.author_id THEN
      INSERT INTO notifications (recipient_id, actor_id, kind, post_id)
      VALUES (owner_id, NEW.author_id, 'post_comment', NEW.post_id);
    END IF;
  ELSIF NEW.product_id IS NOT NULL THEN
    SELECT seller_id INTO owner_id FROM marketplace_products WHERE id = NEW.product_id;
    IF owner_id IS NOT NULL AND owner_id <> NEW.author_id THEN
      INSERT INTO notifications (recipient_id, actor_id, kind, product_id)
      VALUES (owner_id, NEW.author_id, 'product_comment', NEW.product_id);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION notify_post_like() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION notify_product_like() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION notify_feed_comment() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS notify_on_post_like ON feed_post_likes;
CREATE TRIGGER notify_on_post_like
  AFTER INSERT ON feed_post_likes
  FOR EACH ROW EXECUTE FUNCTION notify_post_like();

DROP TRIGGER IF EXISTS notify_on_product_like ON marketplace_product_likes;
CREATE TRIGGER notify_on_product_like
  AFTER INSERT ON marketplace_product_likes
  FOR EACH ROW EXECUTE FUNCTION notify_product_like();

DROP TRIGGER IF EXISTS notify_on_feed_comment ON feed_comments;
CREATE TRIGGER notify_on_feed_comment
  AFTER INSERT ON feed_comments
  FOR EACH ROW EXECUTE FUNCTION notify_feed_comment();
