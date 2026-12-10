# Security Design

Status: **Implemented** controls are listed with their source file; **Planned** items are marked.

## 1. Trust boundaries

| Boundary            | Crossing                                       | Control                                            |
| ------------------- | ---------------------------------------------- | -------------------------------------------------- |
| Browser → Next.js   | HTML, forms, server actions                    | Session cookie validation, same-site routing       |
| Next.js → API       | Server-side rewrite of `/api/*`, `/health`     | Internal network call, cookie forwarded explicitly |
| Browser → API       | Direct rewrite of `/api/*` (browser initiated) | Same-origin policy, Better Auth origin allow-list  |
| API → PostgreSQL    | Prisma + pooled connection                     | Credentials from env, TLS in production            |
| API → Stripe/Resend | Planned outbound HTTPS                         | Secret keys in env, webhook signature verification |

There is no CORS header configuration, by design. All browser traffic is same-origin through the
Next.js rewrite, so cross-site cookies are never needed.

## 2. Authentication

- Better Auth with the Prisma adapter; email + password (`minPasswordLength: 8`, max `128`).
- Email verification is disabled for the MVP; enabling it is a launch decision.
- Session lifetime 7 days, rolling refresh after 1 day, stored in the `session` table.
- Cookie flags: `HTTP-only`, `SameSite=Lax`, `Secure` in production, no `Domain` override.
- Secrets: `BETTER_AUTH_SECRET` must be ≥ 32 characters and is validated at boot.
- Sign-out revokes the session row; the API never issues its own token format.

**Do not** roll custom auth, add a second cookie, or introduce cross-site embedding.

## 3. Authorization

Two guards, applied per route (`api/src/modules/auth/middleware.ts`):

| Guard              | Behaviour                                               |
| ------------------ | ------------------------------------------------------- |
| `requireAuth`      | Resolves the session; `401` when absent                 |
| `requireRole(...)` | Parses `role` with `roleSchema`; `403` when not allowed |

Rules:

1. Roles are server-owned. `role` is `input: false` in Better Auth, so sign-up payloads cannot set it.
2. Bootstrap comes from `ADMIN_EMAILS` / `STAFF_EMAILS`, matched case-insensitively at user creation.
3. User-owned reads and writes are scoped by `passengerId`; foreign rows return `404`, not `403`.
4. Admin-only mutations write an audit record in the same transaction.
5. Staff is read-only: `GET /admin/bookings` is allowed; status changes are Admin-only.

## 4. Input handling

- Every body, query, and path parameter passes a Zod schema from `packages/shared`.
- JSON body limit is 100 kb; larger bodies get `413 PAYLOAD_TOO_LARGE`.
- Strings are trimmed, emails lowercased, codes uppercased, and lengths capped.
- IDs are validated as 1–64 character opaque strings before hitting the database.
- Prisma parameterises all queries; the few raw statements use `Prisma.sql` tagged templates with
  bound parameters, never string interpolation.
- No user input is written to logs as-is beyond IDs and enum values.

## 5. Abuse resistance

| Control       | Current state                                                             |
| ------------- | ------------------------------------------------------------------------- |
| Rate limiting | Fixed window, 60 writes/min per user or IP on hold and booking creation   |
| Body size     | 100 kb JSON cap                                                           |
| Headers       | `helmet()` defaults (HSTS in production, no `x-powered-by`, CSP baseline) |
| Enumeration   | `404` for foreign resources, opaque cuid IDs                              |
| Seat hoarding | Holds expire after `SEAT_HOLD_TTL_SECONDS` and are released lazily        |
| Timing        | Not a stated requirement; avoid adding user-existence oracles             |

Gaps tracked as AMB-010/AMB-011: the limiter is per process, there is no shared store, and there is
no published contract for auth-endpoint limits.

## 6. Payment security (Planned — M5)

- Stripe **hosted checkout** only. Card data never touches our servers, logs, or database.
- Create the checkout session server-side from a `CONFIRMED`/`PENDING` booking, never from client
  amounts.
- Webhooks are verified against the raw request body with the signing secret; the JSON body parser
  must be bypassed for that route, exactly like `/api/auth/*`.
- Webhook handling must be idempotent (store the event id) and must not trust client-supplied status.
- Amounts come from the server-side fare calculation (`seatCount × TICKET_FARE_MINOR`), never from the
  request body.

## 7. PII and logging

| Data               | Stored                           | Logged?                        |
| ------------------ | -------------------------------- | ------------------------------ |
| Name, email, phone | `user`, `booking`                | IDs only, never the raw values |
| Password hash      | `account.password` (bcrypt)      | Never                          |
| Session token      | `session.token` + cookie         | Never (redacted)               |
| IP / user agent    | `session.ipAddress`, `userAgent` | Allowed, truncated             |
| Audit metadata     | `audit_log.metadata` (JSON)      | Allowed, no secrets            |

`pino-http` is configured with the shared logger; do not add request-body logging.

## 8. Threat table

| Threat                                  | Impact                  | Mitigation                                                         |
| --------------------------------------- | ----------------------- | ------------------------------------------------------------------ |
| Oversell under concurrent booking       | Revenue/trust loss      | Row locks + `SKIP LOCKED` + counter guard (see database docs)      |
| Booking another passenger’s hold        | Data leak / theft       | Ownership check on every hold/booking read and write               |
| Role escalation through sign-up payload | Privilege escalation    | `role` is server-owned and not client-writable                     |
| Hold hoarding / inventory exhaustion    | Availability loss       | TTL expiry, lazy sweep, per-user write limit                       |
| Duplicate submission double-booking     | Duplicate charges       | `(passengerId, idempotencyKey)` unique constraints                 |
| Webhook forgery (planned)               | Fake confirmed payments | Raw-body signature verification, event idempotency                 |
| Secret leakage in repo                  | Full compromise         | `.env` gitignored, env validated at boot, secrets only in platform |
| Enumeration of other users’ bookings    | Privacy breach          | `404` for foreign rows, opaque IDs                                 |

## 9. Security checklist for every change

- [ ] New route has an explicit guard (`requireAuth`, `requireRole`) or a documented reason to be public.
- [ ] User-owned access filters by the authenticated passenger id.
- [ ] Bodies/queries/path params parsed with a schema in `packages/shared`.
- [ ] No secrets, tokens, or cookies in logs or error `details`.
- [ ] Admin mutation writes an audit record.
- [ ] New transaction touches seats/holds with the documented lock order.
- [ ] Money arithmetic stays in integer minor units.
- [ ] Integration test covers the authorization failure path.
