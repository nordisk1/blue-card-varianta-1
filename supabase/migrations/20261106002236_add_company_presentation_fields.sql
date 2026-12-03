/*
# Add company presentation fields to profiles

## Purpose
Company (persoană juridică) profiles become a small presentation page. This
adds the extra details a company wants to show publicly: website, contact
email, year founded and a list of services offered.

## Modified Table: profiles
- `website` (text, nullable) — public website, must start with http:// or https://. Company accounts only.
- `email` (text, nullable) — public contact email. Company accounts only.
- `founded_year` (integer, nullable) — year the company was founded, between 1800 and the current year + 1. Company accounts only.
- `services` (text[], nullable) — short list of services/products offered, up to 15 entries. Company accounts only.

## Security
- No new tables. Existing grants and RLS policies on profiles already cover the new columns:
  anon/authenticated can read them publicly; only the owner can write their own row.

## Notes
1. All new columns are nullable, so existing profiles are not affected.
2. Column checks reject malformed values at the database level, not only in the app.
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS website text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS founded_year integer;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS services text[];

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_website_check') THEN
    ALTER TABLE profiles ADD CONSTRAINT profiles_website_check
      CHECK (website IS NULL OR (char_length(website) <= 200 AND website ~* '^https?://[^\s]+$'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_email_check') THEN
    ALTER TABLE profiles ADD CONSTRAINT profiles_email_check
      CHECK (email IS NULL OR (char_length(email) <= 254 AND email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_founded_year_check') THEN
    ALTER TABLE profiles ADD CONSTRAINT profiles_founded_year_check
      CHECK (founded_year IS NULL OR (founded_year >= 1800 AND founded_year <= EXTRACT(YEAR FROM now())::integer + 1));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_services_check') THEN
    ALTER TABLE profiles ADD CONSTRAINT profiles_services_check
      CHECK (services IS NULL OR cardinality(services) <= 15);
  END IF;
END $$;
