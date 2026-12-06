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
5. `20261206220000_drive_delete_and_join_counts.sql` — adds the admin-only
   donation drive deletion policy and the aggregate participation count
   function used by the NGO and admin management views.
6. `20261206231500_expose_join_counts_rpc.sql` — recreates the participation
   count function in the public schema so the Supabase API can execute it
   (PostgREST exposes only public functions, which is why counts previously
   stayed at zero).
5. `20261205120000_add_product_moderation.sql` — adds marketplace product
   moderation: steward submissions start as pending, and only admin-approved
   products are publicly listed.
6. `20261205152438_add_passport_qr_lookup_rpc.sql` — adds a safe lookup function
   that lets a signed-in steward confirm a passport QR token when awarding a stamp.
7. `20261205163000_allow_seed_product_inserts.sql` — lets the seed data load
   catalogue products without a signed-in steward session, because seed runs
   happen outside the app.
8. `20261206153000_add_mission_review_comment.sql` — adds a review comment to
   missions so admins can explain approve and reject decisions to stewards.
9. `20261206170000_add_mission_type.sql` — adds a mission type, such as
   traditional games or traditional food, so missions describe the kind of
   cultural activity to complete.
10. `20261206171000_add_product_review_comment.sql` — adds a review comment to
   products so admins can explain approve and reject decisions to stewards.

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
3. Sign in from the **Sign in** page with the same email address and password.
4. The home page ("Discover Indigenous cultures in Malaysia") shows the
   signed-in app shell with navigation for **Communities**, **Calendar**,
   **Passport**, **Marketplace**, and **Donation Drives**.
5. First sign-in creates a `user_profiles` record with the `user` role
   automatically; no community or organisation scope is assigned.
6. Choose **Sign out** in the header to end the session.

Demo account: `demo.user@jom-bina.test`.

### Steward

1. Sign in with a seeded steward account, for example
   `steward.mahmeri@jom-bina.test` (Mah Meri community).
2. The profile record loaded from the database carries the `steward` role and
   the linked community, so steward actions are scoped to that one community.
3. Community editing is currently a later OpenSpec task (task 3.5); stewards
   can browse the signed-in app like regular users today.
4. Open the **Marketplace** page and choose **Manage products** to list, add,
   edit, and delete products for the linked community only. New products and
   edits to approved products await admin approval before becoming public.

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

The Learning Passport is available at `/passport` for signed-in `user` and `steward` accounts. NGO and admin accounts do not have a personal passport.

- **Missions:** only admin-approved missions appear in the passport catalog. Each mission shows the title, community, completion criteria, and stamp label.
- **Passport QR/token:** the passport page shows a personal QR code button and the passport token as a backup. A steward can scan the QR code or enter the token to verify mission completion.
- **Stamp awarding:** stewards use the **Steward Dashboard** (`/steward`) and open **Award a stamp** to select an approved mission and submit the user's passport token. The system awards the stamp once and records the earn date.
- **No duplicates:** if the same mission is awarded again to the same user, the system keeps one stamp and shows a clear message.
- **Steward mission creation:** stewards use **Create a mission** in the Steward Dashboard to submit new missions for their linked community. New missions stay pending until an admin reviews them.
- **Admin review:** admins use the **Admin Dashboard** (`/admin`) and open **Mission approvals** to approve or reject pending missions. When rejecting a mission, the admin must add a reason so the steward can see what to fix.
- **Steward feedback:** stewards can open **Submitted missions** in the Steward Dashboard to see review status and the admin's comment.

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
Supabase services have started successfully.
