/*
# Create profile-avatars storage bucket

## Purpose
Lets each account upload its own profile picture from the public profile page.

## New Storage
- Bucket `profile-avatars` (public read, so pictures show on public profiles).
- Each user writes only inside a folder named after their user id: `<user_id>/avatar`.

## Security
- Anyone (anon and signed-in users) can read pictures in this bucket.
- Only the signed-in owner can insert, update or delete objects in their own folder.
- Existing grants on profiles already allow owners to update their avatar_url column.

## Notes
1. The uploader always uses the same path per user and replaces it, so old pictures are not left behind.
2. Size and type limits are enforced by the app before upload; the bucket also caps file size.
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('profile-avatars', 'profile-avatars', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "public_read_profile_avatars" ON storage.objects;
CREATE POLICY "public_read_profile_avatars"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'profile-avatars');

DROP POLICY IF EXISTS "insert_own_profile_avatars" ON storage.objects;
CREATE POLICY "insert_own_profile_avatars"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'profile-avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "update_own_profile_avatars" ON storage.objects;
CREATE POLICY "update_own_profile_avatars"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'profile-avatars' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'profile-avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "delete_own_profile_avatars" ON storage.objects;
CREATE POLICY "delete_own_profile_avatars"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'profile-avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
