# Testing Strategy

Status: unit, API contract, and integration layers are **Implemented**. Playwright E2E is **Planned**.

## 1. Layers

| Layer       | Tool                          | Scope                                            | Location                                                            |
| ----------- | ----------------------------- | ------------------------------------------------ | ------------------------------------------------------------------- |
| Unit        | Vitest                        | Schemas, status machines, pure service helpers   | `packages/shared/src/*.test.ts`, `api/src/application/**/*.test.ts` |
| Contract    | Vitest + Supertest            | Routes, guards, validation, error envelopes      | `api/src/modules/*/routes.test.ts`                                  |
| Integration | Vitest + Supertest + Postgres | Transactions, seat races, idempotency, real SQL  | `api/tests/*.integration.test.ts`                                   |
| E2E         | Playwright (planned)          | Search → hold → book journey, admin catalog flow | `web/e2e/` (to create)                                              |

Unit tests never touch the database. Route tests stub services or use `createApp()` against a test
database depending on the suite. Integration tests require a real PostgreSQL database — no mocks of
Prisma, because the guarantees we care about live in SQL (`FOR UPDATE SKIP LOCKED`, unique indexes).

## 2. Test layers in practice

```
packages/shared          validation rules, DTO parsing, enum coverage
api/src/{modules,application} controller wiring, guard behaviour, service rules
api/tests                transactions, concurrency, idempotency, ownership
web/e2e                  the booking journey and the admin catalog journey (planned)
```

## 3. Coverage matrix (milestone 1–3)

| Area                              | Unit | Contract | Integration | Notes                                      |
| --------------------------------- | ---- | -------- | ----------- | ------------------------------------------ |
| Registration / login schemas      | ✅   | ✅       | ✅          | `auth.test.ts`, `auth.integration.test.ts` |
| Role guard and session middleware | —    | ✅       | ✅          | 401/403 paths must stay covered            |
| Station/train/route/schedule CRUD | ✅   | ✅       | —           | Audit write asserted in service tests      |
| Route stop invariants             | ✅   | ✅       | —           | First stop 0/0, monotonic offsets          |
| Journey search                    | ✅   | ✅       | —           | Ordering, empty result, availability math  |
| Seat inventory materialisation    | —    | ✅       | ✅          | Idempotent creation, coach capacity        |
| Hold creation / expiry / release  | ✅   | ✅       | ✅          | TTL, idempotency, ownership                |
| Hold → booking conversion         | ✅   | ✅       | ✅          | Expired hold, replayed key, foreign hold   |
| Direct booking                    | ✅   | ✅       | ✅          | Seat allocation, fare, counter increments  |
| Booking status transitions        | ✅   | ✅       | ✅          | Passenger vs admin matrices                |
| Payments (M5)                     | —    | —        | —           | Not implemented                            |

## 4. Required tests before "done"

Per `AGENTS.md`, a change is not done until lint, typecheck, and the relevant tests pass:

```bash
pnpm lint
pnpm typecheck
pnpm test
```

Every feature adds:

1. A schema test for new fields or constraints in `packages/shared`.
2. A service test for each new rule or transition.
3. A route test for the happy path plus at least one authorization failure.
4. An integration test when the change moves money, seats, or state inside a transaction.

## 5. Concurrency test (mandatory)

The last-seat race is a product guarantee. The test must:

1. Create a schedule with a 100-seat pool (or a small pool such as 1 seat for speed).
2. Fire N parallel booking/hold requests with `Promise.all`, each with its own passenger and key.
3. Assert exactly one success and `N − 1` conflicts.
4. Assert `journey_seat` has no double allocation and `schedule.bookedSeats` equals the confirmed
   count — never negative, never above capacity.

Run it against PostgreSQL 16+, because SQLite or a mock cannot reproduce `SKIP LOCKED` semantics.

## 6. Test data

- Fixtures build a minimal graph: 2 stations, 1 train with 1–2 coaches, 1 route with 2–3 stops, 1
  schedule dated in the future relative to the test clock.
- Never rely on wall-clock dates; compute service dates relative to `new Date()` inside the fixture.
- Integration tests clean tables in dependency order, or wrap each test in a transaction that is rolled
  back.
- Do not seed production-like PII; use `passenger+<n>@example.test`.

## 7. CI gates

| Gate     | Command                       | Blocks merge           |
| -------- | ----------------------------- | ---------------------- |
| Lint     | `pnpm lint`                   | yes                    |
| Types    | `pnpm typecheck`              | yes                    |
| Unit/API | `pnpm test`                   | yes                    |
| Format   | `pnpm format:check`           | yes                    |
| Build    | `pnpm build`                  | yes (main)             |
| E2E      | `pnpm --filter @repo/web e2e` | yes (main, once added) |

Integration suites need `DATABASE_URL` and `BETTER_AUTH_SECRET` in CI secrets. A failed migration
step must fail the pipeline before tests run.

## 8. Known gaps

- No E2E coverage of the passenger journey yet.
- No load test for search at realistic schedule volume.
- Rate limiter has no test for multi-instance behaviour (documented limitation, AMB-010).
- Payments webhook idempotency tests arrive with M5.
