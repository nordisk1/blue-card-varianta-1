/*
# Marketplace and Blue Card memberships

## Purpose
- blue_card_members: users who hold a Blue Card. Granted and revoked by admins.
- marketplace_products: listings with title, description, price, address and exactly 4 photos.
  Anyone can browse; only Blue Card members and admins can publish.

## Security
- blue_card_members: members see their own row; admins see and manage all rows.
- marketplace_products: public read; insert requires being a member or admin and owning the row;
  update/delete restricted to the seller.
- Storage bucket marketplace-photos: public read; uploads allowed only into the uploader's own folder
  and only for members or admins.
*/

CREATE TABLE IF NOT EXISTS blue_card_members (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  granted_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE blue_card_members ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON blue_card_members TO authenticated;

DROP POLICY IF EXISTS "select_own_or_admin_membership" ON blue_card_members;
CREATE POLICY "select_own_or_admin_membership"
ON blue_card_members FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
);

DROP POLICY IF EXISTS "admin_insert_membership" ON blue_card_members;
CREATE POLICY "admin_insert_membership"
ON blue_card_members FOR INSERT
TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid()));

DROP POLICY IF EXISTS "admin_delete_membership" ON blue_card_members;
CREATE POLICY "admin_delete_membership"
ON blue_card_members FOR DELETE
TO authenticated
USING (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid()));

CREATE TABLE IF NOT EXISTS marketplace_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) >= 3 AND char_length(title) <= 150),
  description text NOT NULL CHECK (char_length(description) >= 10 AND char_length(description) <= 3000),
  price numeric(12,2) NOT NULL CHECK (price > 0 AND price <= 100000000),
  address text NOT NULL CHECK (char_length(address) >= 5 AND char_length(address) <= 300),
  photos text[] NOT NULL CHECK (array_length(photos, 1) = 4),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE marketplace_products ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON marketplace_products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON marketplace_products TO authenticated;

DROP POLICY IF EXISTS "public_select_products" ON marketplace_products;
CREATE POLICY "public_select_products"
ON marketplace_products FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "member_insert_products" ON marketplace_products;
CREATE POLICY "member_insert_products"
ON marketplace_products FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = seller_id
  AND (
    EXISTS (SELECT 1 FROM blue_card_members WHERE blue_card_members.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
  )
);

DROP POLICY IF EXISTS "update_own_products" ON marketplace_products;
CREATE POLICY "update_own_products"
ON marketplace_products FOR UPDATE
TO authenticated
USING (auth.uid() = seller_id)
WITH CHECK (auth.uid() = seller_id);

DROP POLICY IF EXISTS "delete_own_products" ON marketplace_products;
CREATE POLICY "delete_own_products"
ON marketplace_products FOR DELETE
TO authenticated
USING (auth.uid() = seller_id);

CREATE INDEX IF NOT EXISTS idx_marketplace_products_seller ON marketplace_products(seller_id);
CREATE INDEX IF NOT EXISTS idx_marketplace_products_created ON marketplace_products(created_at DESC);

INSERT INTO storage.buckets (id, name, public)
VALUES ('marketplace-photos', 'marketplace-photos', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "public_read_marketplace_photos" ON storage.objects;
CREATE POLICY "public_read_marketplace_photos"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'marketplace-photos');

DROP POLICY IF EXISTS "member_insert_marketplace_photos" ON storage.objects;
CREATE POLICY "member_insert_marketplace_photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'marketplace-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND (
    EXISTS (SELECT 1 FROM blue_card_members WHERE blue_card_members.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
  )
);

DROP POLICY IF EXISTS "delete_own_marketplace_photos" ON storage.objects;
CREATE POLICY "delete_own_marketplace_photos"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'marketplace-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
