# jom-bina
Jom Bina Hackathon 2026 - Team High IQ Beings


Jom Bina is a demo web app for discovering Malaysia's Indigenous communities,
learning about their cultural celebrations, exploring community products, and
finding community-led activities. Community stewards are intended to manage
content for their own community only.

This repository is the SvelteKit + TypeScript application for the Jom Bina
Hackathon 2026 project.

## Prerequisites

Install these tools before setting up a fresh clone:

- **Node.js 22.17.0 or newer.** The repository uses `engine-strict=true`, so npm
  will stop an install on an unsupported Node.js version. Use a current LTS
  release that satisfies `package.json`.
- **npm**, which is included with Node.js. Use the committed `package-lock.json`
  and `npm ci` rather than `npm install` for a reproducible install.
- **Docker Desktop** (or another Docker-compatible container runtime) to run
  the local Supabase stack. Keep the container runtime running while using the
  local database.

The Supabase CLI is invoked at the pinned version `3.5.0` by the `db:*` npm
scripts. It is downloaded by `npx` when first needed; a separate global CLI
installation is not required.

## Fresh-clone local setup

Run these commands from the repository root:

```sh
git clone <repository-url>
cd <cloned-repository-directory>
npm ci
```

Start the local Supabase services and build the database from the committed
migrations and seed data:

```sh
npm run db:start
npm run db:reset
```

`db:reset` recreates the **local** database, applies every SQL migration in
`supabase/migrations/` in timestamp order, runs `supabase/seed.sql`, and then
uploads the demo product images from `supabase/seed-assets/` into the
`public-images` Storage bucket.
It is intentionally destructive to local database data. Do not use this reset
workflow against a shared or production database.

### Seeding a hosted Supabase project's images

The image upload step does not run against a hosted project automatically: the
migrations and `seed.sql` create the product rows (and their `image_path`
values), but the image files themselves must be uploaded once by hand, or the
marketplace shows broken images. From the Supabase Dashboard of the hosted
project, copy the project URL and the service role key
(**Settings → API**), then run from the repository root:

```sh
SUPABASE_URL=https://your-project.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key \
node scripts/seed-images.mjs
```

The script is idempotent: re-running replaces the existing objects. Pass the
service role key only through the environment; it is a secret and must never
be committed or placed in a `PUBLIC_` variable. When neither variable is set,
the script uploads to the local stack with the local demo service key, which
is what `npm run db:reset` relies on.

The current migrations are applied in this order:

1. `20261203144438_initial_schema.sql` — creates the core community, profile,
   festival, product, activity, join, mission, and stamp tables.
2. `20261203145507_add_role_enum_indexes_storage_and_rls.sql` — adds the role
   enum, indexes, public image bucket, and Row Level Security policies.
3. `20261204182842_reconcile_four_role_model.sql` — reconciles the schema for
   the four-role model, adding organisations, applications, verification
   states, user QR tokens, and updated access policies.
4. `20261205103000_activity_join_withdraw.sql` — adds the policy that lets a
   signed-in account withdraw its own donation drive participation.
5. `20261205120000_add_product_moderation.sql` — adds marketplace product
   moderation: steward submissions start as pending, and only admin-approved
   products are publicly listed.
6. `20261205152438_add_passport_qr_lookup_rpc.sql` — adds a safe lookup function
   that lets a signed-in steward confirm a passport QR token when awarding a stamp.
7. `20261205163000_allow_seed_product_inserts.sql` — lets the seed data load
   catalogue products without a signed-in steward session, because seed runs
   happen outside the app.
8. `20261206120000_add_festival_suggestions.sql` — adds the festival
   suggestion workflow: ordinary signed-in users can propose new festivals or
   edits, which stay pending until the community's steward reviews them.
9. `20261206153000_add_mission_review_comment.sql` — adds a review comment to
   missions so admins can explain approve and reject decisions to stewards.
10. `20261206171000_add_product_review_comment.sql` — adds a review comment to
   products so admins can explain approve and reject decisions to stewards.
11. `20261206170001_add_festival_suggestion_review.sql` — adds the atomic
   steward review step: only the community's linked steward can approve or
   reject a suggestion, and an approval applies the festival creation or edit
   in the same database operation. (Renamed from timestamp 20261206170000,
   which collided with the mission type migration.)
12. `20261206173000_add_mission_type.sql` — adds a mission type, such as
   traditional games or traditional food, so missions describe the kind of
   cultural activity to complete.
13. `20261206190000_add_festival_delete.sql` — adds the policy that lets a
   community's linked steward delete their own community's festival; the
   deletion removes the calendar entry immediately and takes any pending
   edit suggestions for it with it.
14. `20261206200000_allow_partial_edit_suggestions.sql` — lets an edit
   suggestion store unchanged fields as null so the steward review applies
   only the proposed changes, matching the suggestion form's "leave a field
   empty to keep its current value" behaviour.
15. `20261206210000_fix_edit_suggestion_date_or_season.sql` — fixes the
   steward review so a proposed date-or-season change replaces the
   festival's stored pair; before, a date-to-season (or season-to-date)
   edit could never be approved.
16. `20261206220000_drive_delete_and_join_counts.sql` — adds the admin-only
   donation drive deletion policy and the aggregate participation count
   function used by the NGO and admin management views.
17. `20261206231500_expose_join_counts_rpc.sql` — recreates the participation
   count function in the public schema so the Supabase API can execute it
   (PostgREST exposes only public functions, which is why counts previously
   stayed at zero).
18. `20261206235000_grant_activities_delete.sql` — grants the delete
   privilege on donation drives so the existing admin-only deletion policy
   can actually run; without this grant every admin delete failed with a
   database permission error.
19. `20261206180000_add_mission_progress.sql` — adds self-reported mission
    progress so users can mark missions as in progress; earned stamps still
    decide completion.
20. `20261207100000_add_mission_progress_update_policy.sql` — adds the update
    policy for mission progress so re-marking a mission in progress works
    under Row Level Security.
21. `20261207110000_add_mission_created_at.sql` — records when each mission
    was submitted so stewards see their submissions newest first.
22. `20261207120000_ensure_public_images_bucket.sql` — recreates the
    public-images bucket when a database rebuild lost it, so product and
    festival images resolve again.
23. `20261207130000_add_steward_application_statement.sql` — adds the statement
    of connection, applicant name snapshot, and review comment to steward
    applications so admins can make and explain their decision.
22. `20261207140000_add_mission_admin_delete.sql` — grants admins the delete
    privilege and policy on missions so an admin can delete any mission;
    the database cascade removes its earned stamps and progress records.
23. `20261207150000_add_mission_suggestions.sql` — adds steward mission
    suggestions: a steward proposes an edit or deletion for a mission in
    their community, stored as pending fields on the mission itself and
    applied only after an admin decision.
24. `20261207160000_add_mission_suggestion_review.sql` — adds the atomic
    admin review of steward mission suggestions: only an admin can approve
    or reject, an approved edit replaces the mission content and marks it
    approved, an approved deletion removes the mission with its stamps and
    progress records, and a rejection requires a reason for the steward.
25. `20261207190000_fix_mission_suggestion_param_ambiguity.sql` — renames the
    `suggest_mission_change` function's parameters with a `p_` prefix so they
    cannot collide with the `missions` columns they write; the collision made
    every mission edit/deletion suggestion fail with a database "ambiguous
    column" error.

The seed file runs after the migrations because `[db.seed]` is enabled in
`supabase/config.toml` and points to `./seed.sql`.

Copy the environment template and fill it with the local Supabase connection
values:

```sh
cp .env.example .env
npm run db:status
```

In the status output, copy:

- `API URL` into `PUBLIC_SUPABASE_URL` in `.env` (normally
  `http://127.0.0.1:54321`).
- The local `anon key` into `PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env`. The
  local CLI still labels this value `anon key`; it is the public client key for
  the local project and belongs in the application's publishable-key setting.

Only the URL and public client key belong in these `PUBLIC_` variables. Never
copy a secret key, service-role key, database password, or access token into
`.env` under a `PUBLIC_` name. The `.env` file is ignored by Git; do not commit
it.

Start the application:

```sh
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The
Supabase Studio dashboard is normally available at
`http://127.0.0.1:54323` while the local stack is running.

### Useful local commands

| Command | Purpose |
| --- | --- |
| `npm run db:start` | Start the local Supabase services. |
| `npm run db:reset` | Recreate the local database, apply migrations, and load the demo seed. Existing local database data is deleted. |
| `npm run db:status` | Show local Supabase URLs and keys. |
| `npm run db:stop` | Stop the local Supabase services. |
| `npm run dev` | Start the SvelteKit development server. |
| `npm run check` | Run SvelteKit and TypeScript checks. |
| `npm test` | Run the Vitest test suite once. |
| `npm run build` | Create a production build. |

To inspect or verify the seeded records, open Supabase Studio, go to its SQL
Editor, and run the contents of `supabase/verify_seed.sql`. The script checks
the seeded catalogues and account profiles, then switches to the `anon` role
to verify public catalogue reads. It rolls back its transaction and does not
change the seed data.

The local seed is configured in `supabase/config.toml`; adding a migration to
`supabase/migrations/` makes it part of the next `npm run db:reset`. Keep
migration filenames timestamped and do not edit migrations that have already
been applied to a shared database.

## Demo accounts

`supabase/seed.sql` creates the following local-only Supabase Auth accounts.
They all use the same demo password:

**Password:** `JomBinaDemo2026!`

| Role | Email | Scope |
| --- | --- | --- |
| User | `demo.user@jom-bina.test` | Personal account, no community or organisation scope |
| Admin | `demo.admin@jom-bina.test` | Platform-wide verification access |
| NGO | `demo.ngo@jom-bina.test` | Jom Bina Demo NGO |
| Steward | `steward.mahmeri@jom-bina.test` | Mah Meri |
| Steward | `steward.semai@jom-bina.test` | Semai |
| Steward | `steward.temuan@jom-bina.test` | Temuan |
| Steward | `steward.jakun@jom-bina.test` | Jakun |

These credentials are for disposable local/demo databases only. The seed
contains illustrative profiles and demo catalogue records; it must not be
used to create accounts or publish unreviewed cultural information in a
production project. Replace the shared password before using any non-local
environment.

## User journeys

The website currently implements registration, sign-in, and sign-out. Every
page other than the sign-in and registration pages requires a signed-in
account; unauthenticated visitors are redirected to **Sign in** with their
original destination preserved in the address.

### Regular user

1. Open the website and select **Register**.
2. Enter a **Name**, **Email address**, and **Password** (at least 8
   characters), then choose **Create account**.
3. Sign in from the **Sign-in** page with the same email address and password.
4. The home page ("Discover Indigenous cultures in Malaysia") shows the
   signed-in app shell with navigation for **Calendar**, **Passport**,
   **Missions**, **Marketplace**, and **Donation Drives**.
5. First sign-in creates a `user_profiles` record with the `user` role
   automatically; no community or organisation scope is assigned.
6. Open **Passport** to see the personal QR code and stamp progress, or
   **Missions** to browse approved missions and mark one as **In Progress**.
   Missions verified by a steward show as **Completed** with the earn date.
7. Choose **Sign out** in the header to end the session.

Demo account: `demo.user@jom-bina.test`.

### Becoming a steward

Steward accounts cannot be registered directly. A signed-in `user` opens
**Apply to be a steward** (`/steward/apply`), a dashboard with two tiles:
**New application** (choose one community to represent and write a statement of
connection of at least 20 characters) and **Your applications** (review status
history). The application
stays pending with the role unchanged until an admin reviews it in the Admin
Dashboard under **Steward applications**. Approval promotes the account to a
steward linked to that community; rejection requires an admin comment that the
applicant can read on the application page. Seeded steward accounts
(`steward.mahmeri@jom-bina.test` and friends) exist for demo purposes.

### Steward

1. Sign in with a seeded steward account, for example
   `steward.mahmeri@jom-bina.test` (Mah Meri community).
2. The profile record loaded from the database carries the `steward` role and
   the linked community, so steward actions are scoped to that one community.
3. Community profile editing is no longer part of the product scope; stewards
   can browse the signed-in app like regular users today.
4. Besides the regular navigation, the header shows three extra links for
   stewards: **Steward Dashboard**, **Manage products**, and **Manage
   festivals**.
5. Open **Manage products** (header link, or the **Manage products** button on
   the Marketplace page) to list, add, edit, and delete products for the
   linked community only. New products and edits to approved products await
   admin approval before becoming public. **Manage festivals** works the same
   way for the community's calendar entries (see
   [Festival calendar workflow](#festival-calendar-workflow)).

### Marketplace

The marketplace is **non-transactional**: it is a demonstration catalogue
only. No checkout exists, no order can be placed, and no payment details are
ever requested or collected.

Every signed-in user can browse `/marketplace` and `/marketplace/[id]`;
visitors who are not signed in are redirected to sign in. Product fields are
name, optional image, price label (display text), category, community,
description, and community story. Listing and detail pages label the
marketplace as a demo, and the product page's "Buy this product (demo)"
control only shows a demonstration notice.

Product categories available in the steward form (demo data uses Handicrafts,
Traditional Art, and Home Decor):

- **Handicrafts** — woven baskets, betel boxes, and other handmade items.
- **Traditional Art** — carvings and masks tied to cultural traditions.
- **Home Decor** — mats and household items with traditional weaving.
- **Clothing** — traditional garments and textiles.
- **Accessories** — beads, jewellery, and small craft items.
- **Food** — preserved and traditional food items.

Steward workflow: open the **Marketplace** page, choose **Manage products**
(only stewards see this button), and from the management page:

1. Choose **Add a product**, fill in the required fields, and submit; the
   product is stored as *pending* and is not publicly visible.
2. An admin reviews the product on the **Product approvals** page at
   `/admin/products` (reachable from the Admin Dashboard); only approved
   products appear in the marketplace.
3. Editing an approved product keeps the approved version public while the
   edit awaits admin review. Editing a pending or rejected product updates it
   in place and it stays unpublished until approved.
4. Deleting a product removes it from the marketplace and its detail page.
5. All management actions are rejected for products belonging to another
   community, both in the UI and by Row Level Security at the database.

### NGO

1. Sign in with `demo.ngo@jom-bina.test` (Jom Bina Demo NGO).
2. The database profile carries the `ngo` role and the linked organisation, so
   donation-drive management will be scoped to that organisation (task 7.5).
3. NGO accounts can browse the signed-in app like regular users today.

### Admin

1. Sign in with `demo.admin@jom-bina.test`.
2. The database profile carries the `admin` role, granting platform-wide
   verification access for steward/NGO applications, missions, and donation
   drives once those flows are implemented (tasks 5.3 and 7.6).
3. Open the **Admin Dashboard** (`/admin`) and choose **Product approvals** to
   review steward product submissions and pending edits: approving a new
   product makes it public, approving an edit replaces the public values, and
   rejecting keeps the product or the previous values unpublished. A comment
   is required when rejecting so the steward knows what to fix.
4. Admins can browse the signed-in app like regular users today.

## Learning passport

The Learning Passport is available at `/passport` for signed-in `user` and `steward` accounts. NGO and admin accounts do not have a personal passport. Every passport page requires a signed-in account: opening `/passport`, `/passport/missions`, or the scanned award URL without signing in redirects to **Sign in** and returns to the original page afterwards.

- **Missions:** only admin-approved missions appear in the passport catalog. Each mission shows the title, mission type, community, completion criteria, stamp label, and progress state. The **Missions** page offers **Mission type** and **Community** filters to search the listing.
- **Mission criteria:** a mission's completion criteria describe exactly what a user must do (for example, "attend and check in with a steward"). Users read the criteria before starting; the steward confirms the criteria were met when awarding.
- **Self-reported progress:** on the Missions page, users mark a mission as **In Progress** while working on it and back to **Not Started** if needed. A mission awarded by a steward always shows as **Completed** with the earn date, regardless of the self-reported state.
- **Passport QR/token:** the passport page shows a personal QR code button and the passport token as a backup. The QR encodes the award page URL with the user's token.
- **Verification flow (steward):**
  1. The user completes a mission and opens their passport QR code.
  2. The steward scans the QR code (or opens the encoded link, or enters the token manually at `/steward/award-stamp`). Scanning requires a signed-in steward; an unsigned-in scanner is asked to sign in first and lands back on the award page with the token pre-filled.
  3. The award page shows a scan confirmation with the token and lists **only the steward's own community's** approved missions; the steward selects the one the user completed.
  4. Submitting awards the stamp with the earn date and awarding steward. The server re-checks that the mission belongs to the steward's community, so stamps can only be awarded from the steward's representative community.
- **No duplicates:** if the same mission is awarded again to the same user, the system keeps one stamp and shows a clear message.
- **Steward mission creation:** stewards use **Create a mission** in the Steward Dashboard to submit new missions for their linked community. New missions stay pending until an admin reviews them.
- **Admin review:** admins use the **Admin Dashboard** (`/admin`) and open **Mission approvals** to approve or reject pending missions. When rejecting a mission, the admin must add a reason so the steward can see what to fix.
- **Admin editing and deletion:** the admin missions page lists missions in every status from every community. An admin can edit a mission's title, mission type, description, completion criteria, and stamp label; the edit applies immediately and keeps the mission's current status. **Delete mission** removes the mission together with its earned stamps and progress records after a confirmation prompt. Only admins can edit or delete missions directly; steward edits and deletions go through suggestions that an admin must approve.
- **Steward feedback:** stewards can open **Submitted missions** in the Steward Dashboard to see review status and the admin's comment.
- **Steward suggestions:** stewards cannot edit or delete a mission directly. From **Submitted missions**, a steward of the mission's community can suggest an **edit** (with proposed title, mission type, description, completion criteria, and stamp label) or a **deletion** for any mission in their community, regardless of who submitted it. A suggestion is stored as pending and changes nothing publicly; only one suggestion can be pending per mission, and a suggestion can never move a mission to another community. The steward sees the suggestion's status there, including the admin's reason when it is rejected.
- **Admin review of suggestions:** admins review pending steward suggestions in the **Pending mission suggestions** queue on the mission management page (`/admin/missions`). Approving an **edit** suggestion replaces the mission's content with the suggested values and marks the mission approved — the admin decision is itself verification, so this is also how a rejected mission returns to the catalog. Approving a **deletion** suggestion removes the mission together with its progress records and earned stamps, and passport progress counts update accordingly. **Reject suggestion** keeps the mission unchanged and requires a reason, which is shown to the suggesting steward on **Submitted missions**. Only admins can decide suggestions; steward, user, NGO, and anonymous attempts are rejected by server validation and Row Level Security.

## Authentication setup

Authentication uses Supabase Auth email and password sessions through
`@supabase/ssr`:

- **Registration** (`/auth/register`): creates the Supabase Auth account with
  the entered name stored in `full_name` user metadata.
- **Sign-in** (`/auth/sign-in`): exchanges email and password for a cookie
  session. If you arrive from a redirect, you are returned to the original
  page after signing in.
- **Sign-out** (`/auth/sign-out`): clears the session and returns to the home
  page.
- **Server-side session validation**: every request validates the session
  against Supabase (`auth.getUser()`), and role/scope data is always read from
  the `user_profiles` table, never from browser input.

Row Level Security policies in `supabase/migrations/` enforce the same role
and scope rules at the database boundary; the application checks are an
additional layer, not a replacement.

## Festival calendar workflow

The festival calendar shows each participating community's celebrations in a
month grid or a chronological list, with a detail page per festival, direct
steward management, and an ordinary-user suggestion workflow.

### Festival fields

A festival record stores the community it belongs to, its name, description,
how-it-is-celebrated explanation, an optional image, and timing information
through **exactly one** of two fields:

| Field | Meaning | Rules |
| --- | --- | --- |
| `event_date` | An exact Gregorian calendar date | Stored as a date-only value (`YYYY-MM-DD`, e.g. `2027-05-22`); timestamps are rejected. Dates are formatted without timezone shifts, e.g. `22 May 2027`. |
| `season` | A free-text seasonal or approximate description | Displayed exactly as stored, e.g. `Around March–April; confirm the annual date with organisers`. The system never converts a lunar or culturally determined period into a Gregorian date. |

Filling in both fields, or leaving both empty, is rejected by form
validation and by the database constraint
`festivals_date_or_season_check`. Field length limits are 120 characters for
the name, 200 for the season, and 3,000 for the description and
celebration explanation.

### Exact-date versus seasonal festivals

- **Exact-date festivals** appear on their day in the month grid, in the
  chronological list, and with their formatted date on the detail page.
- **Seasonal festivals** never appear on a calendar day. They are shown in a
  separate **Seasonal festivals** section under the dated results, with their
  stored seasonal text and community. The page explains that seasonal
  entries have no fixed month and are not part of the selected month's
  dated results.

### Month/year filtering and recurrence

The calendar opens on the current month and year (in Malaysian time) and
supports previous/next month navigation across year boundaries. Results
combine the selected month/year and community filter using AND logic for
dated festivals: only festivals whose date falls within the selected month
and year and whose community matches the filter are shown. Seasonal entries
are filtered by community only, never by month/year. Switching between the
month grid and the chronological list keeps the selected month, year, and
community filter, and every festival sharing the same date is shown.

**Recurrence limitation:** the app does **not** repeat a dated festival in
later years. A stored date is the date of that one occurrence; the festival
does not appear again in another year until the steward updates its date.
Dated results with no matches show an empty state, and a **Clear community
filter** control restores all communities.

### Optional images

Festival images are optional. A festival without an image is created,
displayed, and edited normally, and its detail page shows the text
information with no broken-image error (an image that fails to load is also
handled gracefully). Stewards can upload, replace, or remove an image in
the `public-images` bucket using a community-scoped path; uploads accept
JPEG, PNG, or WebP files up to 5 MiB, and anything else is rejected with an
explanation of the supported formats. Ordinary-user suggestions cannot
upload or change images; a steward may add or change an image while
reviewing a suggestion or during direct management.

### Routes and navigation

| Route | Who sees it | Purpose |
| --- | --- | --- |
| `/calendar` | All signed-in users | Month grid and chronological list with community filter, month navigation, and the **Suggest a festival** action. |
| `/calendar/[id]` | All signed-in users | Festival detail page (name, community, date or season, description, how it is celebrated) with the **Suggest an edit to this festival** action; unknown IDs return a not-found page. |
| `/calendar/suggest` | `user` role | Suggest a new festival for a community. |
| `/steward/festivals` | Linked stewards | List their own community's festivals, with **Add a festival**, **Review suggestions**, and per-festival **Delete** (with confirmation). |
| `/steward/festivals/new` | Linked stewards | Create a festival for their linked community. |
| `/steward/festivals/[id]/edit` | Linked stewards | Edit one of their own community's festivals, including image upload, replacement, and removal. |
| `/steward/festivals/suggestions` | Linked stewards | Review pending suggestions for their community. |

### Steward management and immediate publication

A steward signs in and opens **Manage festivals** in the header
(`/steward/festivals`). The managed community is always taken from the
authenticated steward profile, never from the form, and Row Level Security
(`festivals_steward_insert`, `festivals_steward_update`,
`festivals_steward_delete`) rejects writes to any other community.

**Festival management needs no admin approval.** A steward's successful
create or edit is published immediately: the saved festival or change
appears in the community calendar as soon as the save succeeds, with a
confirmation shown in the management list. A submission is rejected when
both or neither of the date and season fields are filled, when a required
text field is missing, or when the image is not JPEG/PNG/WebP or exceeds
5 MiB.

**Deleting a festival is immediate and irreversible.** A steward deletes
one of their own community's festivals from the management list by
choosing **Delete** and confirming the prompt. The festival disappears
from the public calendar at once, and any pending edit suggestions for it
are removed with it (a suggestion for a deleted festival can no longer be
applied). Deleting another community's festival is rejected.

### Ordinary-user suggestion workflow

Signed-in accounts with the `user` role can propose calendar content
without changing anything that is already published:

1. **Suggest a new festival** from `/calendar` (choose **Suggest a
   festival**): pick a community, then fill in the proposed name,
   description, celebration explanation, and exactly one of an exact date
   or a seasonal description. An optional note for the steward (up to 1,000
   characters) can share the source or context.
2. **Suggest an edit** from a festival detail page (choose **Suggest an
   edit to this festival**): leave a field empty to keep its current value;
   at least one supported text field must be changed. A suggestion can
   never change a festival's community assignment or image.
3. Suggestions are stored with `pending` status in `festival_suggestions`
   and do not modify the published `festivals` table. The public calendar
   is unchanged until the community's steward approves the suggestion.
   Ordinary users cannot write to `festivals` at all under RLS, and each
   submitter can read only their own suggestions.

Non-user roles (stewards, NGOs, admins) manage festivals directly instead
of using the suggestion forms; their suggestion submissions are rejected.

### Steward review rules

A steward reviews their community's pending suggestions at
`/steward/festivals/suggestions`:

- Only the steward linked to the suggestion's community can read or review
  it; other stewards' queues and unrelated users cannot see pending
  suggestions.
- **Approve:** a new-festival suggestion creates a published festival, and
  an edit suggestion applies its proposed changes to the target festival.
  The decision and the application happen together in one atomic database
  operation (`public.review_festival_suggestion`), which also re-checks
  the steward's community scope.
- **Reject:** the calendar stays unchanged.
- Each review records the status, submitter, reviewer, and review
  timestamp. A suggestion that is already approved or rejected cannot be
  reviewed a second time.

Run `npm run db:reset` to apply all migrations and the demo seed. The
relevant demo accounts are listed under [Demo accounts](#demo-accounts)
(`demo.user@jom-bina.test` for suggestions, and a steward account such as
`steward.mahmeri@jom-bina.test` for festival management and review).

## Donation drives workflow

Donation drives let verified NGO organisations publish community-led
initiatives that signed-in users can join. No money is collected; joining
records participation only.

### Routes and navigation

| Route | Who sees it | Purpose |
| --- | --- | --- |
| `/activities` | All signed-in users | Lists published drives with title, organising NGO, community, date, location, and summary. NGO accounts also see **New donation drive**; admins see **Verify pending donation drives**. |
| `/activities/[id]` | All signed-in users | Drive details (goal, impact explanation, joining instructions, date/location) plus the **Join** / **Joined — withdraw** control. |
| `/activities/new` | NGO accounts only | Create form for a drive belonging to the NGO's own organisation. |
| `/activities/[id]/edit` | NGO accounts only | Edit form for one of the NGO's own drives. |
| `/activities/verify` | Admin accounts only | Review pending submissions with **Approve** and **Reject** controls; **Delete** removes a drive (with a confirmation prompt) and its participation records. |

### Required donation drive information

A submission needs a community, title, summary, donation goal, impact
explanation, joining instructions, and either an event date or a location.
A drive with no date and no location is invalid; an online drive states its
online participation note in the location field. Validation runs on the
server before any database write.

### Verification statuses

| Status | Meaning |
| --- | --- |
| `pending` | Submitted by an NGO (new or edited) and waiting for admin review. Not publicly visible. |
| `approved` | Verified by an admin and publicly visible on `/activities`. |
| `rejected` | Not approved by an admin. Remains invisible to the public. |

### NGO organisation scope

An NGO account's `user_profiles.organisation_id` links it to exactly one
organisation. In the **Your organisation's submissions** section, each drive
shows an aggregate **Participants** count maintained from the participation
records; counts never expose individual participant identities and are
restricted to the organisation's own drives (admins see counts for the
published list). Drive creation and editing always attach that organisation ID
from the server-side profile, never from the form, and Row Level Security
policies (`activities_ngo_insert`, `activities_ngo_update`,
`activities_owner_read`) reject writes to another organisation's drives.

### Participation records

Joining inserts one row per user and drive in `activity_joins`; the composite
primary key makes duplicate joins idempotent. Withdrawing deletes only the
signed-in user's own row (`activity_joins_owner_delete` policy added by
migration `20261205103000_activity_join_withdraw.sql`). Participation is only
possible on `approved` drives, enforced by the `activity_joins_user_insert`
policy. Records persist across sign-out and sign-in.

### Workflow

1. **NGO creates a drive:** sign in as `demo.ngo@jom-bina.test`, open
   `/activities`, choose **New donation drive**, complete the form, and
   **Submit for verification**. The drive enters `pending` and is not public.
2. **Admin verifies:** sign in as `demo.admin@jom-bina.test`, open
   `/activities`, choose **Verify pending donation drives**, review each
   submission, then **Approve** or **Reject** it. Approved drives become
   public; rejected drives stay unpublished.
3. **User discovers a drive:** any signed-in account sees approved drives on
   `/activities` and their details on `/activities/[id]`.
4. **User joins and withdraws:** on the drive detail page, choose **Join**;
   the page confirms and shows **Joined — withdraw**. Choosing it again
   removes the participation record and restores **Join**. The NGO's
   Participants count updates on the next listing visit because the server
   re-queries the database each time.
5. **Admin deletes a drive (optional):** in the verification view, choose
   **Delete** and confirm. The drive and its participation records are
   removed immediately from every listing; a failure message is shown and
   the drive stays listed if deletion fails.

### Database and seed notes

Run `npm run db:reset` to apply all migrations and the demo seed. The seed
creates four approved demo drives organised by the Jom Bina Demo NGO.
The relevant demo accounts are listed under [Demo accounts](#demo-accounts)
(`demo.ngo@jom-bina.test`, `demo.admin@jom-bina.test`, and
`demo.user@jom-bina.test`).

## Environment variables

The application reads only these public Supabase settings:

| Variable | Description | Local value |
| --- | --- | --- |
| `PUBLIC_SUPABASE_URL` | Supabase project API URL | `http://127.0.0.1:54321` |
| `PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable/public anon key | Copy the local `anon key` from `npm run db:status` |

For a hosted Supabase project, obtain the corresponding values from that
project's **Connect** panel and put them in your uncommitted `.env` file. Do not
use a production project's credentials for local demo data. Vercel Preview and
Production environment configuration is documented separately in
[`docs/vercel-deployment.md`](docs/vercel-deployment.md).

## Project checks

Before opening a pull request, run all three project checks from the
repository root:

```sh
npm run check
npm test
npm run build
```

A fresh setup should not require editing tracked files, installing global
packages, or creating missing project configuration by hand. If setup fails,
check that the supported Node.js version is active, the Docker-compatible
runtime is running, `.env` contains both public Supabase values, and the
