-- The app marks a mission in progress with an upsert; when a progress row
-- already exists Postgres performs the UPDATE branch, which needs an UPDATE
-- policy. Without it, re-marking a mission fails under RLS.

CREATE POLICY mission_progress_owner_update
  ON public.mission_progress
  FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

GRANT UPDATE ON public.mission_progress TO authenticated;
