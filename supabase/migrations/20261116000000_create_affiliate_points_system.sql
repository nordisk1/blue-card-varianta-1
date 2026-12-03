/*
# Affiliate points system

## Purpose
Foundation for a points-based affiliate program built on the existing
profiles / marketplace / admin-roles / Blue Card Stripe flow:

- `profiles.referral_code`: unique, shareable code used in referral links
  (`?ref=COD`). Public (profiles are already public for SEO) so it can be
  distributed; auto-generated on profile creation and backfilled for existing
  profiles.
- `affiliate_accounts`: one row per user holding the private points balance
  (`affiliate_points`) and the referral attribution (`referred_by_referral_code`
  / `referred_by_user_id`). Owner + full-admin read only.
- `affiliate_transactions`: append-only ledger of every points movement
  (referral awards, reward claims, admin adjustments). Owner + admin read;
  no direct writes for authenticated clients — balance changes happen only via
  the SECURITY DEFINER RPCs.
- `points_marketplace_items`: reward products spendable with points. Public
  browse; only full admins can insert/update/delete.

## RPCs
- `award_referral_points(buyer_user_id, plan, stripe_subscription_id)`:
  called by the Stripe webhook when a subscription becomes active. Looks up
  the buyer's referrer and credits points. Idempotent per subscription via a
  unique partial index on `affiliate_transactions`.
- `claim_points_marketplace_item(item_id)`: called by an authenticated user to
  spend points on a reward. Atomic, stock-aware, one claim per item per user.
- `record_referral_attribution(user_id, referral_code)`: called by the checkout
  edge functions to persist the `?ref=COD` attribution (first-touch wins).

## Security
- referral_code is public (meant to be shared).
- affiliate_accounts / affiliate_transactions: owner + full-admin SELECT only.
  service_role bypasses RLS for edge functions.
- points_marketplace_items: public SELECT (active items), admin-only writes
  gated by `public.is_full_admin()` (defined in 20261108210000).
*/

-- =====================================================================
-- 1. profiles.referral_code
-- =====================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS referral_code text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_referral_code
  ON public.profiles(referral_code);

CREATE INDEX IF NOT EXISTS idx_profiles_referral_code_lookup
  ON public.profiles(referral_code);

-- Generates an 8-char uppercase hex code; retries on the (very unlikely)
-- collision against existing rows. SECURITY DEFINER so it can read profiles
-- regardless of who fires the INSERT trigger.
CREATE OR REPLACE FUNCTION public.ensure_profile_referral_code()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_code text;
  v_attempts integer := 0;
BEGIN
  IF NEW.referral_code IS NOT NULL THEN
    NEW.referral_code := upper(btrim(NEW.referral_code));
    IF EXISTS (SELECT 1 FROM public.profiles WHERE referral_code = NEW.referral_code) THEN
      RAISE EXCEPTION 'Referral code % is already in use', NEW.referral_code;
    END IF;
    RETURN NEW;
  END IF;

  LOOP
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    v_attempts := v_attempts + 1;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE referral_code = v_code)
          OR v_attempts > 12;
  END LOOP;

  NEW.referral_code := v_code;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_ensure_referral_code ON public.profiles;
CREATE TRIGGER profiles_ensure_referral_code
BEFORE INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.ensure_profile_referral_code();

-- Backfill referral codes for profiles created before this migration.
DO $$
DECLARE
  rec RECORD;
  v_code text;
  v_attempts integer;
BEGIN
  FOR rec IN SELECT user_id FROM public.profiles WHERE referral_code IS NULL
  LOOP
    v_attempts := 0;
    LOOP
      v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
      v_attempts := v_attempts + 1;
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE referral_code = v_code)
            OR v_attempts > 12;
    END LOOP;
    UPDATE public.profiles SET referral_code = v_code WHERE user_id = rec.user_id;
  END LOOP;
END $$;

-- Make referral_code NOT NULL once every profile has a code.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE referral_code IS NULL) THEN
    ALTER TABLE public.profiles ALTER COLUMN referral_code SET NOT NULL;
  END IF;
END $$;

-- =====================================================================
-- 2. affiliate_accounts
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.affiliate_accounts (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  affiliate_points integer NOT NULL DEFAULT 0 CHECK (affiliate_points >= 0),
  referred_by_referral_code text,
  referred_by_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.affiliate_accounts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.affiliate_accounts FROM anon, authenticated;
GRANT SELECT ON public.affiliate_accounts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.affiliate_accounts TO service_role;

DROP POLICY IF EXISTS "select_own_or_admin_affiliate_account" ON public.affiliate_accounts;
CREATE POLICY "select_own_or_admin_affiliate_account"
ON public.affiliate_accounts FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR public.is_full_admin());

-- No INSERT/UPDATE/DELETE policies for authenticated: the balance changes only
-- through SECURITY DEFINER RPCs (which run as the table owner) or service_role.

CREATE INDEX IF NOT EXISTS idx_affiliate_accounts_referred_by
  ON public.affiliate_accounts(referred_by_user_id);

-- Backfill an account row for every existing profile (0 points, no referrer).
INSERT INTO public.affiliate_accounts (user_id, affiliate_points)
SELECT user_id, 0 FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;

-- Auto-create an affiliate account whenever a profile is created.
-- SECURITY DEFINER so it can INSERT into affiliate_accounts regardless of
-- who created the profile (authenticated signup vs. service_role edge call).
CREATE OR REPLACE FUNCTION public.create_affiliate_account_for_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.affiliate_accounts (user_id, affiliate_points)
  VALUES (NEW.user_id, 0)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_create_affiliate_account ON public.profiles;
CREATE TRIGGER profiles_create_affiliate_account
AFTER INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.create_affiliate_account_for_profile();

-- =====================================================================
-- 3. points_marketplace_items (reward products)
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.points_marketplace_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 150),
  description text CHECK (description IS NULL OR char_length(description) <= 2000),
  points_cost integer NOT NULL CHECK (points_cost > 0),
  image_path text,
  stock integer CHECK (stock IS NULL OR stock >= 0),
  active boolean NOT NULL DEFAULT true,
  created_by_admin uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.points_marketplace_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.points_marketplace_items TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.points_marketplace_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.points_marketplace_items TO service_role;

DROP POLICY IF EXISTS "public_select_points_items" ON public.points_marketplace_items;
CREATE POLICY "public_select_points_items"
ON public.points_marketplace_items FOR SELECT
TO anon, authenticated
USING (active = true OR (auth.uid() IS NOT NULL AND public.is_full_admin()));

DROP POLICY IF EXISTS "admin_insert_points_items" ON public.points_marketplace_items;
CREATE POLICY "admin_insert_points_items"
ON public.points_marketplace_items FOR INSERT
TO authenticated
WITH CHECK (public.is_full_admin());

DROP POLICY IF EXISTS "admin_update_points_items" ON public.points_marketplace_items;
CREATE POLICY "admin_update_points_items"
ON public.points_marketplace_items FOR UPDATE
TO authenticated
USING (public.is_full_admin())
WITH CHECK (public.is_full_admin());

DROP POLICY IF EXISTS "admin_delete_points_items" ON public.points_marketplace_items;
CREATE POLICY "admin_delete_points_items"
ON public.points_marketplace_items FOR DELETE
TO authenticated
USING (public.is_full_admin());

CREATE INDEX IF NOT EXISTS idx_points_marketplace_items_active
  ON public.points_marketplace_items(active, created_at DESC);

-- =====================================================================
-- 4. affiliate_transactions (append-only ledger)
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.affiliate_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  delta integer NOT NULL,
  balance_after integer NOT NULL CHECK (balance_after >= 0),
  reason text NOT NULL CHECK (reason IN (
    'referral_blue_card',
    'referral_unionist',
    'referral_company',
    'referral_company_marketplace',
    'referral_marketplace_access',
    'claim',
    'admin_adjustment'
  )),
  reference_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  marketplace_item_id uuid REFERENCES public.points_marketplace_items(id) ON DELETE SET NULL,
  stripe_subscription_id text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.affiliate_transactions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.affiliate_transactions FROM anon, authenticated;
GRANT SELECT ON public.affiliate_transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.affiliate_transactions TO service_role;

DROP POLICY IF EXISTS "select_own_or_admin_affiliate_transactions" ON public.affiliate_transactions;
CREATE POLICY "select_own_or_admin_affiliate_transactions"
ON public.affiliate_transactions FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR public.is_full_admin());

-- Idempotency: one referral award per (buyer, plan, stripe subscription).
CREATE UNIQUE INDEX IF NOT EXISTS idx_affiliate_transactions_referral_unique
  ON public.affiliate_transactions(reference_user_id, reason, stripe_subscription_id)
  WHERE reference_user_id IS NOT NULL
    AND stripe_subscription_id IS NOT NULL
    AND reason LIKE 'referral_%';

-- Idempotency: one claim per item per user.
CREATE UNIQUE INDEX IF NOT EXISTS idx_affiliate_transactions_claim_unique
  ON public.affiliate_transactions(user_id, marketplace_item_id)
  WHERE marketplace_item_id IS NOT NULL AND reason = 'claim';

CREATE INDEX IF NOT EXISTS idx_affiliate_transactions_user
  ON public.affiliate_transactions(user_id, created_at DESC);

-- =====================================================================
-- 5. RPC: record_referral_attribution (service_role only)
-- =====================================================================
-- Called by the checkout edge functions when the client passes ?ref=COD.
-- First-touch wins: if the user is already attributed, the call is a no-op.
-- Invalid or self-referral codes are silently ignored.

CREATE OR REPLACE FUNCTION public.record_referral_attribution(
  p_user_id uuid,
  p_referral_code text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_code text;
  v_referrer_user_id uuid;
BEGIN
  IF p_user_id IS NULL OR p_referral_code IS NULL THEN
    RETURN;
  END IF;
  v_code := upper(btrim(p_referral_code));
  IF v_code = '' THEN
    RETURN;
  END IF;

  -- First-touch: do not overwrite an existing attribution.
  IF EXISTS (
    SELECT 1 FROM public.affiliate_accounts
    WHERE user_id = p_user_id
      AND referred_by_referral_code IS NOT NULL
  ) THEN
    RETURN;
  END IF;

  SELECT user_id INTO v_referrer_user_id
  FROM public.profiles
  WHERE referral_code = v_code
  LIMIT 1;

  -- Ignore unknown codes and self-referrals.
  IF v_referrer_user_id IS NULL OR v_referrer_user_id = p_user_id THEN
    RETURN;
  END IF;

  UPDATE public.affiliate_accounts
  SET referred_by_referral_code = v_code,
      referred_by_user_id = v_referrer_user_id,
      updated_at = now()
  WHERE user_id = p_user_id
    AND referred_by_referral_code IS NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.record_referral_attribution(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_referral_attribution(uuid, text) TO service_role;

-- =====================================================================
-- 6. RPC: award_referral_points (service_role only)
-- =====================================================================
-- Called by the Stripe webhook when a subscription becomes active. Credits
-- the referrer of the buyer. Idempotent per subscription via the unique index.

CREATE OR REPLACE FUNCTION public.award_referral_points(
  p_buyer_user_id uuid,
  p_plan text,
  p_stripe_subscription_id text DEFAULT NULL
)
RETURNS TABLE(awarded boolean, affiliate_user_id uuid, points integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_buyer_referred_code text;
  v_buyer_referred_user uuid;
  v_affiliate_user_id uuid;
  v_reason text;
  v_points integer;
  v_new_balance integer;
BEGIN
  IF p_buyer_user_id IS NULL OR p_plan IS NULL THEN
    RETURN;
  END IF;

  v_reason := CASE p_plan
    WHEN 'blue_card'          THEN 'referral_blue_card'
    WHEN 'unionist'           THEN 'referral_unionist'
    WHEN 'company'            THEN 'referral_company'
    WHEN 'company_marketplace' THEN 'referral_company_marketplace'
    WHEN 'marketplace_access' THEN 'referral_marketplace_access'
    ELSE NULL
  END;
  IF v_reason IS NULL THEN
    RETURN;
  END IF;

  -- Look up who referred the buyer. Lock the buyer's row.
  SELECT referred_by_referral_code, referred_by_user_id
  INTO v_buyer_referred_code, v_buyer_referred_user
  FROM public.affiliate_accounts
  WHERE user_id = p_buyer_user_id
  FOR UPDATE;

  IF v_buyer_referred_user IS NULL AND v_buyer_referred_code IS NULL THEN
    RETURN; -- buyer has no referrer
  END IF;

  -- Resolve the referrer (prefer the stored user_id, fall back to code lookup).
  v_affiliate_user_id := v_buyer_referred_user;
  IF v_affiliate_user_id IS NULL AND v_buyer_referred_code IS NOT NULL THEN
    SELECT user_id INTO v_affiliate_user_id
    FROM public.profiles
    WHERE referral_code = v_buyer_referred_code
    LIMIT 1;
  END IF;

  IF v_affiliate_user_id IS NULL OR v_affiliate_user_id = p_buyer_user_id THEN
    RETURN; -- invalid or self-referral
  END IF;

  -- Idempotency: skip if this subscription already awarded.
  IF p_stripe_subscription_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.affiliate_transactions
    WHERE reference_user_id = p_buyer_user_id
      AND reason = v_reason
      AND stripe_subscription_id = p_stripe_subscription_id
  ) THEN
    RETURN;
  END IF;

  -- Reward amounts (edit here to retune the program).
  v_points := CASE p_plan
    WHEN 'blue_card'           THEN 100
    WHEN 'unionist'            THEN 150
    WHEN 'company'             THEN 10
    WHEN 'company_marketplace' THEN 25
    WHEN 'marketplace_access'  THEN 20
    ELSE 0
  END;
  IF v_points <= 0 THEN
    RETURN;
  END IF;

  -- Lock and credit the referrer's balance atomically.
  SELECT affiliate_points INTO v_new_balance
  FROM public.affiliate_accounts
  WHERE user_id = v_affiliate_user_id
  FOR UPDATE;

  UPDATE public.affiliate_accounts
  SET affiliate_points = affiliate_points + v_points,
      updated_at = now()
  WHERE user_id = v_affiliate_user_id
  RETURNING affiliate_points INTO v_new_balance;

  INSERT INTO public.affiliate_transactions (
    user_id, delta, balance_after, reason, reference_user_id,
    marketplace_item_id, stripe_subscription_id, note
  )
  VALUES (
    v_affiliate_user_id, v_points, v_new_balance, v_reason,
    p_buyer_user_id, NULL, p_stripe_subscription_id,
    'Premiu de afiliere pentru planul ' || p_plan
  );

  RETURN QUERY SELECT true, v_affiliate_user_id, v_points;
END;
$$;

REVOKE ALL ON FUNCTION public.award_referral_points(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.award_referral_points(uuid, text, text) TO service_role;

-- =====================================================================
-- 7. RPC: claim_points_marketplace_item (authenticated)
-- =====================================================================
-- Lets an authenticated user spend their points on a reward product.
-- Atomic, stock-aware, one claim per item per user.

CREATE OR REPLACE FUNCTION public.claim_points_marketplace_item(p_item_id uuid)
RETURNS TABLE(claimed boolean, item_title text, points_spent integer, remaining_points integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_item public.points_marketplace_items%ROWTYPE;
  v_balance integer;
  v_new_balance integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_item_id IS NULL THEN
    RAISE EXCEPTION 'A reward item id is required';
  END IF;

  SELECT * INTO v_item
  FROM public.points_marketplace_items
  WHERE id = p_item_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reward item not found';
  END IF;
  IF NOT v_item.active THEN
    RAISE EXCEPTION 'Reward item is not available';
  END IF;
  IF v_item.stock IS NOT NULL AND v_item.stock <= 0 THEN
    RAISE EXCEPTION 'Reward item is out of stock';
  END IF;

  -- One claim per item per user.
  IF EXISTS (
    SELECT 1 FROM public.affiliate_transactions
    WHERE user_id = v_user_id
      AND marketplace_item_id = p_item_id
      AND reason = 'claim'
  ) THEN
    RAISE EXCEPTION 'You have already claimed this reward';
  END IF;

  SELECT affiliate_points INTO v_balance
  FROM public.affiliate_accounts
  WHERE user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Affiliate account not found';
  END IF;
  IF v_balance < v_item.points_cost THEN
    RAISE EXCEPTION 'Insufficient points';
  END IF;

  -- Deduct points.
  UPDATE public.affiliate_accounts
  SET affiliate_points = affiliate_points - v_item.points_cost,
      updated_at = now()
  WHERE user_id = v_user_id
  RETURNING affiliate_points INTO v_new_balance;

  -- Decrement stock if tracked.
  IF v_item.stock IS NOT NULL THEN
    UPDATE public.points_marketplace_items
    SET stock = stock - 1, updated_at = now()
    WHERE id = p_item_id AND stock > 0;
  END IF;

  INSERT INTO public.affiliate_transactions (
    user_id, delta, balance_after, reason, reference_user_id,
    marketplace_item_id, stripe_subscription_id, note
  )
  VALUES (
    v_user_id, -v_item.points_cost, v_new_balance, 'claim',
    NULL, p_item_id, NULL, 'Revendicare recompensă: ' || v_item.title
  );

  RETURN QUERY SELECT true, v_item.title, v_item.points_cost, v_new_balance;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_points_marketplace_item(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_points_marketplace_item(uuid) TO authenticated;

-- =====================================================================
-- 8. updated_at trigger for points_marketplace_items
-- =====================================================================

CREATE OR REPLACE FUNCTION public.touch_points_marketplace_item_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS points_marketplace_items_updated_at ON public.points_marketplace_items;
CREATE TRIGGER points_marketplace_items_updated_at
BEFORE UPDATE ON public.points_marketplace_items
FOR EACH ROW EXECUTE FUNCTION public.touch_points_marketplace_item_updated_at();
