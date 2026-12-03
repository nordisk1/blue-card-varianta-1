/*
Allow all active accounts to publish free feed posts and enable paid Marketplace
access for any account category. Marketplace sales retain their existing rules.
*/

ALTER TABLE public.feed_posts
  DROP CONSTRAINT IF EXISTS feed_posts_category_check;

ALTER TABLE public.feed_posts
  ADD CONSTRAINT feed_posts_category_check
  CHECK (category IN ('community', 'company', 'job', 'course', 'completed_work'));

ALTER TABLE public.feed_posts
  DROP CONSTRAINT IF EXISTS feed_posts_photos_max_check;

ALTER TABLE public.feed_posts
  ADD CONSTRAINT feed_posts_photos_max_check
  CHECK (cardinality(photos) <= 6);

DROP POLICY IF EXISTS "member_insert_feed_posts" ON public.feed_posts;
CREATE POLICY "member_insert_feed_posts"
ON public.feed_posts FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = author_id
  AND EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.account_status = 'active'
  )
);

UPDATE storage.buckets
SET file_size_limit = 26214400,
    allowed_mime_types = ARRAY[
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'video/mp4',
      'video/webm'
    ]
WHERE id = 'feed-photos';

DROP POLICY IF EXISTS "member_insert_feed_photos" ON storage.objects;
CREATE POLICY "member_insert_feed_photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'feed-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.account_status = 'active'
  )
);

DROP POLICY IF EXISTS "public_select_products" ON public.marketplace_products;
CREATE POLICY "public_select_products"
ON public.marketplace_products FOR SELECT
TO anon, authenticated
USING (
  cardinality(marketplace_products.photos) = 3
  AND EXISTS (
    SELECT 1
    FROM public.profiles AS seller
    WHERE seller.user_id = marketplace_products.seller_id
      AND seller.account_status = 'active'
      AND seller.marketplace_access
  )
);

DROP POLICY IF EXISTS "member_insert_products" ON public.marketplace_products;
CREATE POLICY "member_insert_products"
ON public.marketplace_products FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = seller_id
  AND EXISTS (
    SELECT 1
    FROM public.profiles AS seller
    WHERE seller.user_id = auth.uid()
      AND seller.account_status = 'active'
      AND seller.marketplace_access
  )
);

DROP POLICY IF EXISTS "update_own_products" ON public.marketplace_products;
CREATE POLICY "update_own_products"
ON public.marketplace_products FOR UPDATE
TO authenticated
USING (
  auth.uid() = seller_id
  AND EXISTS (
    SELECT 1
    FROM public.profiles AS seller
    WHERE seller.user_id = auth.uid()
      AND seller.account_status = 'active'
      AND seller.marketplace_access
  )
)
WITH CHECK (
  auth.uid() = seller_id
  AND EXISTS (
    SELECT 1
    FROM public.profiles AS seller
    WHERE seller.user_id = auth.uid()
      AND seller.account_status = 'active'
      AND seller.marketplace_access
  )
);

DROP POLICY IF EXISTS "member_insert_marketplace_photos" ON storage.objects;
CREATE POLICY "member_insert_marketplace_photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'marketplace-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND EXISTS (
    SELECT 1
    FROM public.profiles AS seller
    WHERE seller.user_id = auth.uid()
      AND seller.account_status = 'active'
      AND seller.marketplace_access
  )
);
