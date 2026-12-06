-- Add an optional admin review comment for mission approvals/rejections.

ALTER TABLE public.missions
ADD COLUMN IF NOT EXISTS review_comment text;
