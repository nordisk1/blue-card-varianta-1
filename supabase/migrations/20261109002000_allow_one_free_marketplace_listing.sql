/*
Allow one lifetime free listing per active profile. Marketplace access unlocks
additional listings; the free listing claim is retained if its product is deleted.
*/

ALTER TABLE public.marketplace_products
  ADD COLUMN IF NOT EXISTS is_free_listing boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.marketplace_free_listing_claims (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  claimed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.marketplace_free_listing_claims ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.marketplace_free_listing_claims FROM anon, authenticated;
GRANT SELECT ON public.marketplace_free_listing_claims TO authenticated;

DROP POLICY IF EXISTS "select_own_free_marketplace_listing_claim" ON public.marketplace_free_listing_claims;
CREATE POLICY "select_own_free_marketplace_listing_claim"
ON public.marketplace_free_listing_claims FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

INSERT INTO public.marketplace_free_listing_claims (user_id)
SELECT DISTINCT seller_id
FROM public.marketplace_products
ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.assign_marketplace_listing_type()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  seller_category text;
  seller_status text;
  seller_marketplace_access boolean;
  free_claim_user_id uuid;
BEGIN
  SELECT account_category, account_status, marketplace_access
  INTO seller_category, seller_status, seller_marketplace_access
  FROM public.profiles
  WHERE user_id = NEW.seller_id;

  IF seller_status IS DISTINCT FROM 'active' THEN
    RAISE EXCEPTION 'An active account is required to publish a listing';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.seller_id <> OLD.seller_id THEN
      RAISE EXCEPTION 'A listing cannot be transferred to another seller';
    END IF;
    NEW.is_free_listing := OLD.is_free_listing;
  ELSIF seller_marketplace_access THEN
    NEW.is_free_listing := false;
  ELSE
    INSERT INTO public.marketplace_free_listing_claims (user_id)
    VALUES (NEW.seller_id)
    ON CONFLICT (user_id) DO NOTHING
    RETURNING user_id INTO free_claim_user_id;

    IF free_claim_user_id IS NULL THEN
      RAISE EXCEPTION 'The free Marketplace listing has already been used';
    END IF;
    NEW.is_free_listing := true;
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
BEFORE INSERT OR UPDATE OF seller_id, listing_type, is_free_listing
ON public.marketplace_products
FOR EACH ROW EXECUTE FUNCTION public.assign_marketplace_listing_type();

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
      AND (seller.marketplace_access OR marketplace_products.is_free_listing)
  )
);

DROP POLICY IF EXISTS "member_insert_products" ON public.marketplace_products;
CREATE POLICY "member_insert_products"
ON public.marketplace_products FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = seller_id
  AND is_free_listing = NOT EXISTS (
    SELECT 1
    FROM public.profiles AS seller
    WHERE seller.user_id = auth.uid()
      AND seller.marketplace_access
  )
  AND EXISTS (
    SELECT 1
    FROM public.profiles AS seller
    WHERE seller.user_id = auth.uid()
      AND seller.account_status = 'active'
      AND (seller.marketplace_access OR marketplace_products.is_free_listing)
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
      AND (seller.marketplace_access OR marketplace_products.is_free_listing)
  )
)
WITH CHECK (
  auth.uid() = seller_id
  AND EXISTS (
    SELECT 1
    FROM public.profiles AS seller
    WHERE seller.user_id = auth.uid()
      AND seller.account_status = 'active'
      AND (seller.marketplace_access OR marketplace_products.is_free_listing)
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
        seller.marketplace_access
        OR NOT EXISTS (
          SELECT 1
          FROM public.marketplace_free_listing_claims AS claim
          WHERE claim.user_id = auth.uid()
        )
      )
  )
);
