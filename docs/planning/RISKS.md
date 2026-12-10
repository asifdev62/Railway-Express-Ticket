# Risks and Assumptions

Status: living register. Review at every milestone gate. `R-###` ids are referenced from tasks where a
mitigation is scheduled.

## 1. Risk register

| ID    | Risk                                                               | Area     | Likelihood | Impact | Mitigation                                                                 | Task  |
| ----- | ------------------------------------------------------------------ | -------- | ---------- | ------ | -------------------------------------------------------------------------- | ----- |
| R-001 | Oversell on the last seat under concurrency                        | Booking  | Low        | High   | Row locks + `SKIP LOCKED`, shortfall rollback, mandatory race test         | T-039 |
| R-002 | Seat inventory drifts when coaches change after materialisation    | Database | Medium     | High   | Reconcile inventory on coach change; configure before publishing schedules | T-040 |
| R-003 | Rate limiter is per-instance on serverless                         | Ops      | High       | Medium | Shared store or edge limiting before launch                                | T-038 |
| R-004 | Hold hoarding exhausts inventory for a hot schedule                | Product  | Medium     | Medium | TTL holds, per-user write limit, admin sweep                               | —     |
| R-005 | Duplicate submissions create double bookings                       | API      | Low        | High   | Idempotency keys + unique constraints + replay tests                       | —     |
| R-006 | Payment webhook forgery or replay (M5)                             | Security | Medium     | High   | Raw-body signature verification, event-id idempotency, negative tests      | T-033 |
| R-007 | Capture timing ambiguity leaves bookings confirmed without payment | Product  | High       | High   | Close AMB-004 before writing payment code                                  | T-031 |
| R-008 | Refund policy undefined while cancellation exists                  | Product  | High       | Medium | Close AMB-003; keep cancellation money-free until then                     | T-036 |
| R-009 | Enum drift between Prisma and Zod                                  | API      | Medium     | Medium | Update both in one change; schema test asserts values                      | —     |
| R-010 | Timezone/offset bugs in search display                             | Domain   | Medium     | Medium | Offsets in minutes + UTC instants; station timezone for presentation only  | —     |
| R-011 | Docs drift from implementation                                     | Process  | High       | Low    | Docs updated in the same PR; milestone gate check                          | T-048 |
| R-012 | Single-maintainer bus factor                                       | Delivery | Medium     | High   | Docs as source of truth, small modules, tests as executable spec           | —     |
| R-013 | Migration mistake during deploy                                    | Ops      | Medium     | High   | Additive-first migrations, `migrate deploy`, restore rehearsal             | T-045 |
| R-014 | Database connection exhaustion under serverless fan-out            | Ops      | Medium     | High   | Neon pooled URL, Prisma singleton, transaction timeouts                    | T-045 |
| R-015 | No E2E coverage hides a broken journey                             | Quality  | High       | Medium | Playwright suite for passenger and admin flow                              | T-039 |
| R-016 | Holiday season reduces effective sprint capacity                   | Delivery | Medium     | Medium | Scope S3 to the core journey; defer admin polish                           | —     |
| R-017 | Search performance degrades with schedule volume                   | Scale    | Low        | Medium | Indexed `(routeId, serviceDate)`, pagination; revisit past ~10⁵ schedules  | —     |
| R-018 | Past schedules remain bookable until manually changed              | Domain   | Medium     | Medium | Add date guard to booking and search                                       | T-044 |
| R-019 | PII or cookies leak into logs                                      | Security | Low        | High   | pino redaction, no body logging, review checklist                          | —     |
| R-020 | Scope creep (seat maps, classes, multi-leg, refunds)               | Product  | High       | High   | Explicit out-of-scope list; change needs a decision record                 | —     |

## 2. Assumptions

| ID    | Assumption                                                            | If false                               |
| ----- | --------------------------------------------------------------------- | -------------------------------------- |
| A-001 | One flat fare per seat, configured by env                             | Pricing engine work enters scope       |
| A-002 | 100-seat pool per journey is a configuration target, not a hard limit | Capacity assumptions in UI copy change |
| A-003 | One passenger contact per booking                                     | Traveller-per-seat model needed        |
| A-004 | Cancellation releases seats and involves no money                     | Refund modelling enters scope          |
| A-005 | Stripe and Resend accounts are available before S4                    | Payments slip a sprint                 |
| A-006 | PostgreSQL 16+ with row-level locking; no SQLite anywhere             | Concurrency guarantees invalid         |
| A-007 | Both apps share one registrable domain in production                  | Cookie/CORS redesign required          |
| A-008 | One full-stack developer with review capacity                         | Timeline extends                       |
| A-009 | Admin creates schedules ahead of time; no automation from routes      | Scheduling tooling enters scope        |
| A-010 | Only English copy at launch                                           | i18n layer enters scope                |

## 3. Dependencies outside the repository

| Dependency      | Used for                  | Failure mode                                    |
| --------------- | ------------------------- | ----------------------------------------------- |
| Neon PostgreSQL | All durable state         | App healthy but unusable; `/health` returns 503 |
| Vercel          | Hosting both apps         | Total outage; rollback to previous deployment   |
| Stripe (M5)     | Payments, webhooks        | Cannot confirm paid bookings                    |
| Resend (M5)     | Confirmation email        | Booking succeeds, email missing                 |
| GitHub Actions  | Lint/typecheck/test gates | Merge quality drops; run gates locally          |

## 4. Watch list

- Allocation `P2002`/conflict spikes on hot routes → investigate inventory drift (R-002).
- Hold counts growing without conversion → UX problem in checkout (R-004, R-015).
- Webhook retries piling up → idempotency bug (R-006).
- Docs referenced in PRs but stale → process failure (R-011).

## 5. Review cadence

| When           | What                                                     |
| -------------- | -------------------------------------------------------- |
| Every sprint   | Re-score likelihood/impact; close resolved rows          |
| Milestone gate | Confirm blockers (T-038, T-039, T-040) are scheduled     |
| Before launch  | Full pass with owners; no High/High row left unmitigated |
