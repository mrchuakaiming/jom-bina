-- Allow users to withdraw their own donation drive participation.
--
-- The four-role migration added an INSERT policy for activity_joins but no
-- DELETE policy, so a joined user could never withdraw. This migration adds
-- an owner-scoped DELETE policy; RLS already limits SELECT to the owner's
-- own rows, so a user can never delete another account's participation.

DROP POLICY IF EXISTS activity_joins_owner_delete ON public.activity_joins;

CREATE POLICY activity_joins_owner_delete
  ON public.activity_joins
  FOR DELETE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

GRANT DELETE ON public.activity_joins TO authenticated;
