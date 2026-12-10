# Task Breakdown

Status: `Done` / `In progress` / `Planned` / `Blocked`. Tasks marked **blocker** must land before launch.

## 1. Completed work (reference)

| ID    | Task                                                              | Files                                                                                                 |
| ----- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| T-001 | Workspace, Turborepo, shared TS/ESLint config                     | `pnpm-workspace.yaml`, `turbo.json`, `packages/config`                                                |
| T-002 | Express app skeleton, helmet, pino, JSON limit, 404/error handler | `api/src/api/app.ts`, `api/src/api/middleware/*`                                                      |
| T-003 | Zod environment validation, fail fast                             | `api/src/infrastructure/config/env.ts`                                                                |
| T-004 | Prisma schema and client singleton                                | `packages/db/**`                                                                                      |
| T-005 | Better Auth setup, session helpers, role bootstrap                | `api/src/infrastructure/auth/auth.ts`, `web/src/lib/session.ts`                                       |
| T-006 | Auth guards and account routes (`/me`, staff, admin users)        | `api/src/modules/auth/{middleware,routes}.ts`                                                         |
| T-007 | Auth screens: register, login, dashboard, guarded placeholders    | `web/src/app/*`, `components/*`                                                                       |
| T-008 | Station CRUD + public reads + audit                               | `api/src/modules/catalog/*`, `packages/shared/src/catalog.ts`                                         |
| T-009 | Train and coach configuration, uniqueness rules                   | same                                                                                                  |
| T-010 | Route CRUD with ordered stops and offset validation               | same                                                                                                  |
| T-011 | Schedule CRUD, service date derivation, uniqueness                | same                                                                                                  |
| T-012 | Journey search with availability summary                          | `api/src/application/catalog/service.ts`                                                              |
| T-013 | Seat inventory materialisation from coaches                       | `api/src/application/booking/service.ts`, `api/src/infrastructure/repositories/booking.repository.ts` |
| T-014 | Hold create/list/get/release with TTL and idempotency             | `api/src/modules/booking/*`, `api/src/application/booking/*`                                          |
| T-015 | Atomic allocation with `FOR UPDATE SKIP LOCKED`                   | `api/src/infrastructure/repositories/booking.repository.ts`                                           |
| T-016 | Booking from hold and direct booking, flat fare, reference        | `api/src/application/booking/service.ts`                                                              |
| T-017 | Booking status transitions, cancellation, counter release         | `api/src/application/booking/service.ts`                                                              |
| T-018 | Admin booking list/detail/status/expire-holds with audit          | `api/src/modules/booking/{routes,controller}.ts`                                                      |
| T-019 | Unit, route, and integration test suites                          | `**/*.test.ts`, `api/tests/*`                                                                         |
| T-020 | Documentation set (this folder)                                   | `docs/**`                                                                                             |

## 2. Next up — web experience (S3, M4.5)

| ID    | Task                                                                 | Epic | Status  | Notes                                                                           |
| ----- | -------------------------------------------------------------------- | ---- | ------- | ------------------------------------------------------------------------------- |
| T-021 | Search form + results page calling journey search                    | E8   | Planned | Public page; station pickers from `/catalog/stations`                           |
| T-022 | Availability/seat selection screen with hold countdown               | E8   | Planned | Uses `/bookings/availability/:id` and `POST /holds`; countdown from `expiresAt` |
| T-023 | Checkout form (contact details) + confirmation page with reference   | E8   | Planned | Sends `contact`; handles `HOLD_EXPIRED` and `409` seat conflicts                |
| T-024 | My bookings list + booking detail + cancel action                    | E8   | Planned | `CONFIRMED → CANCELLED` only                                                    |
| T-025 | Client API helper with typed errors and `Idempotency-Key` generation | E8   | Planned | Map `ApiErrorBody` from `ERROR_CATALOG.md`                                      |
| T-026 | Admin: station and train/coach management screens                    | E9   | Planned | Consume existing admin catalog endpoints                                        |
| T-027 | Admin: route builder (ordered stops with offsets)                    | E9   | Planned | Client-side validation mirrors `routeStopsSchema`                               |
| T-028 | Admin: schedule management and booking search                        | E9   | Planned | Reference search + status filters                                               |
| T-029 | Staff: read-only booking list and detail                             | E9   | Planned | No mutation controls rendered for STAFF                                         |
| T-030 | Accessible form primitives and shared layout polish                  | E9   | Planned | See `web/COMPONENTS.md`, `design/UI_SYSTEM.md`                                  |

## 3. Payments and notifications (S4, M5)

| ID    | Task                                                                  | Status  | Notes                                                                                  |
| ----- | --------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------- |
| T-031 | Decide capture timing and `PENDING` gate (close AMB-004)              | Blocked | Needed before T-032                                                                    |
| T-032 | `POST /payments/checkout-sessions` creating Stripe hosted checkout    | Planned | Amount from server-side fare, never from the body                                      |
| T-033 | `POST /payments/webhooks/stripe` with raw-body signature verification | Planned | Mount before `express.json()`; verify signature; idempotent by event id                |
| T-034 | Booking status driven by webhook, abandoned-session expiry            | Planned | Depends on T-031                                                                       |
| T-035 | Resend confirmation email on confirmed booking                        | Planned | Template with reference, journey, seats, amount                                        |
| T-036 | Refund/cancellation policy decision (close AMB-003)                   | Blocked | Blocks any refund work; not required for first launch if cancellation stays money-free |
| T-037 | Integration tests for webhook forgery and replay                      | Planned | Required gate for M5                                                                   |

## 4. Production readiness (S5–S6, M6)

| ID    | Task                                                                  | Status  | Notes                                           |
| ----- | --------------------------------------------------------------------- | ------- | ----------------------------------------------- |
| T-038 | **Blocker** Shared rate-limit store (Redis/edge) and published limits | Planned | AMB-010/011                                     |
| T-039 | **Blocker** Playwright E2E: search → hold → book → cancel             | Planned | Runs against seeded preview DB                  |
| T-040 | **Blocker** Inventory reconciliation when coach configuration changes | Planned | Fixes known drift in `SEAT_INVENTORY.md` §9     |
| T-041 | Audit read endpoint for Admin + optional Staff view                   | Planned | Data already written; only read API missing     |
| T-042 | Error tracking and alerting (DB down, 5xx rate, allocation conflicts) | Planned | Alert on `/health` non-200 and `P2002` spikes   |
| T-043 | Retention policy for sessions, expired holds, audit logs              | Planned | Define window, document, implement purge        |
| T-044 | Block booking/search for past service dates                           | Planned | Guard in `assertBookable` and search validation |
| T-045 | Deployment pipeline, migrations, restore rehearsal                    | Planned | See `architecture/DEPLOYMENT.md`                |

## 5. Documentation follow-ups

| ID    | Task                                                                                    | Status  |
| ----- | --------------------------------------------------------------------------------------- | ------- |
| T-046 | Add `SEAT_HOLD_TTL_SECONDS`, `TICKET_FARE_MINOR`, `TICKET_CURRENCY` to README env table | Planned |
| T-047 | Replace README "planning documents are pending" pointer with `docs/README.md`           | Planned |
| T-048 | Keep `AMB-###` register current at each milestone gate                                  | Ongoing |

## 6. Definition of done (every task)

1. Code + schema + contract updated together.
2. Tests added at the correct layer (schema / service / route / integration).
3. `pnpm lint && pnpm typecheck && pnpm test` pass.
4. Affected documents in `docs/` updated.
5. No new unowned `AMB-###` entry.
6. Conventional Commit message referencing the task or epic id.
