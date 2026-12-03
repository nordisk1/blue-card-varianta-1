/*
# Create profiles, portfolio works, and portfolio photos tables

## Purpose
Enables user accounts with mandatory profiles and portfolio management.
Users can be physical persons or legal entities (with sub-categories).
Profiles are publicly visible and SEO-indexable.
Portfolios contain 3-6 works, each with 3-6 photos.

## New Tables

### profiles
- `user_id` (uuid, PK, references auth.users, ON DELETE CASCADE)
- `account_category` (text: 'individual' | 'company')
- `company_type` (text, nullable: 'course_provider' | 'materials_supplier' | 'construction_company' — only for company accounts)
- `full_name` (text, 2-120 chars — person name or company name)
- `phone` (text, 6-30 chars)
- `county` (text — localitate/județ)
- `city` (text, nullable — specific city)
- `age` (integer, nullable — only for individual accounts, must be >= 18)
- `profession` (text, nullable — meserie, only for individual accounts)
- `cui` (text, nullable — tax ID, only for company accounts)
- `address` (text, nullable — full address, only for company accounts)
- `administrator` (text, nullable — admin name, only for company accounts)
- `bio` (text, nullable — short description)
- `profile_completed` (boolean, default false — true when mandatory fields are filled)
- `slug` (text, unique — URL-safe slug for public profile page, e.g. /profil/ion-popescu)
- `created_at` (timestamptz, default now())
- `updated_at` (timestamptz, default now())

### portfolio_works
- `id` (uuid, PK)
- `user_id` (uuid, references auth.users, ON DELETE CASCADE)
- `title` (text, 2-200 chars — titlul lucrării)
- `work_type` (text — tipul lucrării, e.g. 'Construcție rezidențială', 'Finisaje', etc.)
- `address` (text, nullable — adresa lucrării)
- `description` (text, nullable — descriere lucrare)
- `position` (integer — for ordering, default 0)
- `created_at` (timestamptz, default now())

### portfolio_photos
- `id` (uuid, PK)
- `work_id` (uuid, references portfolio_works, ON DELETE CASCADE)
- `user_id` (uuid, references auth.users, ON DELETE CASCADE)
- `storage_path` (text — path in Supabase storage bucket)
- `position` (integer — for ordering, default 0)
- `created_at` (timestamptz, default now())

## Security
- RLS enabled on all tables.
- profiles: public SELECT (for SEO indexing), owner-only INSERT/UPDATE/DELETE.
  - anon can SELECT (public profiles visible without login for Google indexing)
  - authenticated can SELECT all profiles
  - Only owner can INSERT/UPDATE/DELETE their own profile
- portfolio_works: public SELECT, owner-only writes.
- portfolio_photos: public SELECT, owner-only writes.
- service_role granted for edge functions.
- Storage bucket 'portfolio-photos' created with public read, owner-only write.

## Notes
1. The `slug` column is unique and used for public profile URLs (/profil/<slug>).
2. `profile_completed` is false until the user fills all mandatory fields.
3. For individual accounts: full_name, phone, county, age, profession are mandatory.
4. For company accounts: full_name (company name), phone, county, cui, address, administrator are mandatory.
5. Portfolio validation (3-6 works, 3-6 photos each) is enforced in the application layer.
*/

-- ============================================
-- PROFILES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  account_category text NOT NULL CHECK (account_category IN ('individual', 'company')),
  company_type text CHECK (company_type IS NULL OR company_type IN ('course_provider', 'materials_supplier', 'construction_company')),
  full_name text NOT NULL CHECK (char_length(full_name) >= 2 AND char_length(full_name) <= 120),
  phone text NOT NULL CHECK (char_length(phone) >= 6 AND char_length(phone) <= 30),
  county text NOT NULL CHECK (char_length(county) >= 2 AND char_length(county) <= 60),
  city text CHECK (city IS NULL OR char_length(city) <= 80),
  age integer CHECK (age IS NULL OR age >= 18),
  profession text CHECK (profession IS NULL OR char_length(profession) <= 120),
  cui text CHECK (cui IS NULL OR char_length(cui) <= 30),
  address text CHECK (address IS NULL OR char_length(address) <= 300),
  administrator text CHECK (administrator IS NULL OR char_length(administrator) <= 120),
  bio text CHECK (bio IS NULL OR char_length(bio) <= 2000),
  profile_completed boolean NOT NULL DEFAULT false,
  slug text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Public can read profiles (for SEO/Google indexing)
GRANT SELECT ON profiles TO anon, authenticated;
-- Only authenticated users can write their own profile
GRANT INSERT, UPDATE, DELETE ON profiles TO authenticated;
-- Service role for edge functions
GRANT SELECT, INSERT, UPDATE, DELETE ON profiles TO service_role;

DROP POLICY IF EXISTS "public_select_profiles" ON profiles;
CREATE POLICY "public_select_profiles"
ON profiles FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile"
ON profiles FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile"
ON profiles FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_profile" ON profiles;
CREATE POLICY "delete_own_profile"
ON profiles FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- ============================================
-- PORTFOLIO WORKS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS portfolio_works (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) >= 2 AND char_length(title) <= 200),
  work_type text NOT NULL CHECK (char_length(work_type) >= 2 AND char_length(work_type) <= 120),
  address text CHECK (address IS NULL OR char_length(address) <= 300),
  description text CHECK (description IS NULL OR char_length(description) <= 2000),
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE portfolio_works ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON portfolio_works TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON portfolio_works TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON portfolio_works TO service_role;

DROP POLICY IF EXISTS "public_select_portfolio_works" ON portfolio_works;
CREATE POLICY "public_select_portfolio_works"
ON portfolio_works FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_own_portfolio_works" ON portfolio_works;
CREATE POLICY "insert_own_portfolio_works"
ON portfolio_works FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_portfolio_works" ON portfolio_works;
CREATE POLICY "update_own_portfolio_works"
ON portfolio_works FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_portfolio_works" ON portfolio_works;
CREATE POLICY "delete_own_portfolio_works"
ON portfolio_works FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- ============================================
-- PORTFOLIO PHOTOS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS portfolio_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  work_id uuid NOT NULL REFERENCES portfolio_works(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE portfolio_photos ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON portfolio_photos TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON portfolio_photos TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON portfolio_photos TO service_role;

DROP POLICY IF EXISTS "public_select_portfolio_photos" ON portfolio_photos;
CREATE POLICY "public_select_portfolio_photos"
ON portfolio_photos FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_own_portfolio_photos" ON portfolio_photos;
CREATE POLICY "insert_own_portfolio_photos"
ON portfolio_photos FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_portfolio_photos" ON portfolio_photos;
CREATE POLICY "update_own_portfolio_photos"
ON portfolio_photos FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_portfolio_photos" ON portfolio_photos;
CREATE POLICY "delete_own_portfolio_photos"
ON portfolio_photos FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_portfolio_works_user_id ON portfolio_works(user_id);
CREATE INDEX IF NOT EXISTS idx_portfolio_photos_work_id ON portfolio_photos(work_id);
CREATE INDEX IF NOT EXISTS idx_portfolio_photos_user_id ON portfolio_photos(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_slug ON profiles(slug);
CREATE INDEX IF NOT EXISTS idx_profiles_county ON profiles(county);

-- ============================================
-- UPDATED_AT TRIGGER FOR PROFILES
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- AUTO-CREATE SLUG FROM FULL_NAME ON INSERT
-- ============================================
CREATE OR REPLACE FUNCTION generate_profile_slug()
RETURNS trigger AS $$
BEGIN
  IF NEW.slug IS NULL THEN
    -- Generate a base slug from the full name
    NEW.slug := lower(
      regexp_replace(
        trim(NEW.full_name),
        '[^a-zA-Z0-9ăâîșțĂÂÎȘȚ]+', '-', 'g'
      )
    );
    -- Ensure uniqueness by appending a short hash of the user_id
    NEW.slug := NEW.slug || '-' || substr(NEW.user_id::text, 1, 8);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS profiles_generate_slug ON profiles;
CREATE TRIGGER profiles_generate_slug BEFORE INSERT ON profiles
FOR EACH ROW EXECUTE FUNCTION generate_profile_slug();

-- ============================================
-- STORAGE BUCKET FOR PORTFOLIO PHOTOS
-- ============================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('portfolio-photos', 'portfolio-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: public read, owner-only write
DROP POLICY IF EXISTS "public_read_portfolio_photos" ON storage.objects;
CREATE POLICY "public_read_portfolio_photos"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'portfolio-photos');

DROP POLICY IF EXISTS "insert_own_portfolio_photos" ON storage.objects;
CREATE POLICY "insert_own_portfolio_photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'portfolio-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "update_own_portfolio_photos" ON storage.objects;
CREATE POLICY "update_own_portfolio_photos"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'portfolio-photos' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'portfolio-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "delete_own_portfolio_photos" ON storage.objects;
CREATE POLICY "delete_own_portfolio_photos"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'portfolio-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
