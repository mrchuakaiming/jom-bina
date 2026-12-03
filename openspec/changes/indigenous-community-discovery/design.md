# Design

## Context

The repository is greenfield (one initial commit, README only), so there is no existing application, schema, or deployment pipeline to preserve. The 7-day hackathon and the requirement for a demo-ready MVP constrain the approach: favour a single SvelteKit application with Supabase-managed data and auth over a distributed architecture. Motivation and scope are in `proposal.md`; observable behavior is in the six capability specs under `specs/`.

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

- Ship one deployable website that covers all six capabilities in the proposal.
- Keep public content readable without sign-in while protecting writes and personal progress with Supabase Row Level Security (RLS).
- Make steward edits safe by scoping every write to the steward's linked community.
- Provide seeded Malaysia community content so the demo is populated on first load.
- Keep automated checks fast and deterministic with Vitest and mocked Supabase clients.

**Non-Goals:**

- Real payments, order fulfilment, chat/messaging, or native mobile apps.
- A self-service steward onboarding/approval workflow; steward accounts are provisioned from seed/admin SQL for the hackathon.
- Exhaustive or officially verified records for every Malaysian indigenous community.
- Complex recurrent-date engine; seasonal festivals are labelled rather than computed from lunar calendars.

## Decisions

- **Single SvelteKit app with TypeScript, deployed via Vercel.** One codebase serves public pages, server actions, and the steward area. Alternative considered: separate frontend and API; rejected because it adds deployment and CORS overhead without MVP benefit.
- **Supabase Postgres + Auth + Storage as the only backend.** Tables: `communities`, `user_profiles`, `festivals`, `products`, `activities`, `activity_joins`, `missions`, `mission_stamps`. Alternative considered: local JSON fixtures; rejected because steward edits and per-user progress need persistence and authorization.
- **`@supabase/ssr` with cookie-based sessions in SvelteKit server load functions and form actions.** Public reads use the anon key; authenticated writes rely on the signed-in session. Alternative considered: browser-only Supabase client; rejected because it duplicates auth state handling and weakens server rendering.
- **RLS is the authorization boundary.** Public tables are selectable; writes to community-owned rows require `user_profiles.role = 'steward'` and a matching `community_id`; joins and stamps are insertable only for `auth.uid()`. No service-role key is used at runtime; it is reserved for seed/admin scripts. Alternative considered: application-only checks; rejected because a missing check in one route would expose cross-community edits.
- **Two roles with explicit community scope.** `visitor` is the default for new accounts; `steward` is assigned via seeded `user_profiles` with a `community_id`. Alternative considered: allowing users to claim a community on sign-up; rejected because it would permit unauthorized representation.
- **Magic-link email sign-in.** Simplest credential-free path for both groups. Demo/test accounts and a documented local sign-in link are kept for judges when email delivery is unavailable.
- **Mock marketplace data model.** Products carry a `price_label` (display text) and no checkout, payment, or inventory tables. Alternative considered: integrating a payment provider; rejected as out of scope and risky within 7 days.
- **Seeded content with a documented sample scope.** A small set of Malaysian communities, festivals, products, activities, and missions ships as SQL seed data; steward edits override seeded text. Images are stored in a public Supabase Storage bucket with stable paths.
- **Public community images use a dedicated `public-images` bucket.** Bucket uploads are limited to JPEG, PNG, and WebP files up to 5 MiB. Object paths begin with the owning community UUID so Storage policies can restrict stewards to their linked community. Public image URLs are readable without sign-in; uploads, updates, and deletions require the linked steward.
- **Vitest with mocked Supabase.** Unit tests cover filters, seasonal-date labelling, mission stamp logic, and RLS helper predicates; component tests cover key UI states. No live database is required for the test suite.

## Risks / Trade-offs

- **Cultural misrepresentation or inaccurate content** → use community-reviewed seed text where available, label demo content clearly, and let stewards correct their own profile, festivals, products, and activities.
- **Seven-day timebox** → freeze scope to the six specs; keep marketplace non-transactional and reuse a single responsive layout system across routes.
- **RLS policy mistakes allowing cross-community writes** → keep authorization in SQL policies, add Vitest coverage for helper predicates, and manually verify two steward accounts during the demo rehearsal.
- **Magic-link delivery delays during judging** → provide seeded demo accounts and instructions for obtaining a sign-in link locally.
- **Public Storage bucket costs/abuse** → limit upload size in the client and bucket policy; use placeholder images for seeded data.
- **Vercel preview environments pointing at production data** → use separate Supabase env vars for preview/production and only run seed scripts against the demo project.

## Migration Plan

This is a greenfield build, so there is no production migration.

1. Create the Supabase project and apply the initial SQL migration for tables, enums, indexes, RLS policies, and Storage bucket.
2. Run the seed script with the sample communities, festivals, products, activities, missions, and steward profiles; verify seeded stewards can sign in.
3. Configure Vercel environment variables for Supabase URL, anon key, and site URL; deploy the first SvelteKit build.
4. Smoke-test public pages, visitor stamp/join flows, and steward edit scoping on the preview deployment.
5. Rollback: redeploy the previous Vercel commit; for database issues, restore from the Supabase backup or re-run a down migration. No production data exists during the hackathon.

## Open Questions

- Which specific Malaysian communities and local-language names should appear in the final demo seed data? (Affects seed content only.)
- Should the site remain public after the hackathon, and if so which account/ownership model is required for real stewards? (Does not change the MVP behavior.)
- What visual identity and logo should be used? (Affects styling assets only.)
