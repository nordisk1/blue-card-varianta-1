/*
# Create blue card requests table

1. New Tables
- `blue_card_requests`: one row per visitor who asks to apply for a Blue Card.
  - `id` (uuid, primary key)
  - `full_name` (text, required, max 120 chars)
  - `email` (text, required, max 254 chars)
  - `phone` (text, required, max 30 chars)
  - `county` (text, required, max 60 chars)
  - `account_type` (text, one of: simple, member, unionist, company)
  - `age_confirmed` (boolean, must be true: applicant confirms being 18+)
  - `created_at` (timestamp)

2. Security
- Row level security enabled on `blue_card_requests`.
- Visitors (anon and signed-in) may only INSERT new requests. They cannot read, edit or delete rows, so personal data is never exposed through the public site.
- No SELECT grant is given, so the table cannot be browsed from the browser.

3. Important notes
- The public form is the only writer. Reviewing requests will happen later through a privileged admin path.
*/

CREATE TABLE IF NOT EXISTS blue_card_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 120),
  email text NOT NULL CHECK (char_length(email) BETWEEN 5 AND 254),
  phone text NOT NULL CHECK (char_length(phone) BETWEEN 6 AND 30),
  county text NOT NULL CHECK (char_length(county) BETWEEN 2 AND 60),
  account_type text NOT NULL CHECK (account_type IN ('simple', 'member', 'unionist', 'company')),
  age_confirmed boolean NOT NULL CHECK (age_confirmed = true),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE blue_card_requests ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON blue_card_requests TO anon, authenticated;

DROP POLICY IF EXISTS "anon_insert_blue_card_requests" ON blue_card_requests;
CREATE POLICY "anon_insert_blue_card_requests" ON blue_card_requests FOR INSERT
  TO anon, authenticated WITH CHECK (true);
