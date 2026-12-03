-- Schema extension already present in the current Supabase database.
-- Do not run manually if this migration is already recorded as applied.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_blue_card_member boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS blue_card_since timestamptz,
  ADD COLUMN IF NOT EXISTS can_vote boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS can_answer boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS can_propose_sanctions boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS can_delegate boolean NOT NULL DEFAULT false;
