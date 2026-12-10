# Epics

Status legend: **Done** = implemented and tested · **Partial** = API ready, UI or hardening missing ·
**Planned** = not started · **Out** = explicitly excluded from the MVP.

| ID  | Epic                             | Outcome                                                                 | Status  | Milestone |
| --- | -------------------------------- | ----------------------------------------------------------------------- | ------- | --------- |
| E1  | Foundation and tooling           | Monorepo, strict TypeScript, lint/format, env validation, health check  | Done    | M0        |
| E2  | Accounts, sessions, and roles    | Sign up, sign in, session-aware pages, Passenger/Staff/Admin roles      | Done    | M1        |
| E3  | Catalog administration           | Stations, trains, coaches, routes with stops, schedules, audit records  | Done    | M2        |
| E4  | Journey search                   | Public search by source, destination, date with availability summary    | Done    | M3        |
| E5  | Seat inventory and holds         | Lazy seat materialisation, TTL holds, atomic allocation, expiry sweep   | Done    | M4        |
| E6  | Booking                          | Hold conversion and direct booking, fare, status transitions, admin ops | Done    | M4        |
| E7  | Payments and notifications       | Stripe hosted checkout, verified webhooks, confirmation email (Resend)  | Planned | M5        |
| E8  | Passenger web experience         | Search results, seat selection, checkout, my bookings, hold countdown   | Planned | M4.5      |
| E9  | Admin and staff web experience   | Catalog CRUD screens, booking lookup, staff read-only views             | Partial | M4.5      |
| E10 | Production readiness             | Shared rate limiting, observability, retention policy, E2E, launch      | Planned | M6        |
| E11 | Cancellation, refunds, waitlists | Policy, money movement, waitlist queues                                 | Out     | —         |

## E1 — Foundation and tooling (Done)

- pnpm workspaces + Turborepo, shared TS config in `packages/config`.
- Express 5 app with helmet, pino-http, JSON limit, centralized errors, `/health` with DB probe.
- Zod-validated environment that fails fast at boot.
- Scripts for dev/build/lint/typecheck/test/format/db.

Exit criteria met: `pnpm dev` serves web on :3000 and API on :4000; `/health` reports database state.

## E2 — Accounts, sessions, and roles (Done)

- Better Auth email/password with Prisma adapter, 7-day sessions, rolling refresh.
- `role` is server-owned; `ADMIN_EMAILS` / `STAFF_EMAILS` bootstrap promotions.
- `requireAuth`, `requireRole`; `/api/v1/me`, `/staff/overview`, `/admin/users`.
- Web: register, login, dashboard, guarded admin/staff placeholders.

Exit criteria met: a new user is a Passenger; an admin can promote another user; guards return 401/403
as documented.

## E3 — Catalog administration (Done)

- CRUD for stations, trains, coaches, routes (with stops), schedules.
- Validation: unique codes, unique coach position, monotonic stop offsets, first stop at zero,
  departure uniqueness per train.
- Audit row for every mutation; `Restrict` foreign keys so referenced catalog rows cannot be deleted.

## E4 — Journey search (Done)

- Public, paginated, filtered by source station, destination station, and UTC service date.
- Availability summary derived from configured capacity and the booked counter.
- Deterministic ordering; empty result is a valid page.

## E5 — Seat inventory and holds (Done)

- Lazy `journey_seat` materialisation from coaches.
- Hold creation with optional explicit seat numbers, idempotency, TTL.
- Release and expiry with lazy sweep; counter decrement guarded.

## E6 — Booking (Done)

- Conversion from hold and direct booking in single transactions.
- Flat fare in minor units, opaque reference, contact snapshot.
- Passenger cancel, admin status changes with audit, admin hold sweep.
- Concurrency guaranteed by `FOR UPDATE SKIP LOCKED`.

## E7 — Payments and notifications (Planned)

- Stripe hosted checkout created server-side from a booking.
- Webhook endpoint with raw-body signature verification and event idempotency.
- Booking status gated on payment (see AMB-004).
- Resend confirmation email with reference and journey details.
- No card data stored; totals always recomputed server-side.

## E8 — Passenger web experience (Planned)

- Home/landing with search form.
- Results list with departures, duration, availability, price.
- Seat selection with hold countdown and conflict recovery.
- Checkout form (contact details) and confirmation page with reference.
- "My bookings" list and detail; cancellation entry point.

## E9 — Admin and staff web experience (Partial)

- Admin: station/train/coach/route/schedule management, booking search, user roles.
- Staff: read-only booking list and detail.
- Existing pages are placeholders; API support is complete for the above.

## E10 — Production readiness (Planned)

- Shared rate limiter (AMB-010), published limits (AMB-011).
- Error tracking, dashboards, alert thresholds, retention policy.
- Playwright E2E for passenger and admin journeys.
- Deployment topology, migrations, restore rehearsal, launch checklist.

## E11 — Out of scope

Cancellation refunds, waitlists, seat maps, travel classes, multi-leg journeys, partial cancellation,
loyalty, and pricing engines are excluded from the MVP. Any of these requires a scope decision before
design work begins.

## How epics map to modules

| Epic | Primary code                                                                                                                        |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------- |
| E1   | `api/src/api/{app,server}.ts`, `api/src/api/{middleware,routes}/`                                                                   |
| E2   | `api/src/modules/auth/*`, `api/src/infrastructure/auth/auth.ts`, `web/src/app/{login,register,dashboard}`, `web/src/lib/session.ts` |
| E3   | `api/src/modules/catalog/*`, `web/src/app/admin`                                                                                    |
| E4   | `api/src/application/catalog/service.ts` → `searchJourneys`                                                                         |
| E5   | `api/src/application/booking/{service,expiration}.ts`, `api/src/infrastructure/repositories/booking.repository.ts`                  |
| E6   | `api/src/modules/booking/*`, `web/src/app/dashboard`                                                                                |
| E7   | new `api/src/modules/{payments,notifications}/*`                                                                                    |
| E8   | `web/src/app/{search,journeys,bookings}/*`                                                                                          |
| E9   | `web/src/app/{admin,staff}/*`                                                                                                       |
| E10  | infra config, `web/e2e/*`, monitoring                                                                                               |
