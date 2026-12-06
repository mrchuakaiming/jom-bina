-- Donation drive admin deletion and participation counts.
--
-- 1. Admins previously had no way to delete a donation drive: the four-role
--    migration created SELECT/INSERT/UPDATE policies on activities but no
--    DELETE policy or grant. This adds an admin-only DELETE policy. The
--    activity_joins.activity_id foreign key is ON DELETE CASCADE, so
--    participation records are removed with the drive and referential
--    integrity is preserved without extra application logic. Postgres
--    cascades run with the constraint owner's privileges, so RLS on
--    activity_joins does not block the cascade.
--
-- 2. NGOs could not see participation counts because activity_joins RLS only
--    exposes a user's own rows. This SECURITY DEFINER function returns
--    aggregate counts per drive for the caller's own organisation's drives
--    (or any drive for admins) without exposing individual participant
--    identities.

-- Admin-only deletion of donation drives.
DROP POLICY IF EXISTS activities_admin_delete ON public.activities;

CREATE POLICY activities_admin_delete
  ON public.activities
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- Aggregate participation counts for management views. Only aggregate data
-- is returned; participant identities stay private to their own rows.
CREATE OR REPLACE FUNCTION private.activity_join_counts(target_activity_ids uuid[])
RETURNS TABLE (activity_id uuid, participant_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    join_row.activity_id,
    COUNT(*) AS participant_count
  FROM public.activity_joins AS join_row
  WHERE join_row.activity_id = ANY (target_activity_ids)
    AND (
      EXISTS (
        SELECT 1
        FROM public.activities AS activity
        WHERE activity.id = join_row.activity_id
          AND activity.organisation_id IS NOT NULL
          AND (SELECT private.is_organisation_member(activity.organisation_id::text))
      )
      OR (SELECT private.is_admin())
    )
  GROUP BY join_row.activity_id;
$$;

REVOKE ALL ON FUNCTION private.activity_join_counts(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.activity_join_counts(uuid[]) TO authenticated;
