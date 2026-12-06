-- Expose the participation count function to the Supabase API.
--
-- Root cause fix: the count function was created in the `private` schema,
-- but the Supabase API (PostgREST) exposes only the default `public` schema
-- (supabase/config.toml defines no [api] exposed_schemas override), so the
-- application's supabase.rpc('activity_join_counts', ...) call failed and
-- every participant count rendered as zero.
--
-- The public version keeps the same SECURITY DEFINER safety properties: a
-- fixed empty search_path, no privileges for anon or PUBLIC, and an internal
-- scope check that returns counts only for the caller's own organisation's
-- drives (or any drive for admins). Only aggregate counts are returned.

DROP FUNCTION IF EXISTS private.activity_join_counts(uuid[]);

CREATE OR REPLACE FUNCTION public.activity_join_counts(target_activity_ids uuid[])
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

REVOKE ALL ON FUNCTION public.activity_join_counts(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.activity_join_counts(uuid[]) TO authenticated;
