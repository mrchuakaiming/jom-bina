-- Fix applying an edit suggestion's date-or-season pair, and its name.
--
-- An edit suggestion stores its proposed fields as either null (unchanged)
-- or a proposed change, and exactly one of the proposed date-or-season pair
-- when either is set. Two parts of the original schema and review function
-- broke that contract:
--
-- 1. The review function applied the date and season columns independently
--    with COALESCE, so a proposal that replaced a dated festival's date with
--    a season (or the reverse) produced a festival with both set — rejected
--    by festivals_date_or_season_check. The whole atomic review failed, the
--    suggestion stayed pending, and every date-to-season or season-to-date
--    edit suggestion could never be approved.
-- 2. The proposed_name column was still NOT NULL, so an edit suggestion
--    that left the name unchanged (for example only proposing a new season)
--    could not be stored at all.
--
-- This migration makes proposed_name nullable for edit suggestions and
-- redefines the pair resolution: when the proposal sets either field, it
-- replaces the stored pair (the proposed field with the other null); when
-- both are null the festival keeps its current pair. The application
-- validation layer already enforces the same rules at submission.

BEGIN;

ALTER TABLE public.festival_suggestions
  ALTER COLUMN proposed_name DROP NOT NULL;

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

    -- The proposed date-or-season pair is atomic: when the proposal sets
    -- either field it replaces the stored pair, and when both are null the
    -- festival keeps its current pair. Applying the columns independently
    -- would leave a dated festival with a season (or the reverse) and be
    -- rejected by festivals_date_or_season_check.
    IF reviewed_suggestion.proposed_event_date IS NULL
       AND reviewed_suggestion.proposed_season IS NULL THEN
      resolved_event_date := target_festival.event_date;
      resolved_season := target_festival.season;
    ELSE
      resolved_event_date := reviewed_suggestion.proposed_event_date;
      resolved_season := reviewed_suggestion.proposed_season;
    END IF;

    UPDATE public.festivals AS festival
    SET name = COALESCE(reviewed_suggestion.proposed_name, festival.name),
        description = COALESCE(reviewed_suggestion.proposed_description, festival.description),
        how_it_is_celebrated = COALESCE(
          reviewed_suggestion.proposed_how_it_is_celebrated,
          festival.how_it_is_celebrated
        ),
        event_date = resolved_event_date,
        season = resolved_season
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
