-- Record when each mission was submitted so stewards see their submissions
-- newest first, matching the review workflow's expectations.

ALTER TABLE public.missions
ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

-- Backfill existing missions so ordering is stable; reviewed missions get
-- their review time as the next best submission timestamp.
UPDATE public.missions
SET created_at = COALESCE(reviewed_at, now())
WHERE created_at = now()
  AND reviewed_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS missions_created_at_idx
  ON public.missions (created_at);
