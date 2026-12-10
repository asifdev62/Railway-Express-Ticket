# Deployment and Operations

Status: local development is **Implemented**; production topology is **Planned** (M6).

## 1. Target topology

| Component | Platform                    | Notes                                                              |
| --------- | --------------------------- | ------------------------------------------------------------------ |
| Web       | Vercel (Next.js)            | `web` root directory, server-side rewrites to the API              |
| API       | Vercel serverless functions | `api` build output (`tsup`/handler), same region as DB             |
| Database  | Neon PostgreSQL             | Pooled connection string for serverless, direct URL for migrations |
| Payments  | Stripe test mode            | Hosted checkout + webhook endpoint                                 |
| Email     | Resend                      | Booking confirmation                                               |

Both apps live on the same registrable domain so cookies remain first-party. `API_INTERNAL_URL` must
point at the deployed API origin.

## 2. Environments

| Environment | Web                     | API                     | Database         |
| ----------- | ----------------------- | ----------------------- | ---------------- |
| Local       | `http://localhost:3000` | `http://localhost:4000` | local PostgreSQL |
| Preview     | Vercel preview URL      | Vercel preview URL      | branch database  |
| Production  | production domain       | internal API domain     | Neon production  |

Never share a database between preview and production. Every preview environment gets its own
`BETTER_AUTH_SECRET`.

## 3. Environment variables

| Variable                | Required | Scope   | Notes                                     |
| ----------------------- | -------- | ------- | ----------------------------------------- |
| `DATABASE_URL`          | yes      | API, db | Pooled URL in serverless runtime          |
| `DIRECT_URL`            | planned  | db      | Direct URL for `prisma migrate deploy`    |
| `BETTER_AUTH_SECRET`    | yes      | API     | ≥ 32 chars, per environment               |
| `BETTER_AUTH_URL`       | yes      | API     | Public API origin                         |
| `TRUSTED_ORIGINS`       | yes      | API     | Comma-separated web origins               |
| `ADMIN_EMAILS`          | no       | API     | Bootstrap only; remove after first admin  |
| `STAFF_EMAILS`          | no       | API     | Bootstrap only                            |
| `SEAT_HOLD_TTL_SECONDS` | no       | API     | Default `600`                             |
| `TICKET_FARE_MINOR`     | no       | API     | Flat fare in minor units                  |
| `TICKET_CURRENCY`       | no       | API     | ISO 4217, default `INR`                   |
| `API_INTERNAL_URL`      | yes      | Web     | Rewrite target for `/api/*` and `/health` |
| `LOG_LEVEL`             | no       | API     | `info` in production                      |

`config/env.ts` fails fast: a missing or malformed value stops the process at boot rather than
degrading silently.

## 4. Build and release

```bash
pnpm install --frozen-lockfile
pnpm db:generate
pnpm build
pnpm typecheck && pnpm lint && pnpm test
```

Release order:

1. Run `prisma migrate deploy` against the target database.
2. Deploy the API.
3. Verify `GET /health` returns `200` with `checks.database = "up"`.
4. Deploy the web app.
5. Smoke test: search a journey, create a hold, convert it to a booking.

Migrations are additive-first. Destructive changes ship in two releases (add new column → backfill →
switch reads → drop old column) so a rollback never loses data.

## 5. Serverless considerations

| Concern            | Reality                                                   | Action                                        |
| ------------------ | --------------------------------------------------------- | --------------------------------------------- |
| Rate limit buckets | In-memory per instance; resets on cold start (AMB-010)    | Add shared store or edge rate limiting        |
| Prisma connections | Use Neon pooled URL; one client per process               | Keep the singleton in `packages/db`           |
| Hold expiry        | Lazy sweep on read/write paths, no cron                   | Add scheduled sweep only if latency hurts     |
| Long transactions  | `maxWait 10s`, `timeout 20s` in `repository.transaction`  | Watch lock contention on hot schedules        |
| Auth callbacks     | Better Auth needs the raw stream and the exact public URL | Do not add a body parser before `/api/auth/*` |

## 6. Observability

- Logs: pino JSON to stdout, collected by the platform. Filter by `req.id` for a request trace.
- Health: `/health` for uptime monitors; it returns `503` when the database is unreachable, so alert
  on non-200.
- Audit: `audit_log` rows for admin catalog changes and admin booking status changes.
- Planned: error tracking (Sentry or equivalent), booking funnel metrics, alert on `P2002` spikes in
  seat allocation (sign of hot-route contention).

## 7. Backup and recovery

- Neon point-in-time restore is the primary recovery mechanism; verify retention before launch.
- Test a restore into a branch database at least once per milestone.
- Payment events (M5) must be replayable from Stripe, so webhook handlers must be idempotent.

## 8. Incident runbook (short)

1. Check `/health` → if the database is down, escalate to the database provider status page.
2. Check error logs for `INTERNAL_ERROR` bursts and the top stack signature.
3. If bookings fail with `CONFLICT` across many schedules, verify seat inventory counts and
   `schedule.bookedSeats` for drift.
4. If a bad release is suspected, roll back the web app first (API is contract-stable), then the API.
5. Record the incident, the affected booking references, and the recovery action.

## 9. Launch checklist (M6)

- [ ] Production secrets set and rotated from any development values.
- [ ] `ADMIN_EMAILS`/`STAFF_EMAILS` emptied after bootstrap.
- [ ] Migrations applied and a restore rehearsal completed.
- [ ] Health monitor and error alerting enabled.
- [ ] Stripe live-mode keys absent; test mode only until payments are signed off.
- [ ] Cookies verified as `Secure` + `HTTP-only` on the production domain.
- [ ] Backup retention and PII handling reviewed.
