-- Steward applications need a statement of connection so admins can make a
-- meaningful approve/reject decision, plus a stored rejection reason so
-- applicants learn what to improve. Review follows the mission approval
-- workflow's reason requirement.

ALTER TABLE public.steward_applications
ADD COLUMN IF NOT EXISTS statement text NOT NULL DEFAULT '';

-- Display-name snapshot captured at submit time; names live in auth metadata,
-- which is not joinable through the API, so the review list stores its own copy.
ALTER TABLE public.steward_applications
ADD COLUMN IF NOT EXISTS applicant_name text NOT NULL DEFAULT '';

ALTER TABLE public.steward_applications
ADD COLUMN IF NOT EXISTS review_comment text;

-- Applications created before this column must not carry empty statements
-- forward as valid submissions; they stay reviewable but show the gap.
ALTER TABLE public.steward_applications
ADD CONSTRAINT steward_applications_statement_check CHECK (length(statement) <= 2000);
