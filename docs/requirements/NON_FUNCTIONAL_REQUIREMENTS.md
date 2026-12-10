# Non-Functional Requirements

Status: targets marked **current** are enforced or measured today; **target** items are planned and
tracked as tasks. NFR ids are referenced from acceptance tests and reviews.

## 1. Correctness and integrity (`NFR-INT`)

| ID         | Requirement                                                              | State    |
| ---------- | ------------------------------------------------------------------------ | -------- |
| NFR-INT-01 | No seat may be sold twice on the same schedule, under any concurrency.   | Enforced |
| NFR-INT-02 | `schedule.bookedSeats` equals held + booked seats after every operation. | Enforced |
| NFR-INT-03 | Money arithmetic uses integers only; no floating point.                  | Enforced |
| NFR-INT-04 | Every state transition is validated against the documented matrix.       | Enforced |
| NFR-INT-05 | Retried mutations never duplicate holds or bookings.                     | Enforced |

## 2. Performance (`NFR-PERF`)

| ID          | Target                                               | Current                           |
| ----------- | ---------------------------------------------------- | --------------------------------- |
| NFR-PERF-01 | Availability read p95 < 300 ms at 100 seats          | Not measured; expected well under |
| NFR-PERF-02 | Journey search p95 < 500 ms for typical route volume | Not measured                      |
| NFR-PERF-03 | Booking write p95 < 700 ms excluding network         | Not measured                      |
| NFR-PERF-04 | Page load (LCP) < 2.5 s on a mid-range phone over 4G | Not measured (UI pending)         |
| NFR-PERF-05 | First contentful paint for public pages < 1.5 s      | Not measured                      |

Instrumentation and thresholds are part of M6 (T-042). Until then, performance is reviewed by log
latency and health-endpoint latency.

## 3. Availability and reliability (`NFR-AVL`)

| ID         | Requirement                                                                | State     |
| ---------- | -------------------------------------------------------------------------- | --------- |
| NFR-AVL-01 | `/health` returns `503` within 2 s when the database is unreachable.       | Enforced  |
| NFR-AVL-02 | Search and availability remain readable if booking writes are failing.     | By design |
| NFR-AVL-03 | Booking failures return a typed error, never a partial write.              | Enforced  |
| NFR-AVL-04 | Target monthly availability 99.5% post-launch.                             | Target    |
| NFR-AVL-05 | Recovery point objective: 15 minutes (Neon PITR).                          | Target    |
| NFR-AVL-06 | Recovery time objective: 1 hour for a bad deploy, 4 hours for data repair. | Target    |

## 4. Security (`NFR-SEC`)

| ID         | Requirement                                                                     | State                      |
| ---------- | ------------------------------------------------------------------------------- | -------------------------- |
| NFR-SEC-01 | Session cookies are `HTTP-only`, `Secure` in production, `SameSite=Lax`.        | Enforced                   |
| NFR-SEC-02 | All browser traffic is same-origin; no CORS relaxation.                         | Enforced                   |
| NFR-SEC-03 | Roles are server-owned; clients cannot escalate.                                | Enforced                   |
| NFR-SEC-04 | User-owned resources are scoped to the session user; foreign rows return `404`. | Enforced                   |
| NFR-SEC-05 | Secrets live only in environment variables, validated at boot.                  | Enforced                   |
| NFR-SEC-06 | No card data is stored, logged, or proxied.                                     | Enforced (no payments yet) |
| NFR-SEC-07 | Admin mutations are audited with actor and entity.                              | Enforced                   |
| NFR-SEC-08 | Passwords are hashed by Better Auth; plaintext is never logged.                 | Enforced                   |
| NFR-SEC-09 | Dependency vulnerabilities reviewed before each release.                        | Manual                     |

## 5. Scalability (`NFR-SCL`)

| ID         | Requirement                                                  | State                      |
| ---------- | ------------------------------------------------------------ | -------------------------- |
| NFR-SCL-01 | API is stateless except for the rate-limit map.              | Enforced (known exception) |
| NFR-SCL-02 | List endpoints paginate with a hard cap of 100.              | Enforced                   |
| NFR-SCL-03 | Seat allocation scales with `SKIP LOCKED`, not global locks. | Enforced                   |
| NFR-SCL-04 | Rate limiting must work across instances before launch.      | Open (AMB-010)             |
| NFR-SCL-05 | Search stays indexed on `(routeId, serviceDate)`.            | Enforced                   |

## 6. Usability and accessibility (`NFR-UX`)

| ID        | Requirement                                                                | State  |
| --------- | -------------------------------------------------------------------------- | ------ |
| NFR-UX-01 | Every interactive control is keyboard reachable with a visible focus ring. | Target |
| NFR-UX-02 | Colour contrast meets WCAG 2.1 AA for text and controls.                   | Target |
| NFR-UX-03 | Forms announce field errors and associate them with inputs.                | Target |
| NFR-UX-04 | Seat states are distinguishable by more than colour alone.                 | Target |
| NFR-UX-05 | Layout works from 360 px to 1440 px without horizontal scrolling.          | Target |
| NFR-UX-06 | Error messages state the next action, not just the failure.                | Target |
| NFR-UX-07 | Hold countdown is visible and announced when under 60 seconds.             | Target |

## 7. Maintainability (`NFR-MNT`)

| ID         | Requirement                                                                                  | State    |
| ---------- | -------------------------------------------------------------------------------------------- | -------- |
| NFR-MNT-01 | TypeScript strict; no `any`, no non-null assertions, no `@ts-ignore`.                        | Enforced |
| NFR-MNT-02 | Contracts in `packages/shared`; no duplicated validation in the web app.                     | Enforced |
| NFR-MNT-03 | One module per domain (`modules/`), services in `application/`, Prisma in `infrastructure/`. | Enforced |
| NFR-MNT-04 | No cross-module table access.                                                                | Enforced |
| NFR-MNT-05 | Docs updated in the same change as behaviour.                                                | Process  |
| NFR-MNT-06 | Lint, typecheck, and tests pass before merge.                                                | Enforced |
| NFR-MNT-07 | Prisma CLI and client versions pinned together.                                              | Enforced |

## 8. Observability (`NFR-OBS`)

| ID         | Requirement                                                           | State    |
| ---------- | --------------------------------------------------------------------- | -------- |
| NFR-OBS-01 | Structured JSON logs with request ids.                                | Enforced |
| NFR-OBS-02 | Errors logged once, at the boundary, with the original exception.     | Enforced |
| NFR-OBS-03 | Health probe suitable for an uptime monitor.                          | Enforced |
| NFR-OBS-04 | Alerting on 5xx rate, health failure, and allocation-conflict spikes. | Target   |
| NFR-OBS-05 | No cookies, tokens, or PII in logs.                                   | Enforced |

## 9. Data protection and retention (`NFR-DATA`)

| ID          | Requirement                                                     | State                  |
| ----------- | --------------------------------------------------------------- | ---------------------- |
| NFR-DATA-01 | Timestamps stored in UTC; local time is presentation only.      | Enforced               |
| NFR-DATA-02 | Money stored as integer minor units plus ISO currency.          | Enforced               |
| NFR-DATA-03 | Expired holds purged or archived on a defined window.           | Open (AMB-011)         |
| NFR-DATA-04 | Audit logs retained for a defined period (proposal: 12 months). | Open                   |
| NFR-DATA-05 | Sessions removed when expired or revoked.                       | Enforced (Better Auth) |
| NFR-DATA-06 | Production data never copied into test environments.            | Process                |

## 10. Compatibility and cost

| ID          | Requirement                                                | State    |
| ----------- | ---------------------------------------------------------- | -------- |
| NFR-CMP-01  | Node.js 22+; current development runtime Node 24.          | Enforced |
| NFR-CMP-02  | Latest two versions of Chrome, Safari, Firefox, Edge.      | Target   |
| NFR-CMP-03  | PostgreSQL 16+ (Neon compatible).                          | Enforced |
| NFR-CMP-04  | No major dependency upgrades without an explicit decision. | Process  |
| NFR-COST-01 | Serverless compute and DB stay within the MVP budget tier. | Target   |
