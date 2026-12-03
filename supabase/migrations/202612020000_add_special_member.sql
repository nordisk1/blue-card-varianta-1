-- Schema extension already present in the current Supabase database.
-- Do not run manually if this migration is already recorded as applied.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_special_member boolean NOT NULL DEFAULT false;
