# Proposal

## Problem Statement

- **The general public** needs an easy way to discover Malaysia’s indigenous communities, their celebrations, and ways to support them, because information is scattered and often not told from the communities’ own perspective.
- **Indigenous community representatives** need a simple way to share their own community stories, festivals, products, and activities, so that people can learn from accurate information and take respectful, meaningful action.

## Project Goal

Create awareness and appreciation of Malaysia’s indigenous cultures by giving the public a welcoming place to learn, celebrate, and support communities, while giving community representatives control over how their culture and activities are presented.

## Project Summary

We will build a demo-ready web app in 7 days for two user groups:

- **General public:** browse community profiles, view a festive seasons calendar, earn digital stamps in a learning passport, browse a mock marketplace, and join donation or NGO activities.
- **Indigenous community representatives (stewards):** sign in and manage only their own community’s profile, festivals, products, and activities.

**What is to be built:**

- A SvelteKit + TypeScript website deployed on Vercel.
- Supabase for sign-in, database, and image storage.
- A community directory with search and detail pages.
- A festival calendar with dates and “how it is celebrated” notes.
- A gamified learning passport with missions and digital stamps.
- A mock marketplace for souvenirs, preserved food, traditional clothes, and accessories. No real payments or checkout.
- Donation drive / NGO activity posts with a join or interest action.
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

- [ ] The two user groups can complete their main flows: public users can browse, learn, collect stamps, browse mock products, and join activities; stewards can sign in and manage only their own community content.
- [ ] All six capabilities in the OpenSpec specs are implemented and match their acceptance scenarios.
- [ ] The app has seeded demo data for a small set of Malaysian indigenous communities.
- [ ] No real payment or checkout happens in the marketplace; it remains mock-only.
- [ ] Steward permissions are enforced so one community cannot edit another community’s content.
- [ ] `npm run check`, `npm test`, and `npm run build` pass.
- [ ] A Vercel preview deployment loads the main routes without console errors.
- [ ] README documents setup, environment variables, seed/demo steps, and demo accounts.
- [ ] The OpenSpec change tasks are completed and verified.