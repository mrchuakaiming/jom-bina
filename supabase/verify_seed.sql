-- Run this after supabase/seed.sql to verify seeded data and its public access.
--
-- Example:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/verify_seed.sql
--
-- The first check runs as the database owner and verifies demo identities and
-- expected seed records. The second check switches to `anon` to exercise the
-- same public-read permissions used by signed-out visitors.
-- This checks database access, not SvelteKit page rendering. Public routes are
-- introduced by later OpenSpec tasks and still need a browser smoke test.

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
    '30000000-0000-4000-8000-000000000004'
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
  );

  SELECT count(*) INTO mission_count
  FROM public.missions
  WHERE id IN (
    '60000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000002',
    '60000000-0000-4000-8000-000000000003',
    '60000000-0000-4000-8000-000000000004'
  );

  SELECT count(*) INTO account_count
  FROM auth.users
  WHERE id IN (
    '20000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000005'
  );

  SELECT count(*) INTO identity_count
  FROM auth.identities
  WHERE provider = 'email'
    AND user_id IN (
      '20000000-0000-4000-8000-000000000001',
      '20000000-0000-4000-8000-000000000002',
      '20000000-0000-4000-8000-000000000003',
      '20000000-0000-4000-8000-000000000004',
      '20000000-0000-4000-8000-000000000005'
    );

  SELECT count(*) INTO profile_count
  FROM public.user_profiles
  WHERE id IN (
    '20000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000005'
  );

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
    OR festival_count <> 4
    OR product_count <> 4
    OR activity_count <> 4
    OR mission_count <> 4
    OR account_count <> 5
    OR identity_count <> 5
    OR profile_count <> 5
    OR steward_count <> 4 THEN
    RAISE EXCEPTION
      'Seed check failed: communities %, festivals %, products %, activities %, missions %, auth users %, email identities %, profiles %, stewards %',
      community_count,
      festival_count,
      product_count,
      activity_count,
      mission_count,
      account_count,
      identity_count,
      profile_count,
      steward_count;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.user_profiles
    WHERE id = '20000000-0000-4000-8000-000000000001'
      AND role = 'visitor'::public.user_role
      AND community_id IS NULL
  ) THEN
    RAISE EXCEPTION 'Demo visitor profile is missing or incorrectly scoped';
  END IF;

  RAISE NOTICE
    'Seed records verified: 4 communities, 4 festivals, 4 products, 4 activities, 4 missions, 1 visitor, and 4 stewards.';
END;
$$;

SET LOCAL ROLE anon;

DO $$
DECLARE
  community_count integer;
  festival_count integer;
  product_count integer;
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
    '30000000-0000-4000-8000-000000000004'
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
    OR festival_count <> 4
    OR product_count <> 4
    OR activity_count <> 4
    OR mission_count <> 4 THEN
    RAISE EXCEPTION
      'Anonymous public reads failed: communities %, festivals %, products %, activities %, missions %',
      community_count,
      festival_count,
      product_count,
      activity_count,
      mission_count;
  END IF;

  RAISE NOTICE
    'Anonymous public reads verified: 4 communities, 4 festivals, 4 products, 4 activities, and 4 missions.';
END;
$$;

ROLLBACK;
