-- Admin review of steward mission suggestions (task 5.9).
--
-- A pending steward suggestion is decided only by an admin. Approving an
-- edit suggestion writes the suggested content to the mission and marks the
-- mission approved: the admin who applies the edit is also the authority
-- that verified the edited content, which is how stewards can fix rejected
-- missions. Approving a deletion suggestion removes the mission; the
-- existing ON DELETE CASCADE on mission_stamps.mission_id and
-- mission_progress.mission_id removes earned stamps and self-reported
-- progress with it. Rejecting either kind keeps the mission unchanged and
-- requires a reason, which is shown to the suggesting steward.
--
-- The decision, the applied content, and the recorded reviewer run inside
-- one SECURITY DEFINER function so a failure can never mark a suggestion
-- reviewed without applying it (or vice versa). The function re-checks the
-- caller is an admin and that the suggestion is still pending, so a stale
-- or forged review request cannot decide a suggestion twice, and it always
-- records the reviewer and decision timestamp. Stewards and other roles
-- have no UPDATE policy on missions, and `authenticated` cannot write
-- suggestion columns outside this function and `suggest_mission_change`.

BEGIN;

CREATE OR REPLACE FUNCTION public.review_mission_suggestion(
  mission_id uuid,
  decision text,
  rejection_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  reviewer_id uuid := (SELECT auth.uid());
  target_mission public.missions;
BEGIN
  IF reviewer_id IS NULL THEN
    RAISE EXCEPTION 'Mission suggestions can only be reviewed by a signed-in admin';
  END IF;

  IF NOT (SELECT private.is_admin()) THEN
    RAISE EXCEPTION 'Only an admin can review mission suggestions';
  END IF;

  IF decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'A suggestion decision must be approve or reject';
  END IF;

  SELECT * INTO target_mission
  FROM public.missions AS mission
  WHERE mission.id = review_mission_suggestion.mission_id
  FOR UPDATE;

  IF target_mission.id IS NULL THEN
    RAISE EXCEPTION 'This mission does not exist';
  END IF;

  IF target_mission.suggestion_status IS DISTINCT FROM 'pending' THEN
    RAISE EXCEPTION 'This mission has no pending suggestion to review';
  END IF;

  IF decision = 'rejected' AND (rejection_reason IS NULL OR btrim(rejection_reason) = '') THEN
    RAISE EXCEPTION 'A rejection reason is required so the steward knows what to fix';
  END IF;

  IF decision = 'rejected' THEN
    UPDATE public.missions AS mission
    SET suggestion_status = 'rejected',
        suggestion_reviewed_by = reviewer_id,
        suggestion_reviewed_at = now(),
        suggestion_review_comment = btrim(rejection_reason)
    WHERE mission.id = target_mission.id;

    RETURN;
  END IF;

  IF target_mission.suggestion_kind = 'delete' THEN
    -- The cascade on mission_stamps.mission_id and mission_progress.mission_id
    -- removes earned stamps and self-reported progress with the mission.
    DELETE FROM public.missions
    WHERE missions.id = target_mission.id;

    RETURN;
  END IF;

  -- An approved edit suggestion applies the suggested content and marks the
  -- mission approved: the admin decision is itself verification. The
  -- suggested content is already complete and type-checked by the
  -- missions_suggested_content_check constraint. Any earlier mission
  -- rejection comment is cleared because the edited content is now verified.
  UPDATE public.missions AS mission
  SET title = target_mission.suggested_title,
      mission_type = target_mission.suggested_mission_type,
      description = target_mission.suggested_description,
      completion_criteria = target_mission.suggested_completion_criteria,
      required_action = target_mission.suggested_completion_criteria,
      stamp_label = target_mission.suggested_stamp_label,
      status = 'approved',
      reviewed_by = reviewer_id,
      reviewed_at = now(),
      review_comment = NULL,
      suggestion_status = 'approved',
      suggestion_reviewed_by = reviewer_id,
      suggestion_reviewed_at = now(),
      suggestion_review_comment = NULL
  WHERE mission.id = target_mission.id;
END;
$$;

REVOKE ALL ON FUNCTION public.review_mission_suggestion(uuid, text, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_mission_suggestion(uuid, text, text)
  TO authenticated;

COMMIT;
