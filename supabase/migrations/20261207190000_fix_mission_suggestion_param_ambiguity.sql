-- Fix the ambiguous parameter/column references in suggest_mission_change.
--
-- The original function (20261207150000) declared parameters with exactly the
-- same names as the missions columns it writes (suggested_title,
-- suggested_mission_type, suggested_description,
-- suggested_completion_criteria, suggested_stamp_label). Inside
-- `SET suggested_title = CASE ... THEN suggested_title END` PostgreSQL
-- cannot tell the parameter from the table column, so every call failed
-- with 42702 "column reference ... is ambiguous" and the app surfaced the
-- generic "We could not submit your suggestion" message. Both edit and
-- delete suggestions were blocked.
--
-- The replacement prefixes every parameter with `p_` so parameters and
-- columns can never collide, and keeps the same authorization, locking, and
-- validation rules. The parameter names change, so the application's named
-- rpc() arguments in src/lib/server/passport.ts were renamed to match
-- (PostgREST matches RPC arguments by name).
--
-- review_mission_suggestion and the festival review functions were checked
-- and are unaffected: their parameters never collide with column names
-- inside their SET clauses.

BEGIN;

-- CREATE OR REPLACE cannot rename input parameters, so the old function is
-- dropped first. It only ever raised the ambiguity error or wrote nothing,
-- so dropping and recreating it loses no working behavior.
DROP FUNCTION IF EXISTS public.suggest_mission_change(uuid, text, text, text, text, text, text);

CREATE OR REPLACE FUNCTION public.suggest_mission_change(
  p_mission_id uuid,
  p_suggested_kind text,
  p_suggested_title text,
  p_suggested_mission_type text,
  p_suggested_description text,
  p_suggested_completion_criteria text,
  p_suggested_stamp_label text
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

  IF p_suggested_kind NOT IN ('edit', 'delete') THEN
    RAISE EXCEPTION 'A mission suggestion must be an edit or a deletion';
  END IF;

  SELECT * INTO target_mission
  FROM public.missions AS mission
  WHERE mission.id = p_mission_id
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

  IF p_suggested_kind = 'edit' THEN
    IF p_suggested_title IS NULL
      OR p_suggested_mission_type IS NULL
      OR p_suggested_description IS NULL
      OR p_suggested_completion_criteria IS NULL
      OR p_suggested_stamp_label IS NULL THEN
      RAISE EXCEPTION 'An edit suggestion needs every mission field';
    END IF;

    IF p_suggested_mission_type NOT IN (
      'place visit', 'traditional games', 'dance', 'singing', 'arts and crafts',
      'language', 'traditional food', 'making friends', 'other'
    ) THEN
      RAISE EXCEPTION 'The suggested mission type is not supported';
    END IF;
  END IF;

  UPDATE public.missions AS mission
  SET suggestion_kind = p_suggested_kind,
      suggested_title = CASE WHEN p_suggested_kind = 'edit' THEN p_suggested_title END,
      suggested_mission_type = CASE WHEN p_suggested_kind = 'edit' THEN p_suggested_mission_type END,
      suggested_description = CASE WHEN p_suggested_kind = 'edit' THEN p_suggested_description END,
      suggested_completion_criteria =
        CASE WHEN p_suggested_kind = 'edit' THEN p_suggested_completion_criteria END,
      suggested_stamp_label = CASE WHEN p_suggested_kind = 'edit' THEN p_suggested_stamp_label END,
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
