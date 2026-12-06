-- Every authenticated account may manage its own profile content.
-- Paid or verified membership remains relevant to separate entitlements only.

DROP POLICY IF EXISTS "update_own_profile" ON public.profiles;
CREATE POLICY "update_own_profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_portfolio_works" ON public.portfolio_works;
CREATE POLICY "insert_own_portfolio_works"
ON public.portfolio_works FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_portfolio_works" ON public.portfolio_works;
CREATE POLICY "update_own_portfolio_works"
ON public.portfolio_works FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_portfolio_photos" ON public.portfolio_photos;
CREATE POLICY "insert_own_portfolio_photos"
ON public.portfolio_photos FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.portfolio_works work
    WHERE work.id = work_id
      AND work.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "insert_own_portfolio_photos" ON storage.objects;
CREATE POLICY "insert_own_portfolio_photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'portfolio-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "member_insert_feed_posts" ON public.feed_posts;
CREATE POLICY "member_insert_feed_posts"
ON public.feed_posts FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "member_insert_feed_photos" ON storage.objects;
CREATE POLICY "member_insert_feed_photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'feed-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
