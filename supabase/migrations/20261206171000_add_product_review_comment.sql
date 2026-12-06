-- Add an optional admin review comment for product approvals/rejections.

ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS review_comment text;
