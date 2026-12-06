-- Self-reported mission progress so users can track missions they started
-- before a steward verifies and awards the stamp. Earned stamps (mission_stamps)
-- remain the source of truth for Completed; this table only stores Not
-- Started / In Progress, and its row is deleted when the user marks Not Started.

CREATE TABLE public.mission_progress (
  mission_id uuid NOT NULL REFERENCES public.missions (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  -- One progress row per mission per account, mirroring mission_stamps.
  PRIMARY KEY (mission_id, user_id)
);

ALTER TABLE public.mission_progress ENABLE ROW LEVEL SECURITY;

-- Accounts see and manage only their own progress records; the acting user
-- always comes from the authenticated identity, never from request input.
CREATE POLICY mission_progress_owner_read
  ON public.mission_progress
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY mission_progress_owner_insert
  ON public.mission_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY mission_progress_owner_delete
  ON public.mission_progress
  FOR DELETE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

GRANT SELECT, INSERT, DELETE ON public.mission_progress TO authenticated;

CREATE INDEX IF NOT EXISTS mission_progress_user_id_idx
  ON public.mission_progress (user_id);
