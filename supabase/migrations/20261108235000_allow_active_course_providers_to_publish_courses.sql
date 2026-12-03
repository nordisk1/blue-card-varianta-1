DROP POLICY IF EXISTS "member_insert_feed_posts" ON public.feed_posts;

CREATE POLICY "member_insert_feed_posts"
ON public.feed_posts FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = author_id
  AND (
    EXISTS (
      SELECT 1
      FROM public.blue_card_members
      WHERE blue_card_members.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE admin_users.user_id = auth.uid()
    )
    OR (
      category = 'course'
      AND EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE profiles.user_id = auth.uid()
          AND profiles.account_category = 'company'
          AND profiles.company_type = 'course_provider'
          AND profiles.account_status = 'active'
      )
    )
  )
);
