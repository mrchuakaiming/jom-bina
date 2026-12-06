# Tasks

## 1. Project setup and Supabase foundation

- [x] 1.1 Scaffold a SvelteKit + TypeScript project with Vitest, `@testing-library/svelte`, and `adapter-vercel`; verify `npm run check` and `npm test` pass on the starter app
- [x] 1.2 Install and configure `supabase-js` and `@supabase/ssr` with typed public env variables; verify `npm run build` succeeds with placeholder Supabase values
- [x] 1.3 Create the initial SQL migration for `communities`, `user_profiles`, `festivals`, `products`, `activities`, `activity_joins`, `missions`, and `mission_stamps`; verify it applies cleanly to a fresh Supabase project
- [x] 1.4 Add enums, indexes, public-image Storage bucket, and RLS policies for visitor reads, steward-scoped writes, and owner-only joins/stamps; verify the migration contains all policies and authorization helper unit tests pass
- [x] 1.5 Write seed SQL for 3–5 Malaysian communities, festivals, products, activities, missions, and demo visitor/steward accounts; verify every public route renders seeded content after seeding
- [x] 1.6 Configure the Vercel project and preview/production environment variables for Supabase; verify a preview deployment loads the home page and directory
- [x] 1.7 Document local setup, env vars, migration/seed commands, and demo credentials in README; verify a fresh-clone run follows the instructions without manual fixes
- [x] 1.8 Reconcile schema, RLS policies, seed data, and setup docs for the four-role model (`user`, `steward`, `ngo`, `admin`), including role applications, organisation scope, mission/drive verification states, and user QR verification support; verify migrations, seeds, and authorization tests cover the updated model

## 2. Shared UI and identity (identity-and-roles)

- [x] 2.1 Build the responsive app shell with header, navigation, footer, and shared styles; verify a layout component test passes
- [x] 2.2 Implement registration and sign-in pages with name/email/password (Supabase Auth), plus sign-out; verify a browser flow registers/signs in and an invalid-credentials error test passes
- [x] 2.3 Bootstrap `user_profiles` on first login with the `user` role and load seeded stewards, NGO accounts, and admins with their linked scope; verify unit tests cover all four role cases
- [x] 2.4 Add a reusable protected-action gate with return URL for passport, stamp, join, steward, NGO, and admin actions; verify an unsigned-in attempt prompts sign-in and records nothing
- [x] 2.5 Add Vitest coverage for role and scope predicates, including `isSteward`, `canEditCommunity(profile, communityId)`, NGO organisation scope, and admin-only verification checks; verify cross-scope denial cases pass
- [x] 2.6 Document the four user journeys and demo credentials in README; verify the documented flows match the implemented UI labels

## 3. Community directory (community-directory)

- [ ] 3.1 Implement `/communities` with a Supabase server load and cards showing name, state/region, short description, and image; verify seeded communities render with those fields
- [ ] 3.2 Implement text search across name, state, language, and cultural keywords; verify unit tests cover matching, non-matching, and cleared-search cases
- [ ] 3.3 Implement state/region filtering combined with search plus an empty state and reset control; verify component tests cover combined filters and no results
- [ ] 3.4 Implement `/communities/[slug]` with full description, language, location, cultural notes, and contact/visit guidance, omitting absent optional sections; verify a seeded profile page and component test
- [ ] 3.5 Implement a steward profile edit form that saves only the linked community's content; verify an own-community save succeeds and a cross-community save is rejected by RLS and UI
- [ ] 3.6 Document directory search/filter behavior and profile fields in README; verify the docs match the rendered directory and detail page

## 4. Festival calendar (festival-calendar)

- [x] 4.1 Implement `/calendar` with a Supabase server load, a month-grid calendar, and a switchable chronological list view; default to the current month, add previous/next month navigation including year-boundary handling, preserve the selected month/year and community filter when switching views, show every same-date festival, and render seasonal festivals in a separate section rather than on a calendar day; verify component tests cover current-month default, previous/next navigation, year changes, view switching without filter loss, same-date entries, empty states, and separate seasonal rendering
- [x] 4.2 Implement date/season domain helpers using the existing `festivals.event_date` and `festivals.season` fields; treat `event_date` as a date-only value, require exactly one of date or season, display seasonal text without inventing a date, and do not calculate lunar conversions or annual recurrence; verify Vitest covers exact-date formatting, seasonal labels, both/neither date-season validation, date-only timezone safety, and no automatic recurrence
- [x] 4.3 Implement community and month/year filtering with AND logic for exact-date festivals; keep seasonal entries in a clearly labelled separate section and do not treat them as matches for the selected month; add empty and clear-filter states; verify tests cover community-only, month/year-only, combined filters, year boundaries, seasonal separation, and no-result states
- [x] 4.4 Implement the dedicated `/calendar/[id]` festival detail page showing name, community, exact date or season, description, and `how_it_is_celebrated`; return a not-found response for an unknown ID and handle a missing/failed optional image without a broken-image error; verify component and route tests cover exact-date details, seasonal details, missing images, and unknown IDs
- [x] 4.5 Implement steward festival management at `/steward/festivals`, `/steward/festivals/new`, and `/steward/festivals/[id]/edit`; support optional image upload, replacement, and removal using the existing `public-images` bucket, community-scoped paths, and the supported JPEG/PNG/WebP formats up to 5 MiB; derive `community_id` from the authenticated steward profile, enforce the date-or-season rule, and make successful steward changes immediately visible; verify own-community create/edit/image operations succeed and non-steward, cross-community, forged-community-ID, invalid-date/season, and unsupported-image attempts are rejected by server validation and RLS
- [x] 4.6 Add a migration and RLS-protected `festival_suggestions` workflow for signed-in `user` accounts to suggest a new festival or propose edits to an existing festival; store suggestions as pending, keep published festival records unchanged until approval, allow users to suggest text fields but not change community assignment or images, and provide `/calendar/suggest` plus an edit-suggestion action from `/calendar/[id]`; verify new-festival and edit suggestions validate, invalid submissions are rejected, suggestions do not change public data while pending, ordinary users cannot directly write to `festivals`, and submitters can access only their own suggestions
- [x] 4.7 Implement the steward suggestion-review queue at `/steward/festivals/suggestions`; allow only the steward linked to the suggestion's community to approve or reject, apply approved new-festival suggestions by creating a festival, apply approved edit suggestions to the target festival, keep rejected suggestions from changing public data, and record status, submitter, reviewer, and review timestamp; make review and application atomic; verify own-community approval/rejection, approved create/edit visibility, rejected no-change behavior, cross-community denial, non-steward denial, pending-suggestion privacy, and duplicate-review prevention
- [x] 4.8 Document festival fields, exact-date versus seasonal conventions, month/year filtering, recurrence limitations, optional image rules, immediate steward publication, ordinary-user suggestion workflow, and steward review rules in README; verify the documentation matches the implemented routes and behavior

## 5. Learning passport (learning-passport)

- [ ] 5.1 Implement `/passport` with admin-verified mission catalog items showing criteria, linked community, and stamp labels; verify seeded published missions render with earned/unearned states
- [ ] 5.2 Implement steward mission creation for the linked community with pending admin verification; verify steward creation, cross-community rejection, and non-steward rejection
- [ ] 5.3 Implement admin mission verification so only approved missions appear in the catalog; verify approve/reject actions and non-admin rejection
- [ ] 5.4 Implement a personal user passport QR code and steward QR scan flow that awards a mission stamp for a published mission; verify valid scan awards a stamp and invalid/unpublished cases are rejected
- [ ] 5.5 Enforce one stamp per mission per user and show earned/unearned stamps, earn dates, and progress count; verify repeated scans create no duplicate and component tests cover new and returning users
- [ ] 5.6 Wire the protected-action gate to unsigned-in passport/QR access and document mission criteria and verification flow in README; verify sign-in prompt appears and docs match the demo flow

## 6. Marketplace mock (marketplace)

- [ ] 6.1 Implement `/marketplace` with product name, image, price label, category, and community, plus an empty state; verify seeded products render with those fields
- [ ] 6.2 Implement category and community filters; verify unit tests cover single-filter, combined-filter, and no-result cases
- [ ] 6.3 Implement `/marketplace/[id]` with description, community story, and a demo-only label; verify a test asserts no payment form is rendered
- [ ] 6.4 Implement purchase-related controls that show a demo-only notice and never start checkout; verify a component test confirms no checkout state after activation
- [ ] 6.5 Implement steward product add/edit scoped to their own community; verify own save is visible in the marketplace and cross-community edit is rejected
- [ ] 6.6 Document that the marketplace is non-transactional and list product categories in README; verify the UI text matches the docs

## 7. Donation drives (donation-drives)

- [ ] 7.1 Implement `/activities` with title, organising NGO, community, date/location, and summary, plus an empty state; verify seeded published donation drives render with those fields
- [ ] 7.2 Implement `/activities/[id]` with goal, impact explanation, joining instructions, and an online fallback; verify component tests cover physical and online drives
- [ ] 7.3 Implement the join action that records a signed-in user and updates the UI to "Joined"; verify the browser flow and a persistence test after sign-out/sign-in
- [ ] 7.4 Enforce no duplicate joins and apply the protected-action gate for unsigned-in users; verify both scenarios in Vitest
- [ ] 7.5 Implement NGO donation drive create/edit scoped to their own organisation with pending admin verification; verify own submission, cross-organisation rejection, and non-NGO rejection
- [ ] 7.6 Implement admin donation drive verification and document the join/verification flow in README; verify approve/reject behavior, non-admin rejection, and docs match the demo flow

## 8. Integration and demo readiness

- [ ] 8.1 Run `npm run check`, `npm test`, and `npm run build`; verify all pass with no type errors or failing tests
- [ ] 8.2 Smoke-test all public routes on the Vercel preview deployment; verify seeded content appears and the browser console has no errors
- [ ] 8.3 Smoke-test user sign-in, QR-based stamp awarding, donation drive joining, and persistence after sign-out/sign-in; verify each action succeeds on the preview deployment
- [ ] 8.4 Smoke-test steward, NGO, and admin role flows, including own-scope saves, cross-scope rejection, and admin verification; verify expected accepts/rejects on the preview deployment
- [ ] 8.5 Verify README setup steps, seed data, and demo credentials for all four roles match the deployed preview
- [ ] 8.6 Record a short demo walkthrough covering directory, calendar, passport, marketplace, and donation drives; verify the recording plays without errors

## 9. Festival deletion follow-up (festival-calendar)

- [ ] 9.1 Add a `festivals_steward_delete` RLS policy and migration so a steward can delete festivals belonging only to their linked community; remove the festival from the calendar immediately, cascade-remove its pending edit suggestions (matching the existing `festival_suggestions_festival_id_fkey`), and require an explicit confirmation in the management list UI; verify own-community deletion succeeds, cross-community deletion is rejected by server validation and RLS, non-steward roles are rejected, and deleted festivals disappear from the public calendar

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
# Tasks


## 1. Project setup and Supabase foundation

- [x] 1.1 Scaffold a SvelteKit + TypeScript project with Vitest, `@testing-library/svelte`, and `adapter-vercel`; verify `npm run check` and `npm test` pass on the starter app
- [x] 1.2 Install and configure `supabase-js` and `@supabase/ssr` with typed public env variables; verify `npm run build` succeeds with placeholder Supabase values
- [x] 1.3 Create the initial SQL migration for `communities`, `user_profiles`, `festivals`, `products`, `activities`, `activity_joins`, `missions`, and `mission_stamps`; verify it applies cleanly to a fresh Supabase project
- [x] 1.4 Add enums, indexes, public-image Storage bucket, and RLS policies for visitor reads, steward-scoped writes, and owner-only joins/stamps; verify the migration contains all policies and authorization helper unit tests pass
- [x] 1.5 Write seed SQL for 3–5 Malaysian communities, festivals, products, activities, missions, and demo visitor/steward accounts; verify every public route renders seeded content after seeding
- [x] 1.6 Configure the Vercel project and preview/production environment variables for Supabase; verify a preview deployment loads the home page and directory
- [x] 1.7 Document local setup, env vars, migration/seed commands, and demo credentials in README; verify a fresh-clone run follows the instructions without manual fixes
- [x] 1.8 Reconcile schema, RLS policies, seed data, and setup docs for the four-role model (`user`, `steward`, `ngo`, `admin`), including role applications, organisation scope, mission/drive verification states, and user QR verification support; verify migrations, seeds, and authorization tests cover the updated model

## 2. Shared UI and identity (identity-and-roles)

- [ ] 2.1 Build the responsive app shell with header, navigation, footer, and shared styles; verify a layout component test passes
- [ ] 2.2 Implement sign-in page, magic-link request, `/auth/callback`, and sign-out; verify a browser flow signs in and an expired-link error test passes
- [ ] 2.3 Bootstrap `user_profiles` on first login with the `user` role and load seeded stewards, NGO accounts, and admins with their linked scope; verify unit tests cover all four role cases
- [ ] 2.4 Add a reusable protected-action gate with return URL for passport, stamp, join, steward, NGO, and admin actions; verify an unsigned-in attempt prompts sign-in and records nothing
- [ ] 2.5 Add Vitest coverage for role and scope predicates, including `isSteward`, `canEditCommunity(profile, communityId)`, NGO organisation scope, and admin-only verification checks; verify cross-scope denial cases pass
- [ ] 2.6 Document the four user journeys and demo credentials in README; verify the documented flows match the implemented UI labels

## 3. Community directory (community-directory)

- [ ] 3.1 Implement `/communities` with a Supabase server load and cards showing name, state/region, short description, and image; verify seeded communities render with those fields
- [ ] 3.2 Implement text search across name, state, language, and cultural keywords; verify unit tests cover matching, non-matching, and cleared-search cases
- [ ] 3.3 Implement state/region filtering combined with search plus an empty state and reset control; verify component tests cover combined filters and no results
- [ ] 3.4 Implement `/communities/[slug]` with full description, language, location, cultural notes, and contact/visit guidance, omitting absent optional sections; verify a seeded profile page and component test
- [ ] 3.5 Implement a steward profile edit form that saves only the linked community's content; verify an own-community save succeeds and a cross-community save is rejected by RLS and UI
- [ ] 3.6 Document directory search/filter behavior and profile fields in README; verify the docs match the rendered directory and detail page

## 4. Festival calendar (festival-calendar)

- [x] 4.1 Implement `/calendar` with a Supabase server load, a month-grid calendar, and a switchable chronological list view; default to the current month, add previous/next month navigation including year-boundary handling, preserve the selected month/year and community filter when switching views, show every same-date festival, and render seasonal festivals in a separate section rather than on a calendar day; verify component tests cover current-month default, previous/next navigation, year changes, view switching without filter loss, same-date entries, empty states, and separate seasonal rendering
- [x] 4.2 Implement date/season domain helpers using the existing `festivals.event_date` and `festivals.season` fields; treat `event_date` as a date-only value, require exactly one of date or season, display seasonal text without inventing a date, and do not calculate lunar conversions or annual recurrence; verify Vitest covers exact-date formatting, seasonal labels, both/neither date-season validation, date-only timezone safety, and no automatic recurrence
- [x] 4.3 Implement community and month/year filtering with AND logic for exact-date festivals; keep seasonal entries in a clearly labelled separate section and do not treat them as matches for the selected month; add empty and clear-filter states; verify tests cover community-only, month/year-only, combined filters, year boundaries, seasonal separation, and no-result states
- [x] 4.4 Implement the dedicated `/calendar/[id]` festival detail page showing name, community, exact date or season, description, and `how_it_is_celebrated`; return a not-found response for an unknown ID and handle a missing/failed optional image without a broken-image error; verify component and route tests cover exact-date details, seasonal details, missing images, and unknown IDs
- [x] 4.5 Implement steward festival management at `/steward/festivals`, `/steward/festivals/new`, and `/steward/festivals/[id]/edit`; support optional image upload, replacement, and removal using the existing `public-images` bucket, community-scoped paths, and the supported JPEG/PNG/WebP formats up to 5 MiB; derive `community_id` from the authenticated steward profile, enforce the date-or-season rule, and make successful steward changes immediately visible; verify own-community create/edit/image operations succeed and non-steward, cross-community, forged-community-ID, invalid-date/season, and unsupported-image attempts are rejected by server validation and RLS
- [x] 4.6 Add a migration and RLS-protected `festival_suggestions` workflow for signed-in `user` accounts to suggest a new festival or propose edits to an existing festival; store suggestions as pending, keep published festival records unchanged until approval, allow users to suggest text fields but not change community assignment or images, and provide `/calendar/suggest` plus an edit-suggestion action from `/calendar/[id]`; verify new-festival and edit suggestions validate, invalid submissions are rejected, suggestions do not change public data while pending, ordinary users cannot directly write to `festivals`, and submitters can access only their own suggestions
- [x] 4.7 Implement the steward suggestion-review queue at `/steward/festivals/suggestions`; allow only the steward linked to the suggestion's community to approve or reject, apply approved new-festival suggestions by creating a festival, apply approved edit suggestions to the target festival, keep rejected suggestions from changing public data, and record status, submitter, reviewer, and review timestamp; make review and application atomic; verify own-community approval/rejection, approved create/edit visibility, rejected no-change behavior, cross-community denial, non-steward denial, pending-suggestion privacy, and duplicate-review prevention
- [x] 4.8 Document festival fields, exact-date versus seasonal conventions, month/year filtering, recurrence limitations, optional image rules, immediate steward publication, ordinary-user suggestion workflow, and steward review rules in README; verify the documentation matches the implemented routes and behavior

## 5. Learning passport (learning-passport)

- [ ] 5.1 Implement `/passport` with admin-verified mission catalog items showing criteria, linked community, and stamp labels; verify seeded published missions render with earned/unearned states
- [ ] 5.2 Implement steward mission creation for the linked community with pending admin verification; verify steward creation, cross-community rejection, and non-steward rejection
- [ ] 5.3 Implement admin mission verification so only approved missions appear in the catalog; verify approve/reject actions and non-admin rejection
- [ ] 5.4 Implement a personal user passport QR code and steward QR scan flow that awards a mission stamp for a published mission; verify valid scan awards a stamp and invalid/unpublished cases are rejected
- [ ] 5.5 Enforce one stamp per mission per user and show earned/unearned stamps, earn dates, and progress count; verify repeated scans create no duplicate and component tests cover new and returning users
- [ ] 5.6 Wire the protected-action gate to unsigned-in passport/QR access and document mission criteria and verification flow in README; verify sign-in prompt appears and docs match the demo flow

## 6. Marketplace mock (marketplace)

- [ ] 6.1 Implement `/marketplace` with product name, image, price label, category, and community, plus an empty state; verify seeded products render with those fields
- [ ] 6.2 Implement category and community filters; verify unit tests cover single-filter, combined-filter, and no-result cases
- [ ] 6.3 Implement `/marketplace/[id]` with description, community story, and a demo-only label; verify a test asserts no payment form is rendered
- [ ] 6.4 Implement purchase-related controls that show a demo-only notice and never start checkout; verify a component test confirms no checkout state after activation
- [ ] 6.5 Implement steward product add/edit scoped to their own community; verify own save is visible in the marketplace and cross-community edit is rejected
- [ ] 6.6 Document that the marketplace is non-transactional and list product categories in README; verify the UI text matches the docs

## 7. Donation drives (donation-drives)

- [x] 7.1 Implement `/activities` with title, organising NGO, community, date/location, and summary, plus an empty state; verify seeded published donation drives render with those fields
- [x] 7.2 Implement `/activities/[id]` with goal, impact explanation, joining instructions, and an online fallback; verify component tests cover physical and online drives
- [x] 7.3 Implement join and withdraw actions that record or remove a signed-in user's participation and update the UI to "Joined" or "Join"; verify browser flows and persistence after sign-out/sign-in
- [x] 7.4 Enforce no duplicate joins or cross-user participation changes and apply the protected-action gate for unsigned-in users; verify join, withdraw, duplicate, and denied cross-user scenarios in Vitest
- [x] 7.5 Implement server-side donation drive validation and NGO create/edit scoped to their own organisation with pending admin verification; verify required-field validation, own submission, cross-organisation rejection, and non-NGO rejection
- [x] 7.6 Implement admin donation drive verification and document the join/verification flow in README; verify approve/reject behavior, non-admin rejection, and docs match the demo flow

## 8. Integration and demo readiness

- [ ] 8.1 Run `npm run check`, `npm test`, and `npm run build`; verify all pass with no type errors or failing tests
- [ ] 8.2 Smoke-test all public routes on the Vercel preview deployment; verify seeded content appears and the browser console has no errors
- [ ] 8.3 Smoke-test user sign-in, QR-based stamp awarding, donation drive joining, and persistence after sign-out/sign-in; verify each action succeeds on the preview deployment
- [ ] 8.4 Smoke-test steward, NGO, and admin role flows, including own-scope saves, cross-scope rejection, and admin verification; verify expected accepts/rejects on the preview deployment
- [ ] 8.5 Verify README setup steps, seed data, and demo credentials for all four roles match the deployed preview
- [ ] 8.6 Record a short demo walkthrough covering directory, calendar, passport, marketplace, and donation drives; verify the recording plays without errors

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
