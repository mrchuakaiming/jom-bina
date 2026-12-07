-- Admin mission deletion.
--
-- Admins previously had no way to delete a mission: the four-role migration
-- created SELECT/INSERT/UPDATE policies on missions and granted
-- INSERT/UPDATE, but never DELETE. This adds an admin-only DELETE policy and
-- the matching grant. Row Level Security only filters rows; it cannot grant a
-- privilege the `authenticated` role does not have, so both are required.
--
-- The mission_stamps.mission_id and mission_progress.mission_id foreign keys
-- are ON DELETE CASCADE, so earned stamps and self-reported progress records
-- are removed with the mission and referential integrity is preserved
-- without extra application logic. Postgres cascades run with the constraint
-- owner's privileges, so RLS on those tables does not block the cascade.

BEGIN;

-- Admin-only deletion of missions, regardless of community or status.
DROP POLICY IF EXISTS missions_admin_delete ON public.missions;

CREATE POLICY missions_admin_delete
  ON public.missions
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

GRANT DELETE ON public.missions TO authenticated;

COMMIT;
