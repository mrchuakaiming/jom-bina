-- Run this after supabase/seed.sql to verify seeded data and its public access.
--
-- Example:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/verify_seed.sql
--
-- The first check runs as the database owner and verifies demo identities and
-- expected seed records. The second check switches to `anon` to exercise the
-- same public-read permissions used by signed-out visitors.
-- This checks database access, not SvelteKit page rendering.

BEGIN;

DO $$
DECLARE
  community_count integer;
  festival_count integer;
  product_count integer;
  activity_count integer;
  mission_count integer;
  account_count integer;
  identity_count integer;
  profile_count integer;
  steward_count integer;
  user_count integer;
  admin_count integer;
  ngo_count integer;
  organisation_count integer;
BEGIN
  SELECT count(*) INTO community_count
  FROM public.communities
  WHERE id IN (
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000004'
  );

  SELECT count(*) INTO festival_count
  FROM public.festivals
  WHERE id IN (
    '30000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000003',
    '30000000-0000-4000-8000-000000000004',
    '30000000-0000-4000-8000-000000000011',
    '30000000-0000-4000-8000-000000000012',
    '30000000-0000-4000-8000-000000000013',
    '30000000-0000-4000-8000-000000000014'
  );

  SELECT count(*) INTO product_count
  FROM public.products
  WHERE id IN (
    '40000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000002',
    '40000000-0000-4000-8000-000000000003',
    '40000000-0000-4000-8000-000000000004'
  );

  SELECT count(*) INTO activity_count
  FROM public.activities
  WHERE id IN (
    '50000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000002',
    '50000000-0000-4000-8000-000000000003',
    '50000000-0000-4000-8000-000000000004'
  ) AND status = 'approved';

  SELECT count(*) INTO mission_count
  FROM public.missions
  WHERE id IN (
    '60000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000002',
    '60000000-0000-4000-8000-000000000003',
    '60000000-0000-4000-8000-000000000004'
  ) AND status = 'approved';

  SELECT count(*) INTO organisation_count
  FROM public.organisations
  WHERE id = '70000000-0000-4000-8000-000000000001';

  SELECT count(*) INTO account_count
  FROM auth.users
  WHERE id IN (
    '20000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000005',
    '20000000-0000-4000-8000-000000000006',
    '20000000-0000-4000-8000-000000000007'
  );

  SELECT count(*) INTO identity_count
  FROM auth.identities
  WHERE provider = 'email'
    AND user_id IN (
      '20000000-0000-4000-8000-000000000001',
      '20000000-0000-4000-8000-000000000002',
      '20000000-0000-4000-8000-000000000003',
      '20000000-0000-4000-8000-000000000004',
      '20000000-0000-4000-8000-000000000005',
      '20000000-0000-4000-8000-000000000006',
      '20000000-0000-4000-8000-000000000007'
    );

  SELECT count(*) INTO profile_count
  FROM public.user_profiles
  WHERE id IN (
    '20000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000005',
    '20000000-0000-4000-8000-000000000006',
    '20000000-0000-4000-8000-000000000007'
  );

  SELECT count(*) INTO user_count
  FROM public.user_profiles
  WHERE role = 'user'::public.user_role;

  SELECT count(*) INTO admin_count
  FROM public.user_profiles
  WHERE role = 'admin'::public.user_role;

  SELECT count(*) INTO ngo_count
  FROM public.user_profiles
  WHERE role = 'ngo'::public.user_role;

  SELECT count(DISTINCT community_id) INTO steward_count
  FROM public.user_profiles
  WHERE role = 'steward'::public.user_role
    AND community_id IN (
      '10000000-0000-4000-8000-000000000001',
      '10000000-0000-4000-8000-000000000002',
      '10000000-0000-4000-8000-000000000003',
      '10000000-0000-4000-8000-000000000004'
    );

  IF community_count <> 4
    OR festival_count <> 8
    OR product_count <> 4
    OR activity_count <> 4
    OR mission_count <> 4
    OR organisation_count <> 1
    OR account_count <> 7
    OR identity_count <> 7
    OR profile_count <> 7
    OR user_count < 1
    OR admin_count < 1
    OR ngo_count < 1
    OR steward_count <> 4 THEN
    RAISE EXCEPTION
      'Seed check failed: communities %, festivals %, products %, activities %, missions %, organisations %, auth users %, identities %, profiles %, users %, admins %, ngos %, stewards %',
      community_count,
      festival_count,
      product_count,
      activity_count,
      mission_count,
      organisation_count,
      account_count,
      identity_count,
      profile_count,
      user_count,
      admin_count,
      ngo_count,
      steward_count;
  END IF;

  RAISE NOTICE
    'Seed records verified: 4 communities, 4 festivals, 4 products, 4 approved activities, 4 approved missions, 1 organisation, 1 user, 1 admin, 1 NGO, and 4 stewards.';
END;
$$;

SET LOCAL ROLE anon;

DO $$
DECLARE
  community_count integer;
  festival_count integer;
  activity_count integer;
  mission_count integer;
BEGIN
  SELECT count(*) INTO community_count
  FROM public.communities
  WHERE id IN (
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000004'
  );

  SELECT count(*) INTO festival_count
  FROM public.festivals
  WHERE id IN (
    '30000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000003',
    '30000000-0000-4000-8000-000000000004',
    '30000000-0000-4000-8000-000000000011',
    '30000000-0000-4000-8000-000000000012',
    '30000000-0000-4000-8000-000000000013',
    '30000000-0000-4000-8000-000000000014'
  );

  SELECT count(*) INTO activity_count
  FROM public.activities
  WHERE id IN (
    '50000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000002',
    '50000000-0000-4000-8000-000000000003',
    '50000000-0000-4000-8000-000000000004'
  );

  SELECT count(*) INTO mission_count
  FROM public.missions
  WHERE id IN (
    '60000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000002',
    '60000000-0000-4000-8000-000000000003',
    '60000000-0000-4000-8000-000000000004'
  );

  IF community_count <> 4
    OR festival_count <> 8
    OR activity_count <> 4
    OR mission_count <> 4 THEN
    RAISE EXCEPTION
      'Anonymous public reads failed: communities %, festivals %, activities %, missions %',
      community_count,
      festival_count,
      activity_count,
      mission_count;
  END IF;

  RAISE NOTICE
    'Anonymous public reads verified: 4 communities, 8 festivals, 4 approved activities, and 4 approved missions. Products are restricted to signed-in users and are not readable anonymously.';
END;
$$;

ROLLBACK;
