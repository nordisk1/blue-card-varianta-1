/*
# Initial admin sign-in credentials

Creates (or resets) the administrator sign-in account so the owner can log in
to /admin immediately and then change the password from the account flow.

- Email:    nordiskgrup@gmail.com
- Password: bluecard2026

Idempotent:
- If the account does not exist, it is created (auth.users + auth.identities)
  with email_confirmed and the bcrypt-hashed initial password.
- If it already exists, the password is reset to the initial value and
  email_confirmed_at is ensured, so the owner can always log in and change it.
- The account is marked as an administrator in admin_users.
*/

DO $$
DECLARE
  v_id uuid;
  v_email text := 'nordiskgrup@gmail.com';
  v_password text := 'bluecard2026';
BEGIN
  SELECT id INTO v_id FROM auth.users WHERE email = v_email;

  IF v_id IS NULL THEN
    v_id := gen_random_uuid();

    INSERT INTO auth.users (
      id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) VALUES (
      v_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      v_email, extensions.crypt(v_password, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(),
      '', '', '', ''
    );

    INSERT INTO auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    VALUES (
      v_id::text, v_id,
      jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
      'email', now(), now(), now()
    );
  ELSE
    -- Reset to the known initial password so the owner can always get in.
    UPDATE auth.users
    SET encrypted_password = extensions.crypt(v_password, extensions.gen_salt('bf')),
        email_confirmed_at = COALESCE(email_confirmed_at, now()),
        updated_at = now()
    WHERE id = v_id;
  END IF;

  INSERT INTO admin_users (user_id) VALUES (v_id)
  ON CONFLICT (user_id) DO NOTHING;
END $$;
