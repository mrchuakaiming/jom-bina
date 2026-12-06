-- Add the steward review workflow for festival suggestions.
--
-- Task 4.7: only the steward linked to a suggestion's community may approve
-- or reject it. The decision and the resulting festival creation or update
-- happen together inside one SECURITY DEFINER function so a crash or failure
-- between the two can never leave a suggestion marked reviewed without its
-- changes applied (or vice versa). The function re-checks the caller's
-- steward scope, the pending status, and — for edit suggestions — that the
-- target festival still belongs to the suggestion's community, so a stale
-- review request cannot retarget published content.
--
-- The existing `festival_suggestions_submitter_update` policy already keeps
-- submitters on pending rows without reviewer metadata, so no application
-- session can reach this function's writes without being the community's
-- steward: the function itself is the only path that sets a review status.

BEGIN;

-- ---------------------------------------------------------------------------
-- Atomic review function
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.review_festival_suggestion(
  suggestion_id uuid,
  decision public.festival_suggestion_status
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  reviewer_id uuid := (SELECT auth.uid());
  reviewed_suggestion public.festival_suggestions;
  target_festival public.festivals;
  resolved_event_date date;
  resolved_season text;
BEGIN
  IF reviewer_id IS NULL THEN
    RAISE EXCEPTION 'Festival suggestions can only be reviewed by a signed-in steward';
  END IF;

  IF decision NOT IN ('approved'::public.festival_suggestion_status,
                      'rejected'::public.festival_suggestion_status) THEN
    RAISE EXCEPTION 'A review decision must be approve or reject';
  END IF;

  SELECT * INTO reviewed_suggestion
  FROM public.festival_suggestions AS suggestion
  WHERE suggestion.id = review_festival_suggestion.suggestion_id
  FOR UPDATE;

  IF reviewed_suggestion.id IS NULL THEN
    RAISE EXCEPTION 'This festival suggestion does not exist';
  END IF;

  -- Only the steward linked to the suggestion's community may review it.
  IF NOT (SELECT private.is_community_steward(reviewed_suggestion.community_id::text)) THEN
    RAISE EXCEPTION 'Only the linked community steward can review this suggestion';
  END IF;

  -- A completed suggestion can never be reviewed a second time.
  IF reviewed_suggestion.status <> 'pending'::public.festival_suggestion_status THEN
    RAISE EXCEPTION 'This festival suggestion has already been reviewed';
  END IF;

  IF decision = 'rejected'::public.festival_suggestion_status THEN
    UPDATE public.festival_suggestions AS suggestion
    SET status = 'rejected'::public.festival_suggestion_status,
        reviewed_by = reviewer_id,
        reviewed_at = now()
    WHERE suggestion.id = reviewed_suggestion.id;

    RETURN;
  END IF;

  IF reviewed_suggestion.suggestion_type = 'new_festival'::public.festival_suggestion_type THEN
    INSERT INTO public.festivals (
      community_id,
      name,
      description,
      how_it_is_celebrated,
      event_date,
      season
    ) VALUES (
      reviewed_suggestion.community_id,
      reviewed_suggestion.proposed_name,
      reviewed_suggestion.proposed_description,
      reviewed_suggestion.proposed_how_it_is_celebrated,
      reviewed_suggestion.proposed_event_date,
      reviewed_suggestion.proposed_season
    );
  ELSE
    SELECT * INTO target_festival
    FROM public.festivals AS festival
    WHERE festival.id = reviewed_suggestion.festival_id
    FOR UPDATE;

    IF target_festival.id IS NULL THEN
      RAISE EXCEPTION 'The festival this suggestion edits no longer exists';
    END IF;

    IF target_festival.community_id <> reviewed_suggestion.community_id THEN
      RAISE EXCEPTION 'The suggestion and its festival belong to different communities';
    END IF;

    UPDATE public.festivals AS festival
    SET name = COALESCE(reviewed_suggestion.proposed_name, festival.name),
        description = COALESCE(reviewed_suggestion.proposed_description, festival.description),
        how_it_is_celebrated = COALESCE(
          reviewed_suggestion.proposed_how_it_is_celebrated,
          festival.how_it_is_celebrated
        ),
        event_date = COALESCE(reviewed_suggestion.proposed_event_date, festival.event_date),
        season = COALESCE(reviewed_suggestion.proposed_season, festival.season)
    WHERE festival.id = target_festival.id;
  END IF;

  UPDATE public.festival_suggestions AS suggestion
  SET status = 'approved'::public.festival_suggestion_status,
      reviewed_by = reviewer_id,
      reviewed_at = now()
  WHERE suggestion.id = reviewed_suggestion.id;
END;
$$;

REVOKE ALL ON FUNCTION public.review_festival_suggestion(uuid, public.festival_suggestion_status)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_festival_suggestion(uuid, public.festival_suggestion_status)
  TO authenticated;

COMMIT;
