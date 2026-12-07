# Design

## Context

The repository is greenfield (one initial commit, README only), so there is no existing application, schema, or deployment pipeline to preserve. The 7-day hackathon and the requirement for a demo-ready MVP constrain the approach: favour a single SvelteKit application with Supabase-managed data and auth over a distributed architecture. Motivation and scope are in `proposal.md`; observable behavior is in the five capability specs under `specs/` (the community directory capability was dropped from the scope before implementation).

## Tech Stack

| Technology | Why it was chosen |
|---|---|
| **SvelteKit** | Gives routing, server rendering, form actions, and deployment-ready structure in one framework. It keeps the project simple for a 7-day hackathon because we do not need to connect a separate frontend and backend. |
| **TypeScript** | Catches common mistakes early and makes shared data shapes clearer across pages, Supabase queries, and tests. The learning curve is manageable for a small team and the setup is already standard in SvelteKit. |
| **Supabase** | Provides the database, sign-in, and image storage we need in one hosted service. This avoids building a custom backend and keeps setup simple through a managed dashboard and SQL migrations. |
| **Vercel** | Connects directly to the GitHub repo and deploys SvelteKit with little configuration. Preview deployments make it easy to test each change before sharing the demo. |
| **Vitest** | Has a simple setup with SvelteKit and supports both unit and component tests. Tests stay fast and deterministic by mocking Supabase instead of calling a live service. |

## Goals / Non-Goals

**Goals:**

- Ship one deployable website that covers all five capabilities in the proposal.
- Require sign-in before browsing app pages, and protect writes and personal progress with Supabase Row Level Security (RLS).
- Make steward, NGO, and admin permissions explicit and enforce them by role and linked scope.
- Make steward edits safe by scoping every write to the steward's linked community.
- Make NGO donation drive submissions and steward mission submissions pass through admin verification.
- Provide seeded Malaysia community content so the demo is populated on first load.
- Keep automated checks fast and deterministic with Vitest and mocked Supabase clients.

**Non-Goals:**

- Real payments, order fulfilment, chat/messaging, or native mobile apps.
- Real monetary payment processing or external donation checkout.
- Automatic approval of role applications or public submissions.
- Exhaustive or officially verified records for every Malaysian indigenous community.
- Complex recurrent-date engine; seasonal festivals are labelled rather than computed from lunar calendars.

## Decisions

- **Single SvelteKit app with TypeScript, deployed via Vercel.** One codebase serves public pages, server actions, and the steward area. Alternative considered: separate frontend and API; rejected because it adds deployment and CORS overhead without MVP benefit.
- **Supabase Postgres + Auth + Storage as the only backend.** Core tables include `communities`, `user_profiles`, `role_applications`, `ngo_organisations`, `festivals`, `products`, `activities`, `activity_joins`, `missions`, and `mission_stamps`. Alternative considered: local JSON fixtures; rejected because role applications, public submissions, and per-user progress need persistence and authorization.
- **`@supabase/ssr` with cookie-based sessions in SvelteKit server load functions and form actions.** Public reads use the anon key; authenticated writes rely on the signed-in session. Alternative considered: browser-only Supabase client; rejected because it duplicates auth state handling and weakens server rendering.
- **RLS is the authorization boundary.** Public tables are selectable; community-owned writes require `role = 'steward'` and a matching `community_id`; NGO writes require `role = 'ngo'` and matching organisation scope; verification writes require `role = 'admin'`; joins and stamps are insertable only for `auth.uid()`. No service-role key is used at runtime; it is reserved for seed/admin scripts. Alternative considered: application-only checks; rejected because route-only checks could expose cross-community, cross-organisation, or cross-user writes.
- **Four explicit roles with scoped verification.** `user` is the default for new accounts; `steward` has exactly one linked community, `ngo` has exactly one linked organisation, and `admin` has platform-wide verification access. Role applications remain pending until admin review. Alternative considered: account types without role values; rejected because it would conflict with the repository coding rule and existing role-spec vocabulary.
- **Magic-link email sign-in.** This is the shared credential-free sign-in path for all roles. Demo/test accounts and a documented local sign-in link are kept for judges when email delivery is unavailable.
- **Donation participation stays in-app.** Joining records a user's participation commitment and no payment or external checkout is started. Each `(user_id, activity_id)` participation record is unique; withdrawing deletes that user's record. Alternative considered: redirecting to external organiser registration; rejected as out of scope because the MVP must work without third-party integration.
- **Admin-verified publication state.** NGO-created and NGO-edited donation drives remain pending until an admin approves or rejects them. A newly approved drive is public; a rejected drive remains unpublished. A pending edit does not silently replace an already approved public version. Alternative considered: immediate NGO publication; rejected because it conflicts with the verified-content requirement and the admin authority in the identity spec.
- **Admin and steward mission maintenance.** An `admin` can edit or delete any mission regardless of community; admin edits apply immediately, keep the current verification status, and discard any pending steward suggestion, and deletes cascade-remove `mission_progress` and `mission_stamps` rows through the existing foreign keys. A `steward` cannot edit or delete a mission directly; instead they submit a pending edit or delete suggestion for any mission of their linked community, and only an admin decision applies it. Suggestions are stored as nullable suggested-content columns plus a suggestion status on the `missions` row, since a suggestion is 1:1 with its mission and at most one suggestion can be pending per mission; a separate `mission_suggestions` table was considered and rejected as unnecessary for the MVP. Approving an edit suggestion writes the suggested fields and marks the mission approved (the admin verified the edited content), which also gives stewards a path to fix rejected missions; approving a deletion suggestion deletes the mission; rejecting either keeps the mission unchanged and requires a reason. A mission's community assignment is never editable. Alternative considered: direct steward edits that reset the mission to pending; rejected because an applied admin decision is itself verification, keeps the catalog stable during review, and matches the festival-suggestion pattern users already follow.
- **Public listing and detail fields.** Donation drives require title, organisation, community, summary, goal, impact, joining instructions, and either date or location. Online drives use an explicit online location state instead of a missing-location error.
- **Mock marketplace data model.** Products carry a `price_label` (display text) and no checkout, payment, or inventory tables. Alternative considered: integrating a payment provider; rejected as out of scope and risky within 7 days.
- **Seeded content with a documented sample scope.** A small set of Malaysian communities, festivals, products, activities, and missions ships as SQL seed data; steward edits override seeded text. Images are stored in a public Supabase Storage bucket with stable paths.
- **Public community images use a dedicated `public-images` bucket.** Bucket uploads are limited to JPEG, PNG, and WebP files up to 5 MiB. Object paths begin with the owning community UUID so Storage policies can restrict stewards to their linked community. Public image URLs are readable without sign-in; uploads, updates, and deletions require the linked steward.
- **Vitest with mocked Supabase.** Unit tests cover filters, seasonal-date labelling, mission stamp logic, and RLS helper predicates; component tests cover key UI states. No live database is required for the test suite.

## Risks / Trade-offs

- **Cultural misrepresentation or inaccurate content** → use community-reviewed seed text where available, label demo content clearly, and let stewards correct their own profile, festivals, products, and activities.
- **Seven-day timebox** → freeze scope to the five specs; keep marketplace non-transactional and reuse a single responsive layout system across routes.
- **RLS policy mistakes allowing cross-community writes** → keep authorization in SQL policies, add Vitest coverage for helper predicates, and manually verify two steward accounts during the demo rehearsal.
- **Magic-link delivery delays during judging** → provide seeded demo accounts and instructions for obtaining a sign-in link locally.
- **Public Storage bucket costs/abuse** → limit upload size in the client and bucket policy; use placeholder images for seeded data.
- **Vercel preview environments pointing at production data** → use separate Supabase env vars for preview/production and only run seed scripts against the demo project.

## Assumptions

- The MVP uses one account role per account: `user`, `steward`, `ngo`, or `admin`.
- Stewards inherit all general-user features and are also approved to manage their one linked community.
- NGO accounts represent organisations, while admins perform platform-wide verification.
- Joining a donation drive records an in-app participation commitment; it does not collect money or require an external form.
- Users may withdraw their own participation, but cannot change another account's participation.
- NGO submissions and edits stay pending until an admin decision; rejected or pending edits are not public.
- Role applications and public submissions are verified in the MVP rather than automatically self-approved.

## Migration Plan

This is a greenfield build, so there is no production migration.

1. Create the Supabase project and apply the initial SQL migration for tables, enums, indexes, RLS policies, and Storage bucket.
2. Run the seed script with the sample communities, festivals, products, activities, missions, and steward profiles; verify seeded stewards can sign in.
3. Configure Vercel environment variables for Supabase URL, anon key, and site URL; deploy the first SvelteKit build.
4. Smoke-test public pages and visitor stamp/join flows on the preview deployment.
5. Rollback: redeploy the previous Vercel commit; for database issues, restore from the Supabase backup or re-run a down migration. No production data exists during the hackathon.

## Open Questions

- Should withdrawal notifications or organiser-visible participation lists be included after the MVP, or only persisted participation counts/state?
- Which fields or documents are required for steward, NGO, and admin account verification?
- Is a public reason for rejection required, or is pending/approved/rejected status sufficient for the demo?
- Which specific Malaysian communities and local-language names should appear in the final demo seed data? (Affects seed content only.)
- Should the site remain public after the hackathon, and if so which account/ownership model is required for real stewards? (Does not change the MVP behavior.)
- What visual identity and logo should be used? (Affects styling assets only.)
