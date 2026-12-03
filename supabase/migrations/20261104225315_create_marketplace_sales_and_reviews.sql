/*
# Marketplace sales and reviews

## Summary
A seller can mark a listing as sold to a buyer. Only that buyer can then leave a
star rating and review for the seller, and only once per sale. Reviews are shown
on the seller's company page.

## New tables
1. `marketplace_sales` - a confirmed sale.
   - `id`, `product_id` (the listing; cleared if the listing is deleted),
     `seller_id`, `buyer_id`, `price`, `created_at`.
   - Each listing can be sold at most once.
2. `marketplace_reviews` - a review left after a sale.
   - `id`, `sale_id` (one review per sale), `seller_id`, `reviewer_id`,
     `rating` (1 to 5 stars), `comment` (optional, up to 1000 characters), `created_at`.

## Security
- marketplace_sales: visible only to the seller and the buyer. A seller can record a
  sale only for a listing they own, and the buyer must be a different user.
  Sales cannot be edited or deleted from the app.
- marketplace_reviews: public read. A review can be written only by the buyer of the
  sale it refers to, and only for the seller of that sale. The author can edit or
  delete their own review.
- All tables have row level security enabled and grants only for the needed verbs.

## Notes
1. Additive change; no existing data is modified.
2. Safe to re-run: tables, indexes and policies are created only if missing.
*/

CREATE TABLE IF NOT EXISTS marketplace_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES marketplace_products(id) ON DELETE SET NULL,
  seller_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  price numeric(12,2) NOT NULL CHECK (price > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT marketplace_sales_parties_differ CHECK (seller_id <> buyer_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_marketplace_sales_product_unique
  ON marketplace_sales(product_id) WHERE product_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_marketplace_sales_buyer ON marketplace_sales(buyer_id);
CREATE INDEX IF NOT EXISTS idx_marketplace_sales_seller ON marketplace_sales(seller_id);

ALTER TABLE marketplace_sales ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON marketplace_sales TO authenticated;

DROP POLICY IF EXISTS "select_own_sales" ON marketplace_sales;
CREATE POLICY "select_own_sales"
ON marketplace_sales FOR SELECT
TO authenticated
USING (auth.uid() = seller_id OR auth.uid() = buyer_id);

DROP POLICY IF EXISTS "seller_insert_sales" ON marketplace_sales;
CREATE POLICY "seller_insert_sales"
ON marketplace_sales FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = seller_id
  AND EXISTS (
    SELECT 1 FROM marketplace_products p
    WHERE p.id = product_id AND p.seller_id = auth.uid()
  )
);

CREATE TABLE IF NOT EXISTS marketplace_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid NOT NULL UNIQUE REFERENCES marketplace_sales(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text CHECK (comment IS NULL OR char_length(comment) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_marketplace_reviews_seller ON marketplace_reviews(seller_id);

ALTER TABLE marketplace_reviews ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON marketplace_reviews TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON marketplace_reviews TO authenticated;

DROP POLICY IF EXISTS "public_select_reviews" ON marketplace_reviews;
CREATE POLICY "public_select_reviews"
ON marketplace_reviews FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "buyer_insert_reviews" ON marketplace_reviews;
CREATE POLICY "buyer_insert_reviews"
ON marketplace_reviews FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = reviewer_id
  AND EXISTS (
    SELECT 1 FROM marketplace_sales s
    WHERE s.id = sale_id
      AND s.buyer_id = auth.uid()
      AND s.seller_id = marketplace_reviews.seller_id
  )
);

DROP POLICY IF EXISTS "author_update_reviews" ON marketplace_reviews;
CREATE POLICY "author_update_reviews"
ON marketplace_reviews FOR UPDATE
TO authenticated
USING (auth.uid() = reviewer_id)
WITH CHECK (
  auth.uid() = reviewer_id
  AND EXISTS (
    SELECT 1 FROM marketplace_sales s
    WHERE s.id = sale_id
      AND s.buyer_id = auth.uid()
      AND s.seller_id = marketplace_reviews.seller_id
  )
);

DROP POLICY IF EXISTS "author_delete_reviews" ON marketplace_reviews;
CREATE POLICY "author_delete_reviews"
ON marketplace_reviews FOR DELETE
TO authenticated
USING (auth.uid() = reviewer_id);
