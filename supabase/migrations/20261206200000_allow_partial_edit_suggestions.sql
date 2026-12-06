-- Allow unchanged fields in an edit suggestion to be stored as null.
--
-- The suggestion design stores an edit suggestion's unchanged fields as null
-- so the steward review applies only the proposed changes: the atomic review
-- function resolves each festival field with COALESCE(proposed, current).
-- Two parts of the original festival_suggestions migration contradicted that
-- design: the text proposal columns were NOT NULL, and the date-or-season
-- check demanded exactly one of the proposed pair on every row. Together they
-- rejected any partial edit suggestion — for example a name-only edit leaves
-- description, celebration, date, and season all null.
--
-- This migration makes the text proposal columns nullable and replaces the
-- date-or-season check with a type-aware rule: a new-festival suggestion
-- still requires exactly one of the proposed pair, while an edit suggestion
-- allows both null (unchanged) or exactly one set (a proposed change). The
-- application validates the same rule before any insert.

BEGIN;

ALTER TABLE public.festival_suggestions
  ALTER COLUMN proposed_description DROP NOT NULL,
  ALTER COLUMN proposed_how_it_is_celebrated DROP NOT NULL;

ALTER TABLE public.festival_suggestions
  DROP CONSTRAINT festival_suggestions_proposed_date_or_season_check;

ALTER TABLE public.festival_suggestions
  ADD CONSTRAINT festival_suggestions_proposed_date_or_season_check CHECK (
    CASE suggestion_type
      WHEN 'new_festival'::public.festival_suggestion_type THEN (
        (proposed_event_date IS NOT NULL AND proposed_season IS NULL)
        OR (proposed_event_date IS NULL AND proposed_season IS NOT NULL)
      )
      WHEN 'edit'::public.festival_suggestion_type THEN (
        (proposed_event_date IS NOT NULL AND proposed_season IS NULL)
        OR (proposed_event_date IS NULL AND proposed_season IS NOT NULL)
        OR (proposed_event_date IS NULL AND proposed_season IS NULL)
      )
    END
  );

COMMIT;
