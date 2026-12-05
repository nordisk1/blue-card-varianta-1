-- Credential provisioning was removed after the database audit. Passwords are
-- rotated through Supabase Auth or a secured recovery flow, never via migrations.
DO $$
DECLARE
  v_id uuid;
BEGIN
  SELECT id INTO v_id
  FROM auth.users
  WHERE lower(email) = 'nordiskgrup@gmail.com';

  IF v_id IS NOT NULL THEN
    INSERT INTO public.admin_users (user_id)
    VALUES (v_id)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
END;
$$;
