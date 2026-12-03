/*
# Add approval and payment status to blue_card_requests

1. Add columns to `blue_card_requests`:
   - `status` (text: 'pending', 'approved', 'rejected')
   - `payment_unlocked` (boolean)
   - `reviewed_at` (timestamptz)
   - `reviewed_by` (uuid references auth.users)
   - `admin_notes` (text)

2. Grants and Policies:
   - Grant UPDATE to authenticated users for admins.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'blue_card_requests' AND column_name = 'status'
  ) THEN
    ALTER TABLE public.blue_card_requests
      ADD COLUMN status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'blue_card_requests' AND column_name = 'payment_unlocked'
  ) THEN
    ALTER TABLE public.blue_card_requests
      ADD COLUMN payment_unlocked boolean NOT NULL DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'blue_card_requests' AND column_name = 'reviewed_at'
  ) THEN
    ALTER TABLE public.blue_card_requests
      ADD COLUMN reviewed_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'blue_card_requests' AND column_name = 'reviewed_by'
  ) THEN
    ALTER TABLE public.blue_card_requests
      ADD COLUMN reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'blue_card_requests' AND column_name = 'admin_notes'
  ) THEN
    ALTER TABLE public.blue_card_requests
      ADD COLUMN admin_notes text;
  END IF;
END $$;

GRANT UPDATE, SELECT ON public.blue_card_requests TO authenticated;

DROP POLICY IF EXISTS "admin_update_blue_card_requests" ON public.blue_card_requests;
CREATE POLICY "admin_update_blue_card_requests" ON public.blue_card_requests
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.admin_users WHERE admin_users.user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.admin_users WHERE admin_users.user_id = auth.uid())
  );
