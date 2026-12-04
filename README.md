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
`supabase/migrations/` in timestamp order, and then runs `supabase/seed.sql`.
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
environment. At this project stage, the sign-in UI is a later OpenSpec task, so
the accounts exist in Supabase Auth even if the website does not yet expose a
complete sign-in flow.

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
