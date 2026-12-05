# Masar / مسار

A bilingual (English default, Arabic RTL) portfolio and course website with appointment requests.
This is a DEMO project: all sample content is labeled demo content. No real customer data.

## Status

Planning and design are done (Phases 1 to 3). No application code exists yet.

| Phase | Role | Status |
|---|---|---|
| 0 | Discovery and spec | done, approved |
| 1 | UX research | done |
| 2 | Information architecture and data model | done, approved |
| 3 | Creative direction and design tokens | done |
| 4 | UX writing (EN/AR) | next |
| 5 to 12 | Backend, frontend, motion, accessibility, security, SEO, QA, release | not started |

## Planned stack

- Frontend: React + TypeScript (strict), Vite, React Router, Tailwind CSS, shadcn/ui. Hosted on Cloudflare Pages.
- Backend: a Node/Hono API (planned for Cloudflare Workers) with Postgres on Neon, and Resend for email.
  Free-tier limits were checked online in Phase 2 and must be re-verified before launch.
  The 10 ms CPU limit on the Workers free plan is an untested risk for login; it is tested first in Phase 5.
- Tests: Vitest and Playwright.

## What is in this repo

- `SPEC.md`: the approved specification.
- `DECISIONS.md`: decisions and open items.
- `SKILLS_LEDGER.md`: which skills and tools were used per phase, with evidence.
- `docs/ux-research.md`: research notes, personas, journeys and unhappy paths.
- `docs/architecture-and-schema.md`: sitemap, database schema, ER diagram, API list, permission matrix.
- `docs/design-direction.md`: palettes (with measured contrast), type pairing, concept.
- `src/styles/tokens.css`: design tokens for three style presets with light and dark variants.

## Secrets

Never commit secrets. Environment variables will be listed in a `.env.example` with no real values.
