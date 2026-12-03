/*
# Add avatar_url to profiles

## Purpose
Every public profile can show a profile picture (poza de profil) next to the name.

## Modified Table: profiles
- `avatar_url` (text, nullable) — public https URL of the profile picture. Empty for profiles without a picture.

## Security
- No new grants or policies needed; the column is covered by the existing profiles policies.

## Notes
1. The column is nullable, so existing profiles are not affected.
2. A check constraint requires an https:// URL, so the picture can't be an insecure or script-like link.
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS avatar_url text;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_avatar_url_check') THEN
    ALTER TABLE profiles ADD CONSTRAINT profiles_avatar_url_check
      CHECK (avatar_url IS NULL OR (char_length(avatar_url) <= 500 AND avatar_url ~* '^https://[^\s]+$'));
  END IF;
END $$;
