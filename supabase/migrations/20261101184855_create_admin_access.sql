/*
# Add admin access for the blue card requests

1. New Tables
- `admin_users`: lists which signed-in accounts are administrators.
  - `user_id` (uuid, primary key, points to the sign-in account)
  - `created_at` (timestamp)

2. Accounts
- Creates the administrator sign-in account for nordiskgrup@gmail.com if it does not exist yet. It is created with a random password that nobody knows, so the email cannot be claimed by someone else. The owner sets the real password with the "forgot password" link on the admin page.
- Marks that account as an administrator.

3. Security
- Row level security enabled on `admin_users`. A signed-in user can only read their own row, so they can check whether they are an admin.
- `blue_card_requests` gets a new read policy: only administrators can list requests. Visitors still cannot read the table.

4. Important notes
- Only the admin list can read personal request data. No insert, update or delete access is added.
*/

CREATE TABLE IF NOT EXISTS admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON admin_users TO authenticated;

DROP POLICY IF EXISTS "select_own_admin_row" ON admin_users;
CREATE POLICY "select_own_admin_row" ON admin_users FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DO $$
DECLARE
  v_id uuid;
BEGIN
  SELECT id INTO v_id FROM auth.users WHERE email = 'nordiskgrup@gmail.com';

  IF v_id IS NULL THEN
    v_id := gen_random_uuid();

    INSERT INTO auth.users (
      id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) VALUES (
      v_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'nordiskgrup@gmail.com', extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(),
      '', '', '', ''
    );

    INSERT INTO auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    VALUES (
      v_id::text, v_id,
      jsonb_build_object('sub', v_id::text, 'email', 'nordiskgrup@gmail.com', 'email_verified', true),
      'email', now(), now(), now()
    );
  END IF;

  INSERT INTO admin_users (user_id) VALUES (v_id) ON CONFLICT (user_id) DO NOTHING;
END $$;

GRANT SELECT ON blue_card_requests TO authenticated;

DROP POLICY IF EXISTS "admin_select_blue_card_requests" ON blue_card_requests;
CREATE POLICY "admin_select_blue_card_requests" ON blue_card_requests FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
  );
