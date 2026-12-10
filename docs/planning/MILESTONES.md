# Milestones

Status: M0–M4 **Done**, M4.5 **In progress**, M5–M6 **Planned**. A milestone is done only when its
exit criteria are demonstrated, not when the code is merged.

## M0 — Foundation

| Item          | Detail                                                                       |
| ------------- | ---------------------------------------------------------------------------- |
| Scope         | Monorepo, tooling, Express skeleton, Prisma wiring, health check, env        |
| Delivered     | pnpm workspaces, Turborepo, strict TS, ESLint/Prettier, `/health`, pino      |
| Exit criteria | `pnpm dev` runs both apps; `/health` reflects DB state; lint/typecheck clean |
| Status        | **Done**                                                                     |

## M1 — Accounts and roles

| Item          | Detail                                                                     |
| ------------- | -------------------------------------------------------------------------- |
| Scope         | Better Auth, sessions, Passenger/Staff/Admin, guarded pages                |
| Delivered     | Register/login/logout, session helper, role bootstrap, admin user role API |
| Exit criteria | New user is PASSENGER; env-promoted admin; 401/403 paths tested            |
| Status        | **Done**                                                                   |

## M2 — Catalog administration

| Item          | Detail                                                                       |
| ------------- | ---------------------------------------------------------------------------- |
| Scope         | Stations, trains, coaches, routes + stops, schedules, audit                  |
| Delivered     | Full admin CRUD, validation rules, audit rows, public station reads          |
| Exit criteria | Admin can build a bookable schedule end to end; invalid stop orders rejected |
| Status        | **Done**                                                                     |

## M3 — Journey search

| Item          | Detail                                                                              |
| ------------- | ----------------------------------------------------------------------------------- |
| Scope         | Public search by source, destination, service date                                  |
| Delivered     | Paginated search, offset-based times, availability summary                          |
| Exit criteria | Search returns only journeys where source precedes destination; empty page is valid |
| Status        | **Done**                                                                            |

## M4 — Inventory, holds, and booking

| Item          | Detail                                                                                 |
| ------------- | -------------------------------------------------------------------------------------- |
| Scope         | Seat inventory, TTL holds, allocation, booking, cancellation, admin booking ops        |
| Delivered     | Lazy materialisation, `SKIP LOCKED` allocation, idempotency, fare, audit, expiry sweep |
| Exit criteria | Parallel last-seat test passes; no oversell; replays are safe; counters never negative |
| Status        | **Done** for API, **Partial** for UI                                                   |

## M4.5 — Web experience

| Item          | Detail                                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------------------------- |
| Scope         | Passenger journey UI and admin/staff consoles                                                              |
| Planned       | Search page, results, seat selection with hold countdown, checkout, My bookings                            |
| Planned       | Admin catalog screens, booking search, staff read-only booking views                                       |
| Exit criteria | A passenger can search and book through the browser; an admin can manage catalog and bookings without curl |
| Status        | **In progress** (placeholders only)                                                                        |

## M5 — Payments and notifications

| Item          | Detail                                                                                                          |
| ------------- | --------------------------------------------------------------------------------------------------------------- |
| Scope         | Stripe hosted checkout, webhook processing, confirmation email                                                  |
| Planned       | `POST /payments/checkout-sessions`, `POST /payments/webhooks/stripe`, Resend integration                        |
| Decisions     | AMB-004 (capture timing, PENDING gate), AMB-003 (refund policy)                                                 |
| Exit criteria | Test-mode payment confirms a booking; forged webhook rejected; duplicate event is a no-op; email delivered once |
| Status        | **Planned**                                                                                                     |

## M6 — Production readiness

| Item          | Detail                                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------- |
| Scope         | Shared rate limiting, observability, retention, E2E, deployment                                               |
| Planned       | Redis/edge limiter, error tracking, alerts, audit read API, Playwright suites                                 |
| Decisions     | AMB-010, AMB-011                                                                                              |
| Exit criteria | Deployed environment passes health checks and E2E; limits shared across instances; restore rehearsal recorded |
| Status        | **Planned**                                                                                                   |

## Milestone gates (applies to every milestone)

1. Lint, typecheck, and tests pass.
2. Contract changes are in `packages/shared` with tests.
3. Documentation in this folder is updated in the same change.
4. No new `AMB-###` row is left unowned.
5. No known oversell or authorization gap.

## Planned demos

| Milestone | Demo                                                                     |
| --------- | ------------------------------------------------------------------------ |
| M2        | Admin creates station → train → coaches → route → schedule               |
| M3        | Passenger searches and sees availability                                 |
| M4        | Hold a seat, expire it, hold again, book, cancel                         |
| M4.5      | Browser journey from search to confirmation                              |
| M5        | Stripe test card completes a booking and triggers an email               |
| M6        | Failure drill: DB down → `/health` 503, alert fires, recovery documented |
