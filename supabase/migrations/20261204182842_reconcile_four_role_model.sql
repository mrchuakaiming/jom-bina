-- Reconcile the schema for the four-role model defined in the updated proposal/specs.
-- This migration adds organisation/application/verification structures and updates
-- roles, constraints, and access policies. It is additive to earlier migrations.

BEGIN;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
CREATE TYPE public.application_status AS ENUM ('pending', 'approved', 'rejected');

-- Replace the old two-role enum. Existing policies/functions are dropped below
-- before the type is recreated, then recreated with the new role model.
DROP POLICY IF EXISTS communities_steward_update ON public.communities;
DROP POLICY IF EXISTS user_profiles_owner_visitor_insert ON public.user_profiles;
DROP POLICY IF EXISTS festivals_steward_insert ON public.festivals;
DROP POLICY IF EXISTS festivals_steward_update ON public.festivals;
DROP POLICY IF EXISTS products_steward_insert ON public.products;
DROP POLICY IF EXISTS products_steward_update ON public.products;
DROP POLICY IF EXISTS activities_steward_insert ON public.activities;
DROP POLICY IF EXISTS activities_steward_update ON public.activities;
DROP POLICY IF EXISTS activity_joins_visitor_insert ON public.activity_joins;
DROP POLICY IF EXISTS mission_stamps_visitor_insert ON public.mission_stamps;
DROP POLICY IF EXISTS public_images_steward_insert ON storage.objects;
DROP POLICY IF EXISTS public_images_steward_update ON storage.objects;
DROP POLICY IF EXISTS public_images_steward_delete ON storage.objects;

DROP FUNCTION IF EXISTS private.is_community_steward(text);
DROP FUNCTION IF EXISTS private.is_visitor();

ALTER TABLE public.user_profiles DROP CONSTRAINT IF EXISTS user_profiles_community_scope_check;
ALTER TABLE public.user_profiles ALTER COLUMN role DROP DEFAULT;
ALTER TYPE public.user_role RENAME TO user_role_old;

CREATE TYPE public.user_role AS ENUM ('user', 'steward', 'ngo', 'admin');

ALTER TABLE public.user_profiles
  ALTER COLUMN role TYPE public.user_role
  USING (
    CASE
      WHEN role::text = 'visitor' THEN 'user'
      ELSE role::text
    END
  )::public.user_role;

DROP TYPE public.user_role_old;

ALTER TABLE public.user_profiles
  ALTER COLUMN role SET DEFAULT 'user'::public.user_role;

-- ---------------------------------------------------------------------------
-- Organisations (NGO account scope)
-- ---------------------------------------------------------------------------
CREATE TABLE public.organisations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  contact_email text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.organisations ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- User profiles: organisation scope + personal QR token
-- ---------------------------------------------------------------------------
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS organisation_id uuid REFERENCES public.organisations (id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS qr_token uuid NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'user_profiles_qr_token_key'
  ) THEN
    ALTER TABLE public.user_profiles ADD CONSTRAINT user_profiles_qr_token_key UNIQUE (qr_token);
  END IF;
END $$;

ALTER TABLE public.user_profiles
  ADD CONSTRAINT user_profiles_scope_check
  CHECK (
    (role = 'user'::public.user_role AND community_id IS NULL AND organisation_id IS NULL)
    OR (role = 'steward'::public.user_role AND community_id IS NOT NULL AND organisation_id IS NULL)
    OR (role = 'ngo'::public.user_role AND community_id IS NULL AND organisation_id IS NOT NULL)
    OR (role = 'admin'::public.user_role AND community_id IS NULL AND organisation_id IS NULL)
  );

CREATE INDEX IF NOT EXISTS user_profiles_organisation_id_idx
  ON public.user_profiles (organisation_id);

CREATE INDEX IF NOT EXISTS user_profiles_qr_token_idx
  ON public.user_profiles (qr_token);

-- ---------------------------------------------------------------------------
-- Applications
-- ---------------------------------------------------------------------------
CREATE TABLE public.steward_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  community_id uuid NOT NULL REFERENCES public.communities (id) ON DELETE RESTRICT,
  status public.application_status NOT NULL DEFAULT 'pending',
  reviewed_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT steward_applications_review_check CHECK (
    (status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL)
    OR (status IN ('approved', 'rejected') AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
  )
);

CREATE TABLE public.ngo_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  applicant_user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  organisation_name text NOT NULL,
  organisation_description text,
  contact_email text,
  status public.application_status NOT NULL DEFAULT 'pending',
  organisation_id uuid REFERENCES public.organisations (id) ON DELETE SET NULL,
  reviewed_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ngo_applications_review_check CHECK (
    (status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL)
    OR (status IN ('approved', 'rejected') AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS steward_applications_user_id_idx ON public.steward_applications (user_id);
CREATE INDEX IF NOT EXISTS steward_applications_status_idx ON public.steward_applications (status);
CREATE INDEX IF NOT EXISTS ngo_applications_applicant_user_id_idx ON public.ngo_applications (applicant_user_id);
CREATE INDEX IF NOT EXISTS ngo_applications_status_idx ON public.ngo_applications (status);

ALTER TABLE public.steward_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ngo_applications ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- Missions: community ownership + admin verification
-- ---------------------------------------------------------------------------
ALTER TABLE public.missions
  ADD COLUMN IF NOT EXISTS community_id uuid REFERENCES public.communities (id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS status public.application_status NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;

CREATE INDEX IF NOT EXISTS missions_community_id_idx ON public.missions (community_id);
CREATE INDEX IF NOT EXISTS missions_status_idx ON public.missions (status);

-- ---------------------------------------------------------------------------
-- Mission stamps: steward-awarded verification
-- ---------------------------------------------------------------------------
ALTER TABLE public.mission_stamps
  ADD COLUMN IF NOT EXISTS awarded_by uuid REFERENCES auth.users (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS mission_stamps_awarded_by_idx ON public.mission_stamps (awarded_by);

-- ---------------------------------------------------------------------------
-- Activities / donation drives: NGO ownership + admin verification
-- ---------------------------------------------------------------------------
ALTER TABLE public.activities
  ADD COLUMN IF NOT EXISTS organisation_id uuid REFERENCES public.organisations (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS status public.application_status NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;

CREATE INDEX IF NOT EXISTS activities_organisation_id_idx ON public.activities (organisation_id);
CREATE INDEX IF NOT EXISTS activities_status_idx ON public.activities (status);

-- ---------------------------------------------------------------------------
-- Helper functions (SECURITY DEFINER, fixed search_path)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.current_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT profile.role
  FROM public.user_profiles AS profile
  WHERE profile.id = (SELECT auth.uid())
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT (SELECT private.current_role()) = 'admin'::public.user_role;
$$;

CREATE OR REPLACE FUNCTION private.is_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT (SELECT private.current_role()) = 'user'::public.user_role;
$$;

CREATE OR REPLACE FUNCTION private.is_community_steward(target_community_id text)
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

CREATE OR REPLACE FUNCTION private.is_organisation_member(target_organisation_id text)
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
      AND profile.role = 'ngo'::public.user_role
      AND profile.organisation_id::text = target_organisation_id
  );
$$;

-- Resolve a user's QR token for steward mission verification without exposing
-- all profile rows to stewards.
CREATE OR REPLACE FUNCTION private.resolve_passport_qr(target_qr_token uuid)
RETURNS TABLE (user_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT profile.id
  FROM public.user_profiles AS profile
  WHERE profile.qr_token = target_qr_token
    AND (SELECT private.current_role()) = 'steward'::public.user_role
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION private.current_role() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_user() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_community_steward(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_organisation_member(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.resolve_passport_qr(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.current_role() TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_user() TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_community_steward(text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_organisation_member(text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.resolve_passport_qr(uuid) TO authenticated;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
REVOKE ALL ON TABLE public.organisations, public.steward_applications, public.ngo_applications
FROM anon, authenticated;

GRANT SELECT ON public.organisations TO anon, authenticated;
GRANT SELECT, INSERT ON public.steward_applications, public.ngo_applications TO authenticated;
GRANT UPDATE ON public.steward_applications, public.ngo_applications TO authenticated;
GRANT INSERT, UPDATE ON public.organisations TO authenticated;
GRANT UPDATE ON public.user_profiles TO authenticated;
GRANT INSERT, UPDATE ON public.missions TO authenticated;
GRANT UPDATE ON public.activities TO authenticated;

-- Make existing demo missions/drives visible after status columns are added.
UPDATE public.missions
SET status = 'approved'
WHERE status = 'pending' AND reviewed_by IS NULL AND created_by IS NULL;

UPDATE public.activities
SET status = 'approved'
WHERE status = 'pending' AND reviewed_by IS NULL AND created_by IS NULL;

-- ---------------------------------------------------------------------------
-- RLS policies (four-role model)
-- ---------------------------------------------------------------------------
-- user_profiles
CREATE POLICY user_profiles_owner_insert
  ON public.user_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    id = (SELECT auth.uid())
    AND role = 'user'::public.user_role
    AND community_id IS NULL
    AND organisation_id IS NULL
  );

CREATE POLICY user_profiles_admin_read
  ON public.user_profiles
  FOR SELECT
  TO authenticated
  USING ((SELECT private.is_admin()));

CREATE POLICY user_profiles_admin_update
  ON public.user_profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

-- organisations
CREATE POLICY organisations_public_read
  ON public.organisations
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY organisations_admin_insert
  ON public.organisations
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY organisations_admin_update
  ON public.organisations
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

-- steward applications
CREATE POLICY steward_applications_owner_read
  ON public.steward_applications
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT private.is_admin()));

CREATE POLICY steward_applications_user_insert
  ON public.steward_applications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND (SELECT private.is_user())
    AND status = 'pending'
  );

CREATE POLICY steward_applications_admin_update
  ON public.steward_applications
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

-- NGO applications
CREATE POLICY ngo_applications_owner_read
  ON public.ngo_applications
  FOR SELECT
  TO authenticated
  USING (applicant_user_id = (SELECT auth.uid()) OR (SELECT private.is_admin()));

CREATE POLICY ngo_applications_user_insert
  ON public.ngo_applications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    applicant_user_id = (SELECT auth.uid())
    AND status = 'pending'
  );

CREATE POLICY ngo_applications_admin_update
  ON public.ngo_applications
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

-- community content (steward-owned)
CREATE POLICY communities_steward_update
  ON public.communities
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_community_steward(id::text)))
  WITH CHECK ((SELECT private.is_community_steward(id::text)));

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

-- missions: public reads published only; steward creates; admin verifies
DROP POLICY IF EXISTS missions_public_read ON public.missions;
CREATE POLICY missions_public_read
  ON public.missions
  FOR SELECT
  TO anon, authenticated
  USING (status = 'approved');

CREATE POLICY missions_steward_read
  ON public.missions
  FOR SELECT
  TO authenticated
  USING (
    (SELECT private.is_community_steward(community_id::text))
    OR (SELECT private.is_admin())
  );

CREATE POLICY missions_steward_insert
  ON public.missions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT private.is_community_steward(community_id::text))
    AND status = 'pending'
  );

CREATE POLICY missions_admin_update
  ON public.missions
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

-- mission stamps: user reads own; steward awards for published mission
CREATE POLICY mission_stamps_steward_insert
  ON public.mission_stamps
  FOR INSERT
  TO authenticated
  WITH CHECK (
    awarded_by = (SELECT auth.uid())
    AND (SELECT private.current_role()) = 'steward'::public.user_role
    AND EXISTS (
      SELECT 1
      FROM public.missions AS mission
      WHERE mission.id = mission_id
        AND mission.status = 'approved'
    )
  );

-- activities / donation drives: public reads published; NGO owns; admin verifies
DROP POLICY IF EXISTS activities_public_read ON public.activities;
CREATE POLICY activities_public_read
  ON public.activities
  FOR SELECT
  TO anon, authenticated
  USING (status = 'approved');

CREATE POLICY activities_owner_read
  ON public.activities
  FOR SELECT
  TO authenticated
  USING (
    (organisation_id IS NOT NULL AND (SELECT private.is_organisation_member(organisation_id::text)))
    OR (SELECT private.is_admin())
  );

CREATE POLICY activities_ngo_insert
  ON public.activities
  FOR INSERT
  TO authenticated
  WITH CHECK (
    organisation_id IS NOT NULL
    AND (SELECT private.is_organisation_member(organisation_id::text))
    AND status = 'pending'
  );

CREATE POLICY activities_ngo_update
  ON public.activities
  FOR UPDATE
  TO authenticated
  USING (
    organisation_id IS NOT NULL
    AND (SELECT private.is_organisation_member(organisation_id::text))
  )
  WITH CHECK (
    organisation_id IS NOT NULL
    AND (SELECT private.is_organisation_member(organisation_id::text))
  );

CREATE POLICY activities_admin_update
  ON public.activities
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

-- activity joins: signed-in individual users and stewards join published drives
CREATE POLICY activity_joins_user_insert
  ON public.activity_joins
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND (SELECT private.current_role()) IN ('user'::public.user_role, 'steward'::public.user_role)
    AND EXISTS (
      SELECT 1
      FROM public.activities AS activity
      WHERE activity.id = activity_id
        AND activity.status = 'approved'
    )
  );

-- storage: stewards manage community image paths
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

COMMIT;
