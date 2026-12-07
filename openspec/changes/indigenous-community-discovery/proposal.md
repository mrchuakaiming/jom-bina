# Proposal

## Why

- **The general public** needs an easy way to discover Malaysia’s indigenous communities, their celebrations, and ways to support them, because information is scattered and often not told from the communities’ own perspective.
- **Indigenous community representatives** need a simple way to share their own community stories, festivals, products, and activities, so that people can learn from accurate information and take respectful, meaningful action.

## Project Goal

Create awareness and appreciation of Malaysia’s indigenous cultures by giving the public a welcoming place to learn, celebrate, and support communities, while giving community representatives and NGO organisers control over how community culture and activities are presented.

## What Changes

- Adds four-role sign-in and verification: `user`, `steward`, `ngo`, and `admin`.
- Adds community, festival, passport, marketplace, and donation-drive discovery and management flows.
- Requires admin approval before steward missions, NGO applications, and NGO donation drives become public.
- Adds mission maintenance: admins edit or delete any mission immediately, and stewards suggest edits or deletions for missions in their own community that apply only after admin approval.
- Adds in-app donation-drive participation, duplicate prevention, withdrawal, and persisted participation state.
- Keeps the marketplace and donation-drive participation demo-oriented: no real payment or checkout.

## Project Summary

We will build a demo-ready web app in 7 days for four user groups:

- **Users:** browse community profiles, view a festive seasons calendar, earn digital stamps in a learning passport, browse a mock marketplace, and join NGO donation drives.
- **Stewards:** use all user features and manage only their own community’s profile, festivals, products, and learning-passport missions, including suggesting edits or deletions for any mission in their community; they verify mission completion by scanning a user’s account QR code to award a digital stamp.
- **NGO organisation accounts:** organisation accounts, not individual personal accounts, that create donation drives for their organisation.
- **Admins:** verify steward applications, NGO applications, NGO donation drives, and steward-created missions, review steward mission suggestions, edit or delete any mission, and keep public information accurate.

## User Groups and Roles

| Role | User group | Main scope |
|---|---|---|
| `user` | Users | Browse public content; view their own learning passport; complete missions for stamps; join NGO donation drives; view the calendar and open festival details. |
| `steward` | Stewards | All user features plus managing their own community’s content, creating missions, suggesting edits or deletions for any mission in their community, and scanning a user’s QR code to award a mission stamp. |
| `ngo` | NGO organisation accounts | Organisation-scoped accounts that create and manage donation drives for their organisation. They do not receive personal learning passports. |
| `admin` | Admins | Verify steward applications, NGO applications, NGO donation drives, and steward-created missions; review steward mission suggestions; edit or delete any mission; keep public information accurate. |

**What is to be built:**

- A SvelteKit + TypeScript website deployed on Vercel.
- Supabase for sign-in, database, and image storage.
- A community directory with search and detail pages.
- A festival calendar with dates and “how it is celebrated” notes.
- A gamified learning passport where stewards create missions and award digital stamps by scanning a user’s QR code.
- A mock marketplace for souvenirs, preserved food, traditional clothes, and accessories. No real payments or checkout.
- NGO-created donation drives with a join or interest action, verified by an admin before publication.
- Seeded demo data so the app looks populated during the hackathon demo.

## Relevant Documents

- @openspec/changes/indigenous-community-discovery/design.md — technical design and architecture decisions.
- @openspec/changes/indigenous-community-discovery/tasks.md — implementation tasks and verification steps.
- @openspec/changes/indigenous-community-discovery/specs/identity-and-roles/spec.md — sign-in, roles, and permissions.
- @openspec/changes/indigenous-community-discovery/specs/community-directory/spec.md — community browsing and profiles.
- @openspec/changes/indigenous-community-discovery/specs/festival-calendar/spec.md — festival calendar behavior.
- @openspec/changes/indigenous-community-discovery/specs/learning-passport/spec.md — missions and digital stamps.
- @openspec/changes/indigenous-community-discovery/specs/marketplace/spec.md — mock marketplace behavior.
- @openspec/changes/indigenous-community-discovery/specs/donation-drives/spec.md — donation drives and join actions.
- @README.md — project setup and demo instructions.
- @AGENTS.md — project working rules and SDD skills.

## Definition of Done

The project is done when:

- [ ] The four user groups can complete their main flows: users can browse, learn, collect stamps through steward QR verification, browse mock products, and join donation drives; stewards can create missions and verify completion for their own community; NGO accounts can create donation drives; admins can verify applications, drives, and missions.
- [ ] All six capabilities in the OpenSpec specs are implemented and match their acceptance scenarios.
- [ ] The app has seeded demo data for a small set of Malaysian indigenous communities.
- [ ] No real payment or checkout happens in the marketplace; it remains mock-only.
- [ ] Role permissions are enforced: stewards cannot edit another community, NGO accounts cannot manage another organisation, and only admins can verify applications, drives, and missions.
- [ ] `npm run check`, `npm test`, and `npm run build` pass.
- [ ] A Vercel preview deployment loads the main routes without console errors.
- [ ] README documents setup, environment variables, seed/demo steps, and demo accounts for each role.
- [ ] The OpenSpec change tasks are completed and verified.

## Capabilities

### New Capabilities

- `identity-and-roles`: Four-role authentication, applications for steward/NGO access, admin verification, and role-scoped authorization.
- `community-directory`: Searchable community profiles and steward-maintained community information.
- `festival-calendar`: Festival discovery, filtering, approximate date handling, and steward-maintained festival entries.
- `learning-passport`: Verified missions, personal QR codes, steward award scans, and persisted digital stamps.
- `marketplace`: Mock community product discovery with no real payment or checkout.
- `donation-drives`: Admin-verified NGO donation drives and in-app user participation with join and withdrawal.

### Modified Capabilities

- None. This change introduces six capabilities in a repository that currently has no main specifications under `openspec/specs/`.

## Impact

- A new SvelteKit route and feature structure for public discovery and protected role actions.
- Supabase auth profiles, role applications, organisation scope, verification states, joins, and RLS policies.
- Supabase Storage and seeded demo data for all public capabilities.
- Vitest unit/component coverage for role authorization, submission verification, join/withdraw behavior, and public UI states.