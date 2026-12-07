-- Recreate the public-images bucket when it is missing.
--
-- Databases reset or rebuilt before the storage schema settled can lose the
-- bucket row while the 20261203145507 migration is recorded as applied, so
-- product and festival images 404. This migration is safe to run on projects
-- where the bucket already exists: the ON CONFLICT keeps the row in sync.

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'public-images',
  'public-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  name = EXCLUDED.name,
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
