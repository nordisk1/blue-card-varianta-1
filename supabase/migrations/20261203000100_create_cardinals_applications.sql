-- Applications sent from the Cardinals qualification page.

CREATE TABLE IF NOT EXISTS public.cardinals_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  course text NOT NULL CHECK (course IN ('fotovoltaice', 'electrician', 'izolator', 'instalator')),
  phone text NOT NULL CHECK (char_length(btrim(phone)) BETWEEN 6 AND 30),
  message text CHECK (message IS NULL OR char_length(message) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cardinals_applications_created_at
  ON public.cardinals_applications(created_at DESC);

ALTER TABLE public.cardinals_applications ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON public.cardinals_applications TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cardinals_applications TO service_role;

DROP POLICY IF EXISTS "insert_own_cardinals_application" ON public.cardinals_applications;
CREATE POLICY "insert_own_cardinals_application"
ON public.cardinals_applications FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.blue_card_active = true
  )
);

GRANT SELECT ON public.cardinals_applications TO authenticated;

DROP POLICY IF EXISTS "select_own_or_admin_cardinals_applications" ON public.cardinals_applications;
CREATE POLICY "select_own_or_admin_cardinals_applications"
ON public.cardinals_applications FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR public.is_full_admin());
