# Project Timeline

Sprints are two weeks. Completed sprints are recorded without calendar claims; upcoming sprints are
anchored to today (10 Dec 2026) and are targets, not commitments.

## 1. Sequence and status

| Sprint | Focus                                           | Primary epics | Exit deliverable                         | Status  |
| ------ | ----------------------------------------------- | ------------- | ---------------------------------------- | ------- |
| S0     | Monorepo, tooling, Express/Prisma skeleton      | E1            | `pnpm dev`, `/health`, env validation    | Done    |
| S1     | Auth, sessions, roles, guarded pages            | E2            | Register/login, role bootstrap, 401/403  | Done    |
| S2     | Catalog CRUD, search, inventory, holds, booking | E3–E6         | Bookable schedule + atomic booking API   | Done    |
| S3     | Passenger and admin web experience              | E8, E9        | Browser journey end to end               | Planned |
| S4     | Payments and notifications                      | E7            | Stripe test-mode confirmation + email    | Planned |
| S5     | Hardening, E2E, observability                   | E10           | Shared limits, alerts, Playwright suites | Planned |
| S6     | Launch readiness and buffer                     | E10           | Deployed, verified, documented           | Planned |

## 2. Calendar targets for upcoming sprints

| Sprint | Dates                     | Notes                                                              |
| ------ | ------------------------- | ------------------------------------------------------------------ |
| S3     | 14 Dec 2026 – 25 Dec 2026 | Holiday season: keep scope to search, results, seat hold, checkout |
| S4     | 28 Dec 2026 – 8 Jan 2027  | Stripe test mode only; webhook idempotency is the gate             |
| S5     | 11 Jan 2027 – 22 Jan 2027 | E2E, shared rate limiter, alerting, audit read API                 |
| S6     | 25 Jan 2027 – 5 Feb 2027  | Deployment, restore rehearsal, launch checklist                    |

```mermaid
gantt
  title Remaining plan (targets)
  dateFormat YYYY-MM-DD
  axisFormat %d %b
  section Web
  Passenger journey UI      :s3a, 2026-12-14, 12d
  Admin and staff consoles  :s3b, 2026-12-14, 12d
  section Payments
  Stripe checkout           :s4a, 2026-12-28, 6d
  Webhooks and email        :s4b, 2027-01-04, 5d
  section Hardening
  Rate limit store          :s5a, 2027-01-11, 4d
  E2E and observability     :s5b, 2027-01-13, 10d
  section Launch
  Deployment and rehearsal  :s6a, 2027-01-25, 8d
  Buffer                    :s6b, 2027-02-01, 5d
```

## 3. Work already delivered (summary)

| Area                 | Evidence                                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Monorepo and tooling | `pnpm-workspace.yaml`, `turbo.json`, `eslint.config.mjs`, `packages/config`                                        |
| API foundation       | `api/src/api/{app,server}.ts`, `api/src/api/{middleware,routes}/`, `api/src/infrastructure/config/env.ts`          |
| Accounts and roles   | `api/src/modules/auth/*`, `api/src/infrastructure/auth/auth.ts`, `web/src/app/{login,register,dashboard}`          |
| Catalog              | `api/src/modules/catalog/*`, `api/src/application/catalog/*` + `packages/shared/src/catalog.ts`                    |
| Search               | `api/src/application/catalog/service.ts → searchJourneys`                                                          |
| Inventory and holds  | `api/src/application/booking/{service,expiration}.ts`, `api/src/infrastructure/repositories/booking.repository.ts` |
| Booking              | `api/src/modules/booking/*`, `packages/shared/src/booking.ts`                                                      |
| Tests                | `packages/shared/src/*.test.ts`, `api/src/**/*.test.ts`, `api/tests/*`                                             |

## 4. Critical path and slack

```
S3 (UI) ─┬─▶ S4 (Payments) ─▶ S5 (Hardening) ─▶ S6 (Launch)
         └───────────────▶ (UI continues into S4 if needed)
```

- Payments waits on AMB-004 and AMB-003 decisions, not on UI.
- Admin/staff consoles have slack; they do not block launch-critical passenger flow.
- Hardening must not be compressed: the rate-limit store and E2E suite are launch blockers.

## 5. Milestones to dates

| Milestone           | Target sprint |
| ------------------- | ------------- |
| M4.5 Web            | S3            |
| M5 Payments         | S4            |
| M6 Launch readiness | S6            |

## 6. Assumptions behind this timeline

1. One full-stack developer plus review capacity; no parallel team split.
2. Stripe and Resend accounts available from the start of S4.
3. Decisions AMB-003/AMB-004 close before S4 starts.
4. No new MVP scope is added (no seat maps, classes, multi-leg, refunds).
5. CI database for integration tests is available from S3.

If any assumption fails, re-plan the sprint rather than silently dropping tests or docs.
