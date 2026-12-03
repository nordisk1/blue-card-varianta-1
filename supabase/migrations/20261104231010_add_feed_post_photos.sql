/*
# Photos for feed posts

## Summary
Members can attach up to 5 photos to a feed post. Photos are stored in a new
storage area for feed photos, which works the same way as marketplace listing photos:
anyone can view them, and only members can upload into their own folder.

## Changes
1. `feed_posts.photos` (new column): list of photo file paths for the post.
   - Defaults to an empty list, so existing posts are unchanged.
   - A post can have at most 5 photos.
2. New storage area `feed-photos` (public read).
   - Members can upload only into a folder named after their own user ID.
   - Authors can delete only their own photos.

## Security
1. Only active members (Blue Card holders or administrators) can upload photos.
2. Photos can be deleted only by their owner.
3. No existing grants or row level security rules are changed.

## Notes
1. Additive change; no data is removed.
2. Safe to re-run: the column, bucket and policies are created only if missing.
*/

ALTER TABLE feed_posts ADD COLUMN IF NOT EXISTS photos text[] NOT NULL DEFAULT '{}';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'feed_posts_photos_max_check'
      AND conrelid = 'feed_posts'::regclass
  ) THEN
    ALTER TABLE feed_posts
      ADD CONSTRAINT feed_posts_photos_max_check CHECK (cardinality(photos) <= 5);
  END IF;
END $$;

INSERT INTO storage.buckets (id, name, public)
VALUES ('feed-photos', 'feed-photos', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "public_read_feed_photos" ON storage.objects;
CREATE POLICY "public_read_feed_photos"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'feed-photos');

DROP POLICY IF EXISTS "member_insert_feed_photos" ON storage.objects;
CREATE POLICY "member_insert_feed_photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'feed-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND (
    EXISTS (SELECT 1 FROM blue_card_members WHERE blue_card_members.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
  )
);

DROP POLICY IF EXISTS "delete_own_feed_photos" ON storage.objects;
CREATE POLICY "delete_own_feed_photos"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'feed-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
