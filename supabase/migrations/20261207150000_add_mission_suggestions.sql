-- Steward mission edit and delete suggestions.
--
-- A steward cannot edit or delete a mission directly. Instead they suggest
-- an edit or a deletion for any mission of their linked community, and only
-- an admin decision (task 5.9) applies it. Suggestions are stored as
-- nullable suggested-content columns plus a suggestion status on the
-- missions row itself: a suggestion is 1:1 with its mission and at most one
-- suggestion can be pending per mission, so a separate table is unnecessary
-- for the MVP.
--
-- Stewards have no UPDATE policy on missions (only admins can update them),
-- so a SECURITY DEFINER function is the only path that writes suggestion
-- state. It re-checks the caller's steward scope against the mission's own
-- community, rejects a second suggestion while one is pending, and enforces
-- the mission-type whitelist — the same list as the
-- missions_mission_type_check constraint. The function can never change the
-- mission's published content, community, or verification status.

BEGIN;

-- ---------------------------------------------------------------------------
-- Suggestion columns
-- ---------------------------------------------------------------------------
ALTER TABLE public.missions
  ADD COLUMN IF NOT EXISTS suggestion_kind text
    CHECK (suggestion_kind IN ('edit', 'delete')),
  ADD COLUMN IF NOT EXISTS suggested_title text,
  ADD COLUMN IF NOT EXISTS suggested_mission_type text,
  ADD COLUMN IF NOT EXISTS suggested_description text,
  ADD COLUMN IF NOT EXISTS suggested_completion_criteria text,
  ADD COLUMN IF NOT EXISTS suggested_stamp_label text,
  ADD COLUMN IF NOT EXISTS suggestion_status text
    CHECK (suggestion_status IN ('pending', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS suggested_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS suggested_at timestamptz,
  ADD COLUMN IF NOT EXISTS suggestion_reviewed_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS suggestion_reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS suggestion_review_comment text;

-- A pending suggestion always carries its kind, submitter, and timestamp; a
-- decided suggestion always carries its reviewer and decision time. A
-- suggestion of either kind always knows who submitted it.
ALTER TABLE public.missions
  ADD CONSTRAINT missions_suggestion_state_check CHECK (
    (
      suggestion_status IS NULL
      AND suggestion_kind IS NULL
      AND suggested_by IS NULL
      AND suggested_at IS NULL
      AND suggestion_reviewed_by IS NULL
      AND suggestion_reviewed_at IS NULL
    )
    OR (
      suggestion_status = 'pending'
      AND suggestion_kind IN ('edit', 'delete')
      AND suggested_by IS NOT NULL
      AND suggested_at IS NOT NULL
      AND suggestion_reviewed_by IS NULL
      AND suggestion_reviewed_at IS NULL
    )
    OR (
      suggestion_status IN ('approved', 'rejected')
      AND suggestion_kind IN ('edit', 'delete')
      AND suggested_by IS NOT NULL
      AND suggested_at IS NOT NULL
      AND suggestion_reviewed_by IS NOT NULL
      AND suggestion_reviewed_at IS NOT NULL
    )
  );

-- An edit suggestion always proposes complete content: every suggested
-- field is set and the proposed type is in the supported set.
ALTER TABLE public.missions
  ADD CONSTRAINT missions_suggested_content_check CHECK (
    suggestion_kind IS DISTINCT FROM 'edit'
    OR (
      suggested_title IS NOT NULL
      AND suggested_mission_type IN (
        'place visit',
        'traditional games',
        'dance',
        'singing',
        'arts and crafts',
        'language',
        'traditional food',
        'making friends',
        'other'
      )
      AND suggested_description IS NOT NULL
      AND suggested_completion_criteria IS NOT NULL
      AND suggested_stamp_label IS NOT NULL
    )
  );

CREATE INDEX IF NOT EXISTS missions_suggestion_status_idx
  ON public.missions (suggestion_status);

-- ---------------------------------------------------------------------------
-- Atomic suggestion submission
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.suggest_mission_change(
  mission_id uuid,
  suggested_kind text,
  suggested_title text,
  suggested_mission_type text,
  suggested_description text,
  suggested_completion_criteria text,
  suggested_stamp_label text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  submitter_id uuid := (SELECT auth.uid());
  target_mission public.missions;
BEGIN
  IF submitter_id IS NULL THEN
    RAISE EXCEPTION 'Mission suggestions can only be submitted by a signed-in steward';
  END IF;

  IF suggested_kind NOT IN ('edit', 'delete') THEN
    RAISE EXCEPTION 'A mission suggestion must be an edit or a deletion';
  END IF;

  SELECT * INTO target_mission
  FROM public.missions AS mission
  WHERE mission.id = suggest_mission_change.mission_id
  FOR UPDATE;

  IF target_mission.id IS NULL THEN
    RAISE EXCEPTION 'This mission does not exist';
  END IF;

  -- Only the steward linked to the mission's community may suggest changes,
  -- regardless of which steward submitted the mission.
  IF NOT (SELECT private.is_community_steward(target_mission.community_id::text)) THEN
    RAISE EXCEPTION 'Only the linked community steward can suggest changes to this mission';
  END IF;

  -- At most one suggestion per mission can be pending at a time.
  IF target_mission.suggestion_status = 'pending' THEN
    RAISE EXCEPTION 'This mission already has a pending suggestion';
  END IF;

  IF suggested_kind = 'edit' THEN
    IF suggested_title IS NULL
      OR suggested_mission_type IS NULL
      OR suggested_description IS NULL
      OR suggested_completion_criteria IS NULL
      OR suggested_stamp_label IS NULL THEN
      RAISE EXCEPTION 'An edit suggestion needs every mission field';
    END IF;

    IF suggested_mission_type NOT IN (
      'place visit', 'traditional games', 'dance', 'singing', 'arts and crafts',
      'language', 'traditional food', 'making friends', 'other'
    ) THEN
      RAISE EXCEPTION 'The suggested mission type is not supported';
    END IF;
  END IF;

  UPDATE public.missions AS mission
  SET suggestion_kind = suggested_kind,
      suggested_title = CASE WHEN suggested_kind = 'edit' THEN suggested_title END,
      suggested_mission_type = CASE WHEN suggested_kind = 'edit' THEN suggested_mission_type END,
      suggested_description = CASE WHEN suggested_kind = 'edit' THEN suggested_description END,
      suggested_completion_criteria =
        CASE WHEN suggested_kind = 'edit' THEN suggested_completion_criteria END,
      suggested_stamp_label = CASE WHEN suggested_kind = 'edit' THEN suggested_stamp_label END,
      suggestion_status = 'pending',
      suggested_by = submitter_id,
      suggested_at = now(),
      suggestion_reviewed_by = NULL,
      suggestion_reviewed_at = NULL,
      suggestion_review_comment = NULL
  WHERE mission.id = target_mission.id;
END;
$$;

REVOKE ALL ON FUNCTION public.suggest_mission_change(uuid, text, text, text, text, text, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.suggest_mission_change(uuid, text, text, text, text, text, text)
  TO authenticated;

COMMIT;
