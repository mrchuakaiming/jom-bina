CREATE TYPE public.user_role AS ENUM ('visitor', 'steward');

ALTER TABLE public.user_profiles
  DROP CONSTRAINT user_profiles_role_check,
  DROP CONSTRAINT user_profiles_community_scope_check;

ALTER TABLE public.user_profiles
  ALTER COLUMN role DROP DEFAULT;

ALTER TABLE public.user_profiles
  ALTER COLUMN role TYPE public.user_role
  USING role::public.user_role;

ALTER TABLE public.user_profiles
  ALTER COLUMN role SET DEFAULT 'visitor'::public.user_role;

ALTER TABLE public.user_profiles
  ADD CONSTRAINT user_profiles_community_scope_check
  CHECK (
    (role = 'visitor'::public.user_role AND community_id IS NULL)
    OR (role = 'steward'::public.user_role AND community_id IS NOT NULL)
  );

GRANT USAGE ON TYPE public.user_role TO anon, authenticated;

CREATE INDEX communities_state_idx
  ON public.communities (state);

CREATE INDEX communities_cultural_keywords_idx
  ON public.communities USING gin (cultural_keywords);

CREATE INDEX user_profiles_community_id_idx
  ON public.user_profiles (community_id);

CREATE INDEX festivals_event_date_idx
  ON public.festivals (event_date);

CREATE INDEX festivals_community_id_event_date_idx
  ON public.festivals (community_id, event_date);

CREATE INDEX products_category_idx
  ON public.products (category);

CREATE INDEX products_community_id_category_idx
  ON public.products (community_id, category);

CREATE INDEX activities_event_date_idx
  ON public.activities (event_date);

CREATE INDEX activities_community_id_event_date_idx
  ON public.activities (community_id, event_date);

CREATE INDEX activity_joins_user_id_idx
  ON public.activity_joins (user_id);

CREATE INDEX mission_stamps_user_id_idx
  ON public.mission_stamps (user_id);

-- The community UUID is the first object-path segment, allowing Storage writes
-- to be checked against the authenticated steward's linked community.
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

CREATE SCHEMA IF NOT EXISTS private;

REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO authenticated;

-- SECURITY DEFINER lets this policy helper inspect the caller's profile
-- without being blocked by the profile table's owner-only read policy.
CREATE OR REPLACE FUNCTION private.is_community_steward(
  target_community_id text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_profiles AS profile
    WHERE profile.id = (SELECT auth.uid())
      AND profile.role = 'steward'::public.user_role
      AND profile.community_id::text = target_community_id
  );
$$;

CREATE OR REPLACE FUNCTION private.is_visitor()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_profiles AS profile
    WHERE profile.id = (SELECT auth.uid())
      AND profile.role = 'visitor'::public.user_role
  );
$$;

REVOKE ALL ON FUNCTION private.is_community_steward(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_visitor() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_community_steward(text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_visitor() TO authenticated;

REVOKE ALL ON TABLE
  public.communities,
  public.user_profiles,
  public.festivals,
  public.products,
  public.activities,
  public.activity_joins,
  public.missions,
  public.mission_stamps
FROM anon, authenticated;

GRANT SELECT ON
  public.communities,
  public.festivals,
  public.products,
  public.activities,
  public.missions
TO anon, authenticated;

GRANT UPDATE ON public.communities TO authenticated;
GRANT SELECT, INSERT ON public.user_profiles TO authenticated;
GRANT INSERT, UPDATE ON public.festivals, public.products, public.activities TO authenticated;
GRANT SELECT, INSERT ON public.activity_joins, public.mission_stamps TO authenticated;

CREATE POLICY communities_public_read
  ON public.communities
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY communities_steward_update
  ON public.communities
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_community_steward(id::text)))
  WITH CHECK ((SELECT private.is_community_steward(id::text)));

CREATE POLICY user_profiles_owner_read
  ON public.user_profiles
  FOR SELECT
  TO authenticated
  USING (id = (SELECT auth.uid()));

CREATE POLICY user_profiles_owner_visitor_insert
  ON public.user_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    id = (SELECT auth.uid())
    AND role = 'visitor'::public.user_role
    AND community_id IS NULL
  );

CREATE POLICY festivals_public_read
  ON public.festivals
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY festivals_steward_insert
  ON public.festivals
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_community_steward(community_id::text)));

CREATE POLICY festivals_steward_update
  ON public.festivals
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_community_steward(community_id::text)))
  WITH CHECK ((SELECT private.is_community_steward(community_id::text)));

CREATE POLICY products_public_read
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY products_steward_insert
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_community_steward(community_id::text)));

CREATE POLICY products_steward_update
  ON public.products
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_community_steward(community_id::text)))
  WITH CHECK ((SELECT private.is_community_steward(community_id::text)));

CREATE POLICY activities_public_read
  ON public.activities
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY activities_steward_insert
  ON public.activities
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_community_steward(community_id::text)));

CREATE POLICY activities_steward_update
  ON public.activities
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_community_steward(community_id::text)))
  WITH CHECK ((SELECT private.is_community_steward(community_id::text)));

CREATE POLICY activity_joins_owner_read
  ON public.activity_joins
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY activity_joins_visitor_insert
  ON public.activity_joins
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND (SELECT private.is_visitor())
  );

CREATE POLICY missions_public_read
  ON public.missions
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY mission_stamps_owner_read
  ON public.mission_stamps
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY mission_stamps_visitor_insert
  ON public.mission_stamps
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND (SELECT private.is_visitor())
  );

CREATE POLICY public_images_steward_insert
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'public-images'
    AND (SELECT private.is_community_steward((storage.foldername(name))[1]))
  );

CREATE POLICY public_images_steward_update
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'public-images'
    AND (SELECT private.is_community_steward((storage.foldername(name))[1]))
  )
  WITH CHECK (
    bucket_id = 'public-images'
    AND (SELECT private.is_community_steward((storage.foldername(name))[1]))
  );

CREATE POLICY public_images_steward_delete
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'public-images'
    AND (SELECT private.is_community_steward((storage.foldername(name))[1]))
  );
