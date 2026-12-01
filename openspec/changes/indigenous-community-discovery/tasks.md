# Tasks

## 1. Project setup and Supabase foundation

- [x] 1.1 Scaffold a SvelteKit + TypeScript project with Vitest, `@testing-library/svelte`, and `adapter-vercel`; verify `npm run check` and `npm test` pass on the starter app
- [x] 1.2 Install and configure `supabase-js` and `@supabase/ssr` with typed public env variables; verify `npm run build` succeeds with placeholder Supabase values
- [ ] 1.3 Create the initial SQL migration for `communities`, `user_profiles`, `festivals`, `products`, `activities`, `activity_joins`, `missions`, and `mission_stamps`; verify it applies cleanly to a fresh Supabase project
- [ ] 1.4 Add enums, indexes, public-image Storage bucket, and RLS policies for visitor reads, steward-scoped writes, and owner-only joins/stamps; verify the migration contains all policies and authorization helper unit tests pass
- [ ] 1.5 Write seed SQL for 3–5 Malaysian communities, festivals, products, activities, missions, and demo visitor/steward accounts; verify every public route renders seeded content after seeding
- [ ] 1.6 Configure the Vercel project and preview/production environment variables for Supabase; verify a preview deployment loads the home page and directory
- [ ] 1.7 Document local setup, env vars, migration/seed commands, and demo credentials in README; verify a fresh-clone run follows the instructions without manual fixes

## 2. Shared UI and identity (identity-and-roles)

- [ ] 2.1 Build the responsive app shell with header, navigation, footer, and shared styles; verify a layout component test passes
- [ ] 2.2 Implement sign-in page, magic-link request, `/auth/callback`, and sign-out; verify a browser flow signs in and an expired-link error test passes
- [ ] 2.3 Bootstrap `user_profiles` on first login with the `visitor` role and load seeded stewards with their linked community; verify unit tests cover both role cases
- [ ] 2.4 Add a reusable protected-action gate with return URL for stamp, join, and steward actions; verify an unsigned-in attempt prompts sign-in and records nothing
- [ ] 2.5 Add Vitest coverage for `isSteward` and `canEditCommunity(profile, communityId)` predicates; verify all cases including cross-community denial pass
- [ ] 2.6 Document the two user journeys and demo credentials in README; verify the documented flows match the implemented UI labels

## 3. Community directory (community-directory)

- [ ] 3.1 Implement `/communities` with a Supabase server load and cards showing name, state/region, short description, and image; verify seeded communities render with those fields
- [ ] 3.2 Implement text search across name, state, language, and cultural keywords; verify unit tests cover matching, non-matching, and cleared-search cases
- [ ] 3.3 Implement state/region filtering combined with search plus an empty state and reset control; verify component tests cover combined filters and no results
- [ ] 3.4 Implement `/communities/[slug]` with full description, language, location, cultural notes, and contact/visit guidance, omitting absent optional sections; verify a seeded profile page and component test
- [ ] 3.5 Implement a steward profile edit form that saves only the linked community's content; verify an own-community save succeeds and a cross-community save is rejected by RLS and UI
- [ ] 3.6 Document directory search/filter behavior and profile fields in README; verify the docs match the rendered directory and detail page

## 4. Festival calendar (festival-calendar)

- [ ] 4.1 Implement `/calendar` with a Supabase load and calendar/list views ordered by date; verify seeded festivals render in both views with same-date entries visible
- [ ] 4.2 Add a date/season labeling helper and verify Vitest covers exact dates, seasonal entries, and the approximate label
- [ ] 4.3 Implement community and month filters with an empty state and clear-filters action; verify component tests cover filtered, unfiltered, and no-result states
- [ ] 4.4 Implement festival detail content including name, community, date/season, description, and "how it is celebrated", with a missing-image fallback; verify a component test and seeded page render
- [ ] 4.5 Implement steward festival add/edit scoped to their own community; verify own-community save is visible publicly and cross-community edit is rejected
- [ ] 4.6 Document festival fields and the approximate-date convention in README; verify seeded seasonal festivals show the expected label

## 5. Learning passport (learning-passport)

- [ ] 5.1 Implement `/passport` with mission catalog items showing criteria and stamp labels; verify seeded missions render with earned/unearned states
- [ ] 5.2 Implement mission completion actions for the defined exploration actions and insert stamps for signed-in visitors; verify unit tests cover awarded and not-yet-earned states
- [ ] 5.3 Enforce one stamp per mission using the primary key/upsert and verify a repeated completion action creates no duplicate
- [ ] 5.4 Implement the passport progress view with earned/unearned stamps, earn dates, and progress count; verify component tests cover a new visitor and a returning visitor
- [ ] 5.5 Wire the protected-action gate to unsigned-in mission completion; verify the sign-in prompt appears and no stamp is recorded
- [ ] 5.6 Document mission criteria in README; verify a demo run earns a stamp using the documented steps

## 6. Marketplace mock (marketplace)

- [ ] 6.1 Implement `/marketplace` with product name, image, price label, category, and community, plus an empty state; verify seeded products render with those fields
- [ ] 6.2 Implement category and community filters; verify unit tests cover single-filter, combined-filter, and no-result cases
- [ ] 6.3 Implement `/marketplace/[id]` with description, community story, and a demo-only label; verify a test asserts no payment form is rendered
- [ ] 6.4 Implement purchase-related controls that show a demo-only notice and never start checkout; verify a component test confirms no checkout state after activation
- [ ] 6.5 Implement steward product add/edit scoped to their own community; verify own save is visible in the marketplace and cross-community edit is rejected
- [ ] 6.6 Document that the marketplace is non-transactional and list product categories in README; verify the UI text matches the docs

## 7. Donation drives (donation-drives)

- [ ] 7.1 Implement `/activities` with title, organizer, community, date/location, and summary, plus an empty state; verify seeded activities render with those fields
- [ ] 7.2 Implement `/activities/[id]` with goal, impact explanation, joining instructions, and an online fallback; verify component tests cover physical and online activities
- [ ] 7.3 Implement the join action that records a signed-in visitor and updates the UI to "Joined"; verify the browser flow and a persistence test after sign-out/sign-in
- [ ] 7.4 Enforce no duplicate joins and apply the protected-action gate for unsigned-in users; verify both scenarios in Vitest
- [ ] 7.5 Implement steward activity create/edit scoped to their own community; verify own creation is visible publicly and cross-community creation is rejected
- [ ] 7.6 Document the join flow and activity fields in README; verify a demo run matches the documented behavior

## 8. Integration and demo readiness

- [ ] 8.1 Run `npm run check`, `npm test`, and `npm run build`; verify all pass with no type errors or failing tests
- [ ] 8.2 Smoke-test all public routes on the Vercel preview deployment; verify seeded content appears and the browser console has no errors
- [ ] 8.3 Smoke-test visitor sign-in, stamp earning, activity joining, and persistence after sign-out/sign-in; verify each action succeeds on the preview deployment
- [ ] 8.4 Smoke-test two steward accounts editing their own content and attempting cross-community edits; verify own saves appear publicly and cross-community saves are rejected
- [ ] 8.5 Verify README setup steps, seed data, and demo credentials match the deployed preview
- [ ] 8.6 Record a short demo walkthrough covering directory, calendar, passport, marketplace, and donation drives; verify the recording plays without errors

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
