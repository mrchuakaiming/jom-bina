-- TODO: Add enums, query indexes, the public-image Storage bucket, and RLS policies in Task 1.4.

CREATE TABLE public.communities (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    slug text NOT NULL UNIQUE,
    state text NOT NULL,
    short_description text NOT NULL,
    description text NOT NULL,
    language text NOT NULL,
    location text NOT NULL,
    cultural_notes text,
    contact_visit_guidance text,
    cultural_keywords text[] NOT NULL DEFAULT ARRAY[]::text[],
    image_path text
);

CREATE TABLE public.user_profiles (
    id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
    role text NOT NULL DEFAULT 'visitor',
    -- Prevent deleting a community while a steward profile is linked to it.
    community_id uuid REFERENCES public.communities (id) ON DELETE RESTRICT,
    CONSTRAINT user_profiles_role_check
        CHECK (role IN ('visitor', 'steward')),
    -- Visitors have no community scope; every steward has exactly one.
    CONSTRAINT user_profiles_community_scope_check
        CHECK (
            (role = 'visitor' AND community_id IS NULL)
            OR (role = 'steward' AND community_id IS NOT NULL)
        )
);

CREATE TABLE public.festivals (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id uuid NOT NULL REFERENCES public.communities (id) ON DELETE CASCADE,
    name text NOT NULL,
    event_date date,
    season text,
    description text NOT NULL,
    how_it_is_celebrated text NOT NULL,
    image_path text,
    -- A festival uses an exact date or a seasonal label, never both or neither.
    CONSTRAINT festivals_date_or_season_check
        CHECK (
            (event_date IS NOT NULL AND season IS NULL)
            OR (event_date IS NULL AND season IS NOT NULL)
        )
);

CREATE TABLE public.products (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id uuid NOT NULL REFERENCES public.communities (id) ON DELETE CASCADE,
    name text NOT NULL,
    description text NOT NULL,
    community_story text NOT NULL,
    category text NOT NULL,
    price_label text NOT NULL,
    image_path text
);

CREATE TABLE public.activities (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id uuid NOT NULL REFERENCES public.communities (id) ON DELETE CASCADE,
    title text NOT NULL,
    organizer text NOT NULL,
    summary text NOT NULL,
    goal text NOT NULL,
    impact_explanation text NOT NULL,
    joining_instructions text NOT NULL,
    event_date date,
    location text
);

CREATE TABLE public.activity_joins (
    activity_id uuid NOT NULL REFERENCES public.activities (id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    joined_at timestamptz NOT NULL DEFAULT now(),
    -- The composite key prevents the same account joining one activity twice.
    PRIMARY KEY (activity_id, user_id)
);

CREATE TABLE public.missions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title text NOT NULL,
    description text NOT NULL,
    completion_criteria text NOT NULL,
    required_action text NOT NULL,
    stamp_label text NOT NULL
);

CREATE TABLE public.mission_stamps (
    mission_id uuid NOT NULL REFERENCES public.missions (id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    earned_at timestamptz NOT NULL DEFAULT now(),
    -- The composite key guarantees one stamp per mission for each account.
    PRIMARY KEY (mission_id, user_id)
);

-- Enable RLS immediately so the new public-schema tables are not exposed
-- during the gap before Task 1.4 adds the required access policies.
ALTER TABLE public.communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.festivals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_joins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mission_stamps ENABLE ROW LEVEL SECURITY;
