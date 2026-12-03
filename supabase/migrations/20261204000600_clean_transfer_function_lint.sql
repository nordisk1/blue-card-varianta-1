CREATE OR REPLACE FUNCTION public.transfer_affiliate_points(
  p_recipient_referral_code text,
  p_points integer
)
RETURNS TABLE (
  recipient_user_id uuid,
  amount integer,
  remaining_points integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_sender_id uuid := auth.uid();
  v_recipient_id uuid;
  v_sender_balance integer;
  v_recipient_balance integer;
  v_transfer_id uuid := gen_random_uuid();
  v_code text := upper(btrim(p_recipient_referral_code));
BEGIN
  IF v_sender_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF v_code = '' THEN
    RAISE EXCEPTION 'Recipient code is required';
  END IF;
  IF p_points IS NULL OR p_points <= 0 THEN
    RAISE EXCEPTION 'Points must be a positive integer';
  END IF;

  SELECT user_id
  INTO v_recipient_id
  FROM public.profiles
  WHERE referral_code = v_code;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Recipient not found';
  END IF;
  IF v_recipient_id = v_sender_id THEN
    RAISE EXCEPTION 'Cannot transfer points to yourself';
  END IF;

  INSERT INTO public.affiliate_accounts (user_id, affiliate_points)
  VALUES (v_sender_id, 0), (v_recipient_id, 0)
  ON CONFLICT (user_id) DO NOTHING;

  PERFORM 1
  FROM public.affiliate_accounts account
  WHERE account.user_id IN (v_sender_id, v_recipient_id)
  ORDER BY account.user_id
  FOR UPDATE;

  SELECT affiliate_points INTO v_sender_balance
  FROM public.affiliate_accounts
  WHERE user_id = v_sender_id;
  IF v_sender_balance < p_points THEN
    RAISE EXCEPTION 'Insufficient points';
  END IF;

  UPDATE public.affiliate_accounts
  SET affiliate_points = affiliate_points - p_points,
      updated_at = now()
  WHERE user_id = v_sender_id
  RETURNING affiliate_points INTO v_sender_balance;

  UPDATE public.affiliate_accounts
  SET affiliate_points = affiliate_points + p_points,
      updated_at = now()
  WHERE user_id = v_recipient_id
  RETURNING affiliate_points INTO v_recipient_balance;

  INSERT INTO public.affiliate_transactions (
    user_id, delta, balance_after, reason, reference_user_id,
    source_reference_id, note
  )
  VALUES
    (
      v_sender_id,
      -p_points,
      v_sender_balance,
      'points_transfer_sent',
      v_recipient_id,
      v_transfer_id,
      'Transfer către codul ' || v_code
    ),
    (
      v_recipient_id,
      p_points,
      v_recipient_balance,
      'points_transfer_received',
      v_sender_id,
      v_transfer_id,
      'Transfer primit de la ' || v_sender_id::text
    );

  RETURN QUERY SELECT v_recipient_id, p_points, v_sender_balance;
END;
$$;

REVOKE ALL ON FUNCTION public.transfer_affiliate_points(text, integer)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transfer_affiliate_points(text, integer)
  TO authenticated;
