-- Allow a linked community steward to delete their community's festivals.
--
-- Deletion removes the published calendar entry immediately; there is no
-- approval step, matching steward create and edit. Pending edit suggestions
-- targeting the deleted festival are cascade-removed by the existing
-- `festival_suggestions_festival_id_fkey` (ON DELETE CASCADE), because such a
-- suggestion can no longer be applied. The scope is the linked community from
-- the authenticated profile, never a client-supplied community ID.

BEGIN;

-- Only the steward linked to the festival's community may delete it.
CREATE POLICY festivals_steward_delete
  ON public.festivals
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_community_steward(community_id::text)));

GRANT DELETE ON public.festivals TO authenticated;

COMMIT;
