# Proposal

## Why

Indigenous communities in Malaysia have rich, living cultures that are often hard for the general public to discover, understand, and support; existing information is scattered and rarely presented from the communities' own perspective. In this 7-day hackathon we need a focused MVP that lets the public explore communities and take small, meaningful actions, while giving community representatives a simple way to share their own stories and activities.

## What Changes

- **Goal**: Build a Malaysia-first discovery website that connects the general public with indigenous communities through culture, celebrations, support, and learning — delivered as a demo-ready MVP within 7 days.
- **Project overview**: A SvelteKit website backed by Supabase with two user groups:
  - **General public**: browse community profiles, explore a festive-season calendar, collect digital stamps through a "learning passport", browse a mock marketplace, and join donation/NGO activities.
  - **Indigenous community representatives**: sign in as community stewards and manage their own community's profile and contributions (festivals, products, and activities).
- Introduce a searchable community directory with profile pages describing location, culture, language, and how to visit or contact the community.
- Add a festive seasons calendar that marks special dates and explains how each community celebrates them.
- Add a gamified "learning passport" where visitors complete missions and collect digital stamps.
- Add a **mock** marketplace showcasing traditional clothes, accessories, souvenirs, and preserved food; product browsing only, with no real checkout or payments.
- Add donation drive / NGO activity posts that public users can join or express interest in.
- Add role-aware accounts so steward edits are limited to their own community and visitor progress is persisted.
- Out of scope for this MVP: real payments and fulfilment, direct messaging, verified government records, nationwide coverage of all communities, and native mobile apps.

## Capabilities

### New Capabilities

- `identity-and-roles`: Sign-in and role handling for the two user groups — general public visitors and community stewards scoped to a single community — including persisted visitor progress and authorization for steward edits.
- `community-directory`: Public browsing, search, and filtering of Malaysia indigenous community profiles, plus a detail page for each community.
- `festival-calendar`: Seasonal celebration and holiday entries with dates, descriptions, and "how it is celebrated" notes, filterable by community and month.
- `learning-passport`: Missions and digital stamps earned by public users, with per-user progress and a visible passport view.
- `marketplace`: Mock product listings attributed to a community (traditional clothing/accessories, souvenirs, preserved food) with browsing and no real transactions.
- `donation-drives`: Donation drive and NGO activity posts with details and a join/interest action recorded for signed-in public users.

### Modified Capabilities

- None. This is a greenfield project with no existing specs.

## Impact

- New SvelteKit application (TypeScript) with routes for the directory, community detail pages, festival calendar, learning passport, marketplace, donation drives, and sign-in/steward area.
- New Supabase project: Postgres tables for communities, profiles/roles, festivals, passport missions and stamps, marketplace products, donation activities and joins; Supabase Auth and storage for images.
- New Vitest test suite covering requirement-level behavior and key UI logic.
- Deployment to Vercel with environment-based Supabase configuration; seed data for a small set of Malaysia indigenous communities so the demo is populated.
