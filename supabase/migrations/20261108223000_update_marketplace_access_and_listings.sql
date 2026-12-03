/*
Require active Blue Card access for individual sellers, add paid showcase
listings for companies, and limit every listing to three photos.
*/

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS marketplace_access boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.protect_profile_account_status()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.account_status := CASE
        WHEN NEW.account_category = 'company' THEN 'pending_payment'
        ELSE 'active'
      END;
      NEW.marketplace_access := false;
    ELSE
      NEW.account_category := OLD.account_category;
      NEW.account_status := OLD.account_status;
      NEW.marketplace_access := OLD.marketplace_access;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_account_status ON public.profiles;
CREATE TRIGGER protect_profile_account_status
BEFORE INSERT OR UPDATE OF account_status, account_category, marketplace_access
ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_account_status();

ALTER TABLE public.company_subscriptions
  ADD COLUMN IF NOT EXISTS plan text NOT NULL DEFAULT 'company';

ALTER TABLE public.marketplace_products
  ADD COLUMN IF NOT EXISTS listing_type text NOT NULL DEFAULT 'individual_sale';

UPDATE public.marketplace_products AS product
SET listing_type = CASE
  WHEN profile.account_category = 'company' THEN 'company_showcase'
  ELSE 'individual_sale'
END
FROM public.profiles AS profile
WHERE profile.user_id = product.seller_id;

ALTER TABLE public.marketplace_products
  DROP CONSTRAINT IF EXISTS marketplace_products_photos_count_check;
ALTER TABLE public.marketplace_products
  DROP CONSTRAINT IF EXISTS marketplace_products_photos_check;
ALTER TABLE public.marketplace_products
  DROP CONSTRAINT IF EXISTS marketplace_products_listing_type_check;

ALTER TABLE public.marketplace_products
  ADD CONSTRAINT marketplace_products_listing_type_check
  CHECK (listing_type IN ('individual_sale', 'company_showcase'));

UPDATE public.marketplace_products
SET photos = photos[1:3]
WHERE cardinality(photos) > 3;

ALTER TABLE public.marketplace_products
  ADD CONSTRAINT marketplace_products_photos_count_check
  CHECK (cardinality(photos) = 3) NOT VALID;

CREATE OR REPLACE FUNCTION public.assign_marketplace_listing_type()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  seller_category text;
BEGIN
  SELECT account_category
  INTO seller_category
  FROM public.profiles
  WHERE user_id = NEW.seller_id
    AND account_status = 'active';

  IF seller_category IS NULL THEN
    RAISE EXCEPTION 'An active account is required to publish a listing';
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.seller_id <> OLD.seller_id THEN
    RAISE EXCEPTION 'A listing cannot be transferred to another seller';
  END IF;

  NEW.listing_type := CASE
    WHEN seller_category = 'company' THEN 'company_showcase'
    ELSE 'individual_sale'
  END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS assign_marketplace_listing_type ON public.marketplace_products;
CREATE TRIGGER assign_marketplace_listing_type
BEFORE INSERT OR UPDATE OF seller_id, listing_type ON public.marketplace_products
FOR EACH ROW EXECUTE FUNCTION public.assign_marketplace_listing_type();

DROP POLICY IF EXISTS "public_select_products" ON public.marketplace_products;
CREATE POLICY "public_select_products"
ON public.marketplace_products FOR SELECT
TO anon, authenticated
USING (
  cardinality(marketplace_products.photos) = 3
  AND
  EXISTS (
    SELECT 1
    FROM public.profiles AS seller
    WHERE seller.user_id = marketplace_products.seller_id
      AND seller.account_status = 'active'
      AND (
        (
          seller.account_category = 'individual'
          AND EXISTS (
            SELECT 1 FROM public.blue_card_members AS member
            WHERE member.user_id = seller.user_id
          )
        )
        OR (
          seller.account_category = 'company'
          AND seller.marketplace_access
        )
      )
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
      AND (
        (seller.account_category = 'individual' AND EXISTS (
          SELECT 1 FROM public.blue_card_members AS member
          WHERE member.user_id = auth.uid()
        ))
        OR (seller.account_category = 'company' AND seller.marketplace_access)
      )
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
      AND (
        (seller.account_category = 'individual' AND EXISTS (
          SELECT 1 FROM public.blue_card_members AS member
          WHERE member.user_id = auth.uid()
        ))
        OR (seller.account_category = 'company' AND seller.marketplace_access)
      )
  )
)
WITH CHECK (
  auth.uid() = seller_id
  AND EXISTS (
    SELECT 1
    FROM public.profiles AS seller
    WHERE seller.user_id = auth.uid()
      AND seller.account_status = 'active'
      AND (
        (seller.account_category = 'individual' AND EXISTS (
          SELECT 1 FROM public.blue_card_members AS member
          WHERE member.user_id = auth.uid()
        ))
        OR (seller.account_category = 'company' AND seller.marketplace_access)
      )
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
      AND (
        (seller.account_category = 'individual' AND EXISTS (
          SELECT 1 FROM public.blue_card_members AS member
          WHERE member.user_id = auth.uid()
        ))
        OR (seller.account_category = 'company' AND seller.marketplace_access)
      )
  )
);

DROP POLICY IF EXISTS "seller_insert_sales" ON public.marketplace_sales;
CREATE POLICY "seller_insert_sales"
ON public.marketplace_sales FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = seller_id
  AND EXISTS (
    SELECT 1
    FROM public.marketplace_products AS product
    JOIN public.profiles AS seller ON seller.user_id = product.seller_id
    JOIN public.profiles AS buyer ON buyer.user_id = marketplace_sales.buyer_id
    WHERE product.id = marketplace_sales.product_id
      AND product.seller_id = auth.uid()
      AND product.listing_type = 'individual_sale'
      AND seller.account_category = 'individual'
      AND buyer.account_category = 'individual'
      AND buyer.account_status = 'active'
      AND EXISTS (
        SELECT 1 FROM public.blue_card_members AS member
        WHERE member.user_id = seller.user_id
      )
  )
);

UPDATE storage.buckets
SET file_size_limit = 8388608,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
WHERE id = 'marketplace-photos';
