-- Add the ordinary-user festival suggestion workflow.
--
-- A signed-in `user` account may propose a new festival for a community or an
-- edit to an existing festival's text fields. Suggestions are stored as
-- pending submissions and never change published `festivals` rows directly;
-- applying them is task 4.7's steward review workflow.
--
-- Users cannot change a festival's community assignment or image through a
-- suggestion: new-festival suggestions store only text fields plus a
-- community reference, and edit suggestions store only text proposals for the
-- target festival. An ordinary user still has no INSERT/UPDATE grant on
-- `festivals`, so published content cannot be touched outside steward review.

BEGIN;

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------
CREATE TYPE public.festival_suggestion_type AS ENUM ('new_festival', 'edit');
CREATE TYPE public.festival_suggestion_status AS ENUM ('pending', 'approved', 'rejected');

CREATE TABLE public.festival_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submitter_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  community_id uuid NOT NULL REFERENCES public.communities (id) ON DELETE CASCADE,
  suggestion_type public.festival_suggestion_type NOT NULL,
  -- Target festival for edit suggestions; null for new-festival suggestions.
  festival_id uuid REFERENCES public.festivals (id) ON DELETE CASCADE,
  -- Proposed values. All are text suggestions; images are never proposed.
  proposed_name text NOT NULL,
  proposed_description text NOT NULL,
  proposed_how_it_is_celebrated text NOT NULL,
  -- Exactly one of proposed date or season, like festivals_date_or_season_check.
  proposed_event_date date,
  proposed_season text,
  -- Optional submitter note explaining the suggestion's source or context.
  note text,
  status public.festival_suggestion_status NOT NULL DEFAULT 'pending',
  reviewed_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT festival_suggestions_type_target_check CHECK (
    (suggestion_type = 'new_festival' AND festival_id IS NULL)
    OR (suggestion_type = 'edit' AND festival_id IS NOT NULL)
  ),
  -- Exactly one of the proposed date or season pair must be set.
  CONSTRAINT festival_suggestions_proposed_date_or_season_check CHECK (
    (proposed_event_date IS NOT NULL AND proposed_season IS NULL)
    OR (proposed_event_date IS NULL AND proposed_season IS NOT NULL)
  ),
  CONSTRAINT festival_suggestions_review_check CHECK (
    (status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL)
    OR (status IN ('approved', 'rejected') AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
  )
);

ALTER TABLE public.festival_suggestions ENABLE ROW LEVEL SECURITY;

CREATE INDEX festival_suggestions_community_status_idx
  ON public.festival_suggestions (community_id, status);
CREATE INDEX festival_suggestions_submitter_idx
  ON public.festival_suggestions (submitter_id);

-- ---------------------------------------------------------------------------
-- Grants and policies
-- ---------------------------------------------------------------------------
REVOKE ALL ON TABLE public.festival_suggestions FROM anon, authenticated;

-- Pending suggestions stay private: only the submitter and the linked
-- community's steward can read them. Reviewers are stewards of the
-- suggestion's community, never the wider public.
GRANT SELECT, INSERT, UPDATE ON public.festival_suggestions TO authenticated;

CREATE POLICY festival_suggestions_submitter_read
  ON public.festival_suggestions
  FOR SELECT
  TO authenticated
  USING (submitter_id = (SELECT auth.uid()));

CREATE POLICY festival_suggestions_steward_read
  ON public.festival_suggestions
  FOR SELECT
  TO authenticated
  USING (
    status = 'pending'
    AND (SELECT private.is_community_steward(community_id::text))
  );

-- Only ordinary `user` accounts may submit suggestions, and the row must
-- remain pending with no reviewer metadata. The submitter is always the
-- authenticated account, so ownership cannot be forged.
CREATE POLICY festival_suggestions_user_insert
  ON public.festival_suggestions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    submitter_id = (SELECT auth.uid())
    AND (SELECT private.current_role()) = 'user'::public.user_role
    AND status = 'pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );

-- Submitters may only update their own pending suggestions to withdraw or
-- clarify them; review status and reviewer metadata cannot be self-assigned.
-- (Steward review writes arrive with task 4.7.)
CREATE POLICY festival_suggestions_submitter_update
  ON public.festival_suggestions
  FOR UPDATE
  TO authenticated
  USING (
    submitter_id = (SELECT auth.uid())
    AND status = 'pending'
  )
  WITH CHECK (
    submitter_id = (SELECT auth.uid())
    AND status = 'pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );

COMMIT;
