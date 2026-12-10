# Railway Ticket Express — Documentation

This directory is the written plan for Railway Ticket Express: what we are building, why, how the
system is put together, and in what order the work happens.

The documentation set is organised by concern:

```
docs/
  api/            HTTP contract, endpoint catalog, error catalog
  architecture/   system structure, security, testing, deployment, open decisions
  database/       data model, seat inventory, migration conventions
  design/         UX flows and UI system
  domain/         domain model, booking lifecycle, glossary
  planning/       epics, milestones, timeline, task breakdown, dependency map, risks
  product/        vision, MVP scope, personas
  requirements/   functional, non-functional, acceptance criteria
  web/            Next.js app structure, page map, component inventory
```

## Source of truth

When documents disagree, trust in this order:

1. Running code in `api` and `web`.
2. The Zod contracts in `packages/shared` (they are the API contract).
3. `packages/db/prisma/schema.prisma` (it is the data contract).
4. This documentation.
5. `AGENTS.md` (working agreement: rules, conventions, commands).

If a change makes a document wrong, update the document in the same pull request.

## Status at a glance

| Area                           | Status      | Notes                                                    |
| ------------------------------ | ----------- | -------------------------------------------------------- |
| Foundation (monorepo, tooling) | Implemented | pnpm workspaces, Turborepo, ESLint, Prettier, CI-ready   |
| Accounts and roles             | Implemented | Better Auth, Passenger/Staff/Admin, env-driven bootstrap |
| Catalog (stations → schedules) | Implemented | Admin CRUD with audit records, plus public station reads |
| Journey search                 | Implemented | Source/destination/date search with availability summary |
| Seat inventory and holds       | Implemented | Lazy seat materialisation, TTL holds, atomic allocation  |
| Booking                        | Implemented | Hold → booking conversion and direct booking             |
| Payments                       | Not started | Stripe hosted checkout, webhook verification             |
| Notifications                  | Not started | Resend email on booking confirmation                     |
| Admin/staff UI                 | Partial     | Placeholder pages only; API endpoints exist              |
| Passenger booking UI           | Not started | Search, seat selection, checkout pages                   |

## How to use these documents

- **Starting a feature:** read `domain/`, the matching epic in `planning/EPICS.md`, then the task
  row in `planning/TASK_BREAKDOWN.md`.
- **Writing an endpoint:** `api/API_DESIGN.md` (conventions) → `api/ENDPOINT_REFERENCE.md` (catalog)
  → add the Zod schema to `packages/shared`.
- **Changing the schema:** `database/DATABASE_DESIGN.md` and
  `database/MIGRATIONS_AND_CONVENTIONS.md` first.
- **Building UI:** `design/UX_FLOWS.md`, `design/UI_SYSTEM.md`, `web/PAGE_MAP.md`.
- **Reviewing risk:** `planning/RISKS.md` and `architecture/UNRESOLVED_DECISIONS.md`.

## Writing conventions

- One topic per file; keep files under ~250 lines and cross-link instead of duplicating.
- Use IDs (`FR-`, `NFR-`, `AC-`, `E-`, `T-`, `AMB-`) so code reviews and commits can reference them.
- Mark every statement as either **Implemented**, **Planned**, or **Out of scope** when it could be
  mistaken for current behaviour.
- Diagrams are Mermaid where possible so they render on GitHub without extra tooling.
- Timestamps are UTC, money is integer minor units + ISO currency code, IDs are opaque strings.
