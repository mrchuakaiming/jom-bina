-- Jom Bina demo seed data.
--
-- Run after applying every migration in Supabase SQL Editor or with a
-- database-owner connection string:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/seed.sql
--
-- LOCAL/DEMO USE ONLY: never apply these shared credentials to production.
-- DEMO-ONLY credentials (all demo accounts share this password):
--   Password: JomBinaDemo2026!
--   User:     demo.user@jom-bina.test
--   Admin:    demo.admin@jom-bina.test
--   NGO:      demo.ngo@jom-bina.test
--   Stewards: steward.mahmeri@jom-bina.test
--             steward.semai@jom-bina.test
--             steward.temuan@jom-bina.test
--             steward.jakun@jom-bina.test
--
-- These accounts and records are sample data, not real community contacts,
-- offers, donation campaigns, or confirmed event notices. Product listings
-- describe traditional craft types for the demo and do not identify real
-- makers or offer items for sale; confirm cultural descriptions, dates,
-- permissions, and visit arrangements with the relevant community
-- representatives before publishing them publicly.
-- The four 2026 festival entries reference real reported celebrations
-- (Hari Moyang, Hari Genggulang, Aik Muyang, and PHOAS 2026); their dates
-- follow public media reporting and still require community confirmation.
-- `image_path` stays NULL until community-approved images are supplied; page
-- implementations should show a neutral placeholder instead of stock imagery.
-- Supabase provides pgcrypto in the `extensions` schema for password hashing.

INSERT INTO public.organisations (
  id,
  name,
  slug,
  description,
  contact_email
)
VALUES (
  '70000000-0000-4000-8000-000000000001',
  'Jom Bina Demo NGO',
  'jom-bina-demo-ngo',
  'Illustrative NGO organisation used for local demo donation drives.',
  'demo.ngo@jom-bina.test'
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  description = EXCLUDED.description,
  contact_email = EXCLUDED.contact_email;

INSERT INTO public.communities (
  id,
  name,
  slug,
  state,
  short_description,
  description,
  language,
  location,
  cultural_notes,
  contact_visit_guidance,
  cultural_keywords,
  image_path
)
VALUES
  (
    '10000000-0000-4000-8000-000000000001',
    'Mah Meri',
    'mah-meri',
    'Selangor',
    'Discover the Mah Meri community of Sungai Bumbun on Pulau Carey.',
    'The Mah Meri are one of the Orang Asli communities of Selangor. This sample profile highlights the community’s presence at Sungai Bumbun on Pulau Carey and provides a starting point for learning about its living heritage. The profile is a demo record and should be reviewed by community representatives.',
    'Mah Meri (Besisi)',
    'Kampung Sungai Bumbun, Pulau Carey, Kuala Langat, Selangor',
    'The Mah Meri Cultural Village in Sungai Bumbun presents crafts including masks and carved figures, and shares information about Hari Moyang. Do not treat this profile as permission to photograph, reproduce, or participate in cultural practices.',
    'Contact the Mah Meri Cultural Village or the relevant community representative before planning a visit. Respect local guidance, consent, photography rules, and any restrictions on ceremonies or private spaces.',
    ARRAY['Mah Meri', 'Pulau Carey', 'wood carving', 'craft', 'Hari Moyang'],
    NULL
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'Semai',
    'semai',
    'Perak',
    'Learn about Semai communities in the Titiwangsa range, including Pos Dipang.',
    'The Semai are a Senoi Orang Asli community found across parts of the Titiwangsa range in Perak and Pahang. This sample profile uses Pos Dipang, Sahom, Kampar as a geographic reference point for a community arts and learning listing. It is illustrative and is not an official community profile.',
    'Semai',
    'Pos Dipang, Sahom, Kampar, Perak',
    'JAKOA documents Semai cultural groups and performance traditions. This demo profile intentionally avoids presenting any particular song, dance, knowledge, or ceremony as open to visitors without the community’s permission.',
    'Arrange any visit or programme through the relevant community representative and follow their direction on access, consent, photography, and appropriate participation.',
    ARRAY['Semai', 'Senoi', 'Perak', 'Sahom', 'community arts'],
    NULL
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    'Temuan',
    'temuan',
    'Selangor',
    'Explore a sample directory profile for the Temuan community in Selangor.',
    'The Temuan are part of the Melayu Proto grouping of Orang Asli communities and live in several states, including Selangor. This demo entry uses Selangor as a broad regional reference; the specific village should be supplied by a local community representative. It is not intended to represent every Temuan community or replace community-authored information.',
    'Temuan',
    'Selangor (specific village to be confirmed)',
    'This sample profile is a respectful introduction only. Specific customs, stories, knowledge, and community priorities should be supplied or approved by Temuan representatives rather than inferred from a general directory entry.',
    'Contact the relevant village leadership or community organisation before visiting. Ask for permission before taking photographs, recording stories, or sharing community-supplied material.',
    ARRAY['Temuan', 'Selangor', 'Melayu Proto'],
    NULL
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    'Jakun',
    'jakun',
    'Pahang',
    'Discover a sample profile for Jakun communities in the southern peninsula.',
    'The Jakun are one of the Orang Asli communities in the Melayu Proto grouping and are associated with the southern part of Peninsular Malaysia. This demo profile uses Pahang as a broad location and is intended to be refined with locally approved information.',
    'Jakun',
    'Southern Pahang',
    'The profile is an introductory demo record. It does not describe restricted knowledge or imply that cultural activities, places, or resources are open to the public.',
    'Coordinate with the relevant community representative before planning a visit or requesting an activity. Follow local guidance about access, consent, and the sharing of photographs or cultural material.',
    ARRAY['Jakun', 'Pahang', 'Melayu Proto', 'southern peninsula'],
    NULL
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  state = EXCLUDED.state,
  short_description = EXCLUDED.short_description,
  description = EXCLUDED.description,
  language = EXCLUDED.language,
  location = EXCLUDED.location,
  cultural_notes = EXCLUDED.cultural_notes,
  contact_visit_guidance = EXCLUDED.contact_visit_guidance,
  cultural_keywords = EXCLUDED.cultural_keywords,
  image_path = EXCLUDED.image_path;

-- Create confirmed demo email/password accounts. The password is hashed by
-- PostgreSQL and is never stored as plain text in auth.users.
WITH demo_accounts (
  id,
  email,
  display_name,
  role,
  community_id,
  organisation_id
) AS (
  VALUES
    (
      '20000000-0000-4000-8000-000000000001'::uuid,
      'demo.user@jom-bina.test',
      'Jom Bina Demo User',
      'user'::public.user_role,
      NULL::uuid,
      NULL::uuid
    ),
    (
      '20000000-0000-4000-8000-000000000006'::uuid,
      'demo.admin@jom-bina.test',
      'Jom Bina Demo Admin',
      'admin'::public.user_role,
      NULL::uuid,
      NULL::uuid
    ),
    (
      '20000000-0000-4000-8000-000000000007'::uuid,
      'demo.ngo@jom-bina.test',
      'Jom Bina Demo NGO',
      'ngo'::public.user_role,
      NULL::uuid,
      '70000000-0000-4000-8000-000000000001'::uuid
    ),
    (
      '20000000-0000-4000-8000-000000000002'::uuid,
      'steward.mahmeri@jom-bina.test',
      'Mah Meri Demo Steward',
      'steward'::public.user_role,
      '10000000-0000-4000-8000-000000000001'::uuid,
      NULL::uuid
    ),
    (
      '20000000-0000-4000-8000-000000000003'::uuid,
      'steward.semai@jom-bina.test',
      'Semai Demo Steward',
      'steward'::public.user_role,
      '10000000-0000-4000-8000-000000000002'::uuid,
      NULL::uuid
    ),
    (
      '20000000-0000-4000-8000-000000000004'::uuid,
      'steward.temuan@jom-bina.test',
      'Temuan Demo Steward',
      'steward'::public.user_role,
      '10000000-0000-4000-8000-000000000003'::uuid,
      NULL::uuid
    ),
    (
      '20000000-0000-4000-8000-000000000005'::uuid,
      'steward.jakun@jom-bina.test',
      'Jakun Demo Steward',
      'steward'::public.user_role,
      '10000000-0000-4000-8000-000000000004'::uuid,
      NULL::uuid
    )
), inserted_users AS (
  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    recovery_token,
    email_change,
    email_change_token_current,
    email_change_token_new,
    is_sso_user,
    is_anonymous
  )
  SELECT
    '00000000-0000-0000-0000-000000000000'::uuid,
    demo_accounts.id,
    'authenticated',
    'authenticated',
    demo_accounts.email,
    extensions.crypt('JomBinaDemo2026!', extensions.gen_salt('bf')),
    now(),
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
    jsonb_build_object('display_name', demo_accounts.display_name),
    now(),
    now(),
    -- Supabase Auth's Go client scans these token columns as non-null strings
    -- for confirmed accounts; empty strings keep seeded sign-in working.
    ''::character varying,
    ''::character varying,
    ''::character varying,
    ''::character varying,
    ''::character varying,
    false,
    false
  FROM demo_accounts
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    encrypted_password = EXCLUDED.encrypted_password,
    email_confirmed_at = EXCLUDED.email_confirmed_at,
    raw_app_meta_data = EXCLUDED.raw_app_meta_data,
    raw_user_meta_data = EXCLUDED.raw_user_meta_data,
    confirmation_token = EXCLUDED.confirmation_token,
    recovery_token = EXCLUDED.recovery_token,
    email_change = EXCLUDED.email_change,
    email_change_token_current = EXCLUDED.email_change_token_current,
    email_change_token_new = EXCLUDED.email_change_token_new,
    updated_at = EXCLUDED.updated_at
  RETURNING id, email
)
INSERT INTO auth.identities (
  provider_id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
)
SELECT
  inserted_users.id::text,
  inserted_users.id,
  jsonb_build_object(
    'sub', inserted_users.id::text,
    'email', inserted_users.email,
    'email_verified', true
  ),
  'email',
  NULL,
  now(),
  now()
FROM inserted_users
ON CONFLICT (provider_id, provider) DO UPDATE SET
  user_id = EXCLUDED.user_id,
  identity_data = EXCLUDED.identity_data,
  updated_at = EXCLUDED.updated_at;

INSERT INTO public.user_profiles (id, role, community_id, organisation_id)
VALUES
  ('20000000-0000-4000-8000-000000000001', 'user', NULL, NULL),
  ('20000000-0000-4000-8000-000000000006', 'admin', NULL, NULL),
  ('20000000-0000-4000-8000-000000000007', 'ngo', NULL, '70000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000002', 'steward', '10000000-0000-4000-8000-000000000001', NULL),
  ('20000000-0000-4000-8000-000000000003', 'steward', '10000000-0000-4000-8000-000000000002', NULL),
  ('20000000-0000-4000-8000-000000000004', 'steward', '10000000-0000-4000-8000-000000000003', NULL),
  ('20000000-0000-4000-8000-000000000005', 'steward', '10000000-0000-4000-8000-000000000004', NULL)
ON CONFLICT (id) DO UPDATE SET
  role = EXCLUDED.role,
  community_id = EXCLUDED.community_id,
  organisation_id = EXCLUDED.organisation_id;

INSERT INTO public.festivals (
  id,
  community_id,
  name,
  event_date,
  season,
  description,
  how_it_is_celebrated,
  image_path
)
VALUES
  (
    '30000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'Hari Moyang (sample listing)',
    NULL,
    'Around March–April; confirm the annual date with organisers',
    'Hari Moyang is associated with the Mah Meri community. This sample calendar record is provided for discovery only; dates and any public programme must be confirmed directly with the community and its authorised organisers.',
    'The format and access arrangements are determined by the community. This listing does not describe private practices or invite visitors to ceremonies. Contact the Mah Meri Cultural Village or a community representative for approved public information.',
    NULL
  ),
  (
    '30000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000002',
    'Semai Community Arts Gathering (demo)',
    '2027-05-22',
    NULL,
    'Illustrative calendar entry for a possible community-led arts gathering. This is not a confirmed event announcement, and the date is sample data only.',
    'Any programme, performance, and visitor participation would be set by the community organisers. Confirm whether the event is taking place and what is open to the public before making plans.',
    NULL
  ),
  (
    '30000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000003',
    'Temuan Heritage Sharing Day (demo)',
    '2027-08-14',
    NULL,
    'Illustrative calendar entry for a community-led heritage sharing day. The title, date, and programme are fictional demo content and are not a public invitation.',
    'The community would decide which information or activities, if any, are suitable to share with visitors. Confirm details and obtain permission from the organisers before attending.',
    NULL
  ),
  (
    '30000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000004',
    'Jakun Community Heritage Day (demo)',
    '2027-10-09',
    NULL,
    'Illustrative calendar entry for a community learning and heritage programme. The date and event are sample data only and have not been announced by a real organiser.',
    'Any programme content and visitor access would require approval from the relevant community representatives. Do not assume that cultural knowledge or activities are open for recording or participation.',
    NULL
  ),
  (
    '30000000-0000-4000-8000-000000000011',
    '10000000-0000-4000-8000-000000000001',
    'Hari Moyang (Pulau Carey, 2026)',
    '2026-03-19',
    NULL,
    'Hari Moyang is the Mah Meri ancestral-spirit festival held on Pulau Carey (Carey Island), Selangor. The 2026 celebration was held on 19 March 2026, reported by media covering the event, including a thanksgiving ritual attended by the community and guests. Contact the Mah Meri Cultural Village or a community representative for confirmed dates and public access arrangements before visiting.',
    'The community prepares sesajen (offerings), and dancers wearing carved moyang masks perform the Main Jo-oh dance to honour ancestral spirits. Ceremonial food is shared, and village elders lead the thanksgiving rituals. Access to rituals and photography requires community permission; treat the ceremony as a community occasion rather than a public spectacle.',
    NULL
  ),
  (
    '30000000-0000-4000-8000-000000000012',
    '10000000-0000-4000-8000-000000000002',
    'Hari Genggulang (Semai new year)',
    NULL,
    'Year-end through the new-year period, typically late December to February; the date varies by village — confirm with the community',
    'Hari Genggulang is a traditional Semai celebration marking the year-end and new year, practised in Semai villages in Perak such as in the Batang Padang and Jelai areas. Exact dates are set village by village, so confirm with local community representatives before making plans.',
    'Villages gather for communal feasting, traditional games, and ceremonies expressing gratitude and renewal for the coming year. Celebrations are internal community occasions; arrange any visit through community leaders.',
    NULL
  ),
  (
    '30000000-0000-4000-8000-000000000013',
    '10000000-0000-4000-8000-000000000003',
    'Aik Muyang (Kampung Pulau Kempas, 2026)',
    '2026-12-29',
    NULL,
    'Aik Muyang is the Temuan thanksgiving celebration for the spirits of the land and ancestors, held annually on 29 and 30 December at Kampung Pulau Kempas near Banting, Selangor. The 2026 celebration is expected on 29-30 December 2026; confirm with community representatives before visiting.',
    'The community prepares offerings, performs traditional dances, and holds communal feasting over the two-day celebration. Like other Orang Asli ceremonies, it is a community-led occasion; visitors need community permission and should not assume rituals are open to the public or to photography.',
    NULL
  ),
  (
    '30000000-0000-4000-8000-000000000014',
    '10000000-0000-4000-8000-000000000004',
    'Perayaan Hari Orang Asal Sedunia (PHOAS) 2026',
    '2026-08-14',
    NULL,
    'Perayaan Hari Orang Asal Sedunia (World Indigenous Peoples Day celebration) 2026 was hosted by the Jakun community at Kampung Selingkong near Pekan, Pahang, from 14 to 15 August 2026, organised with Persatuan Suku Jakun Pahang and joined by neighbouring communities. Contact the organisers or community representatives for any follow-up events.',
    'The two-day gathering featured traditional Jakun performances, communal feasting, and cultural exchanges with visiting Orang Asli communities and guests. The 2026 event drew hundreds of participants; future editions are organised by the community association and announced locally.',
    NULL
  )
ON CONFLICT (id) DO UPDATE SET
  community_id = EXCLUDED.community_id,
  name = EXCLUDED.name,
  event_date = EXCLUDED.event_date,
  season = EXCLUDED.season,
  description = EXCLUDED.description,
  how_it_is_celebrated = EXCLUDED.how_it_is_celebrated,
  image_path = EXCLUDED.image_path;

INSERT INTO public.products (
  id,
  community_id,
  name,
  description,
  community_story,
  category,
  price_label,
  image_path,
  approval_status
)
VALUES
  (
    '40000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'Traditional Wooden Mask',
    'A hand-carved wooden mask inspired by Mah Meri carving tradition. Each piece represents a moyang, an ancestral spirit.',
    'The Mah Meri are an Orang Asli group associated with Carey Island, and their carvings, known as moyang, represent ancestral spirits. Carved masks are worn by dancers in the Main Jo-oh dance at the annual Hari Moyang festival on Pulau Carey. Each mask carries stories passed down through the community.',
    'Traditional Art',
    'RM180',
    '10000000-0000-4000-8000-000000000001/mah-meri-mask.png',
    'approved'
  ),
  (
    '40000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000002',
    'Handwoven Pandanus Mat',
    'A traditionally woven mat made from pandanus strips. Its woven patterns and texture make it suitable for household use or decoration.',
    'The Semai live mainly in Pahang and Perak, in uplands on both sides of the Main Range. Mat plaiting is usually done by women, and the rarest lattice-style mats (kerawang) are made by only a few weavers from the Jah Het and Semai. The Semai have deep knowledge of forest plants, including the rattan they use for basketry and other items.',
    'Home Decor',
    'RM65',
    '10000000-0000-4000-8000-000000000002/semai-mat.png',
    'approved'
  ),
  (
    '40000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000003',
    'Traditional Woven Betel Box',
    'A decorative lidded container made from processed and dyed pandanus strips. It features geometric weaving patterns and can be used for small personal items.',
    'The Temuan live mainly in Selangor, Negeri Sembilan and Melaka, and only women weave the processed pandanus leaves. The anyam gila ("mad weave") hex-weave technique is rare and is practised by only a handful of artisans. Betel boxes in this technique are woven only by senior weavers. Pouches and boxes like this were traditionally used to hold betel quid or tobacco.',
    'Handicrafts',
    'RM75',
    NULL,
    'approved'
  ),
  (
    '40000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000004',
    'Traditional Mengkuang Basket',
    'A handwoven basket made from mengkuang (pandanus) leaves. Suitable for storing household items, carrying belongings or as a decorative piece.',
    'The Jakun are an Orang Asli people living mainly in Johor and Pahang. Pandanus weaving is a traditional craft in Jakun communities. Pandanus weaving is generally a supplementary source of income there, alongside other livelihoods. Buying a basket supports artisans who keep these skills alive.',
    'Handicrafts',
    'RM45',
    '10000000-0000-4000-8000-000000000004/jakun-basket.png',
    'approved'
  )
ON CONFLICT (id) DO UPDATE SET
  community_id = EXCLUDED.community_id,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  community_story = EXCLUDED.community_story,
  category = EXCLUDED.category,
  price_label = EXCLUDED.price_label,
  image_path = EXCLUDED.image_path,
  approval_status = EXCLUDED.approval_status;

INSERT INTO public.activities (
  id,
  community_id,
  organisation_id,
  title,
  organizer,
  summary,
  goal,
  impact_explanation,
  joining_instructions,
  event_date,
  location,
  status,
  created_by,
  reviewed_by,
  reviewed_at
)
VALUES
  (
    '50000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '70000000-0000-4000-8000-000000000001',
    'Community-led Craft Documentation Fund (demo)',
    'Jom Bina Demo NGO',
    'A sample drive showing how a community-led craft documentation activity could be presented.',
    'Illustrative goal: support community-approved documentation materials and equipment.',
    'Any real project should be planned and controlled by the community. This demo record does not collect money or represent an active fundraiser.',
    'Demo only. Do not send money through this page. Contact an authorised community organisation for information about any real initiative.',
    '2027-04-17',
    'Sungai Bumbun, Pulau Carey, Selangor (sample location; confirm before visiting)',
    'approved',
    '20000000-0000-4000-8000-000000000007',
    '20000000-0000-4000-8000-000000000006',
    now()
  ),
  (
    '50000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000002',
    '70000000-0000-4000-8000-000000000001',
    'Community Nursery Support Drive (demo)',
    'Jom Bina Demo NGO',
    'A sample activity card for a community-led nursery or environmental learning initiative.',
    'Illustrative goal: provide approved nursery supplies and learning materials.',
    'A real project would define its needs and environmental priorities with the community. This entry is sample content only and is not soliciting donations.',
    'Demo only. No donation is collected on this website. Confirm any real activity with its authorised organiser.',
    '2027-06-12',
    'Pos Dipang area, Perak (sample location; confirm with organiser)',
    'approved',
    '20000000-0000-4000-8000-000000000007',
    '20000000-0000-4000-8000-000000000006',
    now()
  ),
  (
    '50000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000003',
    '70000000-0000-4000-8000-000000000001',
    'Temuan Language Learning Resources Drive (demo)',
    'Jom Bina Demo NGO',
    'A sample activity card for preparing community-approved language learning resources.',
    'Illustrative goal: prepare and maintain learning materials approved by Temuan language contributors.',
    'Language resources should be created and shared under the direction of their contributors. This demo activity does not represent an existing campaign.',
    'Demo only. No donation is collected on this website. Ask the relevant community organisation about any approved public programme.',
    '2027-09-11',
    'Selangor (sample location; confirm with organiser)',
    'approved',
    '20000000-0000-4000-8000-000000000007',
    '20000000-0000-4000-8000-000000000006',
    now()
  ),
  (
    '50000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000004',
    '70000000-0000-4000-8000-000000000001',
    'Jakun Community Learning Materials Drive (demo)',
    'Jom Bina Demo NGO',
    'A sample activity card for a community-led learning materials initiative.',
    'Illustrative goal: provide resources selected by local educators and community organisers.',
    'A real initiative should be scoped and managed by the community. This sample entry is not an active appeal for funds or supplies.',
    'Demo only. No donation is collected on this website. Confirm details with an authorised local organiser before making arrangements.',
    NULL,
    NULL,
    'approved',
    '20000000-0000-4000-8000-000000000007',
    '20000000-0000-4000-8000-000000000006',
    now()
  )
ON CONFLICT (id) DO UPDATE SET
  community_id = EXCLUDED.community_id,
  organisation_id = EXCLUDED.organisation_id,
  title = EXCLUDED.title,
  organizer = EXCLUDED.organizer,
  summary = EXCLUDED.summary,
  goal = EXCLUDED.goal,
  impact_explanation = EXCLUDED.impact_explanation,
  joining_instructions = EXCLUDED.joining_instructions,
  event_date = EXCLUDED.event_date,
  location = EXCLUDED.location,
  status = EXCLUDED.status,
  created_by = EXCLUDED.created_by,
  reviewed_by = EXCLUDED.reviewed_by,
  reviewed_at = EXCLUDED.reviewed_at;

INSERT INTO public.missions (
  id,
  community_id,
  title,
  description,
  completion_criteria,
  required_action,
  stamp_label,
  mission_type,
  status,
  created_by,
  reviewed_by,
  reviewed_at
)
VALUES
  (
    '60000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'Meet a Community',
    'Start your discovery by exploring a community profile.',
    'Open a community profile from the directory and confirm your visit with a steward.',
    'view_community_profile',
    'Community Explorer',
    'place visit',
    'approved',
    '20000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000006',
    now()
  ),
  (
    '60000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000002',
    'Discover a Festival',
    'Learn about a festival or community calendar entry.',
    'Open a festival detail page from the calendar and discuss it with a steward.',
    'view_festival',
    'Festival Discoverer',
    'dance',
    'approved',
    '20000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000006',
    now()
  ),
  (
    '60000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000003',
    'Explore the Marketplace',
    'Browse an illustrative community product listing.',
    'Open a product detail page in the marketplace and share what you learned with a steward.',
    'view_product',
    'Marketplace Explorer',
    'arts and crafts',
    'approved',
    '20000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000006',
    now()
  ),
  (
    '60000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000004',
    'Find a Community Activity',
    'Discover a community-led activity listing.',
    'Open an activity detail page and confirm participation with a steward.',
    'view_activity',
    'Community Supporter',
    'making friends',
    'approved',
    '20000000-0000-4000-8000-000000000005',
    '20000000-0000-4000-8000-000000000006',
    now()
  )
ON CONFLICT (id) DO UPDATE SET
  community_id = EXCLUDED.community_id,
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  completion_criteria = EXCLUDED.completion_criteria,
  required_action = EXCLUDED.required_action,
  stamp_label = EXCLUDED.stamp_label,
  mission_type = EXCLUDED.mission_type,
  status = EXCLUDED.status,
  created_by = EXCLUDED.created_by,
  reviewed_by = EXCLUDED.reviewed_by,
  reviewed_at = EXCLUDED.reviewed_at;