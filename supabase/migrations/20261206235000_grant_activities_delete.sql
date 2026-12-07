-- Fix admin deletion of donation drives.
--
-- The `activities_admin_delete` policy from
-- `20261206220000_drive_delete_and_join_counts.sql` allows admins to delete
-- drives, but Row Level Security only filters rows; it cannot grant a
-- privilege the `authenticated` role does not have. No migration ever added
-- `GRANT DELETE` for `activities` (unlike `activity_joins` and `products`),
-- so every admin delete failed with `permission denied for table activities`
-- and the dashboard showed "We could not delete the donation drive."
BEGIN;

GRANT DELETE ON public.activities TO authenticated;

COMMIT;
