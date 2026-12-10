# REST API Design — Railway Ticket Express

Status: **Implemented** for `/api/v1` catalog, booking, and auth surfaces. Payments are **Planned**.

The Express API is the only component that touches PostgreSQL. The Next.js app talks to it through
same-origin rewrites, so the browser never sees a second origin and no CORS relaxation is needed.

## 1. Principles

1. **Contracts live in Zod.** Every request and response shape is declared in `packages/shared`
   (`catalog.ts`, `booking.ts`, `auth.ts`). Controllers parse with those schemas; there are no
   hand-written validators on the server.
2. **One module per domain.** `api/src/modules/catalog`, `api/src/modules/booking`,
   `api/src/modules/auth`. Controllers validate and translate; services in
   `api/src/application` hold rules; repositories in `api/src/infrastructure` hold Prisma and raw
   SQL.
3. **No cross-module table access.** Booking reads schedules through
   `catalogService.getScheduleForBooking`, never through `prisma.schedule`.
4. **Validate at the boundary.** Body, query, and path parameters are parsed before any service call.
   Malformed input becomes a `400 VALIDATION_ERROR`, never a stack trace.
5. **Errors are typed.** `AppError` subclasses carry an HTTP status and a stable machine code; the
   error middleware owns the JSON shape.
6. **State changes are explicit.** Seat allocation, hold conversion, and status transitions run in a
   single transaction with row locks (see `database/SEAT_INVENTORY.md`).

## 2. API-relevant unresolved decisions

Open questions are tracked as `AMB-###` in
[`../architecture/UNRESOLVED_DECISIONS.md`](../architecture/UNRESOLVED_DECISIONS.md). The API-relevant
subset:

| ID      | Topic                                           | Decision                                                                                                  |
| ------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| AMB-006 | Registration field validation                   | Only Better Auth core fields are accepted; `role` is server-owned and not client-writable.                |
| AMB-007 | Booking reference format                        | `bookingReference` is opaque to clients (`RTE-` + 10 hex chars). No checksum or parsing rule is promised. |
| AMB-008 | Duplicate submission product behaviour          | Technical idempotency only, scoped per passenger. Repeated submissions are never merged server-side.      |
| AMB-011 | Performance, retention, audit targets           | No published rate-limit contract, retention API, or audit endpoint yet. See §10 and §11.                  |
| AMB-012 | Formatting rules for names, train fields, money | Minimal normalisation (trim, uppercase codes); money is integer minor units + ISO 4217 code.              |

## 3. Base path and versioning

| Concern     | Rule                                                                        |
| ----------- | --------------------------------------------------------------------------- |
| Base path   | `/api/v1`                                                                   |
| Auth host   | `/api/auth/*` (Better Auth, mounted before the JSON body parser)            |
| Health      | `/health` (unversioned, returns `503` when the database is unreachable)     |
| Versioning  | The major version lives in the path. Breaking changes require `/api/v2`.    |
| Deprecation | Announce in `api/ENDPOINT_REFERENCE.md`, keep the old path for one release. |

`/api/auth/*` is deliberately outside `/api/v1`: Better Auth owns those paths and must receive the
raw request stream for cookie and callback handling.

## 4. Representation conventions

- JSON only; `Content-Type: application/json` for bodies. Mutations that succeed with no body return
  `204`.
- Field names are `camelCase` in JSON and map to `camelCase` Prisma fields; tables are `snake_case`.
- Entity IDs are opaque strings (cuid). Clients must not parse them.
- Timestamps are ISO 8601 UTC with milliseconds (`2026-01-31T04:15:00.000Z`).
- Service dates are date-only strings (`YYYY-MM-DD`, UTC calendar date).
- Money is an integer in minor units plus an ISO 4217 currency code (`totalAmount`,
  `currency`). No floats, no implicit currency.
- Enums are upper snake case (`SCHEDULED`, `CONFIRMED`, `SOLD_OUT`).
- Codes are normalised server-side: station/train/route/coach codes are trimmed and uppercased.

## 5. Response envelopes

Three shapes exist. Pick the one that matches the endpoint type:

| Endpoint type   | Shape                                      | Example                              |
| --------------- | ------------------------------------------ | ------------------------------------ |
| Single resource | `{ "data": <dto> }`                        | `GET /api/v1/catalog/stations/:id`   |
| Collection      | `{ "data": <dto>[], "pagination": {...} }` | `GET /api/v1/admin/catalog/stations` |
| No content      | empty body, `204`                          | `DELETE .../stations/:id`            |
| Error           | `{ "error": { code, message, details? } }` | any failing request                  |

`pagination` is always `{ page, limit, total, totalPages }` and `totalPages` is `0` when `total` is
`0`. Reads are paginated by default (`page=1`, `limit=20`), and `limit` is capped at `100`.

## 6. Validation

- Query strings are coerced (`page`, `limit`, booleans as `"true"`/`"false"`, seat numbers).
- `date` query values must be real calendar dates in `YYYY-MM-DD`.
- Route stops are valid only when the first stop has offset `0` and every stop is at or after the
  previous departure (`catalog.ts` → `routeStopsSchema`).
- Seat selection accepts either `seatNumbers` or `seatCount`; if both are sent, `seatCount` must
  equal the number of seats. Maximum 100 seats per request.
- Any schema failure returns `400` with `details: ZodIssue[]` so the client can map errors to fields.

## 7. Errors

The full list is in [`ERROR_CATALOG.md`](./ERROR_CATALOG.md). The contract:

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Not enough seats are available",
    "details": { "requestedSeats": 3, "allocatedSeats": 1 }
  }
}
```

Rules:

- `code` is stable and machine readable; `message` is human readable and may change.
- `details` is optional and may contain Zod issues, allocation counts, or the conflicting status.
- Unexpected exceptions are logged with the pino logger and returned as `500 INTERNAL_ERROR` with no
  internal detail.
- Handlers never build error JSON themselves; they `throw` an `AppError`.

## 8. Authentication and authorization

- Sessions are Better Auth cookies: `HTTP-only`, `Secure` in production, `SameSite=Lax`, 7-day
  lifetime with a 1-day rolling refresh.
- `requireAuth` resolves the session per request through `auth.api.getSession` and attaches
  `req.user`/`req.session`.
- `requireRole(...roles)` checks the server-owned `role` claim (`PASSENGER`, `STAFF`, `ADMIN`).
- Missing session → `401 UNAUTHENTICATED`; wrong role → `403 FORBIDDEN`.
- Role bootstrap: `ADMIN_EMAILS` / `STAFF_EMAILS` promote at sign-up. Clients cannot set roles.
- User-owned resources return `404` for another user’s row (not `403`), so IDs are not enumerable.

| Surface                             | Anonymous | Passenger | Staff      | Admin            |
| ----------------------------------- | --------- | --------- | ---------- | ---------------- |
| `GET /health`                       | yes       | yes       | yes        | yes              |
| `GET /catalog/stations*`            | yes       | yes       | yes        | yes              |
| `GET /catalog/journeys/search`      | yes       | yes       | yes        | yes              |
| `GET /bookings/availability/:id`    | yes       | yes       | yes        | yes              |
| Holds and own bookings              | no        | yes       | yes        | yes              |
| `GET /admin/catalog/*`              | no        | no        | no         | yes              |
| `GET /admin/bookings*`              | no        | no        | yes (read) | yes (read/write) |
| `PATCH /admin/bookings/:id/status`  | no        | no        | no         | yes              |
| `POST /admin/bookings/expire-holds` | no        | no        | no         | yes              |
| `GET/PATCH /admin/users*`           | no        | no        | no         | yes              |

## 9. Idempotency

`POST /bookings/holds` and `POST /bookings` accept an idempotency key either in the body
(`idempotencyKey`, 1–128 chars) or the `Idempotency-Key` header.

- Both are allowed, but if both are present they must match.
- Keys are scoped to the authenticated passenger (`@@unique([passengerId, idempotencyKey])`).
- A replay of a successful hold returns the same hold with `200` instead of `201`.
- A replay of a used or expired hold key returns `409` with `details.reason = "IDEMPOTENCY_CONFLICT"`.
- A replay of a booking key returns the existing booking (`200`).
- Concurrent duplicates are resolved by the unique constraint, then re-read; there is no
  cross-passenger de-duplication (AMB-008).

## 10. Rate limiting

Implemented as an in-process fixed-window limiter (`api/src/api/middleware/rate-limit.ts`), keyed by
`req.user.id` when authenticated and by IP otherwise.

| Scope                  | Window | Max | Headers                                                     |
| ---------------------- | ------ | --- | ----------------------------------------------------------- |
| `POST /bookings/holds` | 60 s   | 60  | `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` |
| `POST /bookings`       | 60 s   | 60  | same, plus `Retry-After` on `429`                           |

Known limitation: the bucket store is per process, so limits reset on deploy and are not shared
across serverless instances (AMB-010/AMB-011). Auth endpoints rely on Better Auth plus edge
protection until a shared store is introduced.

## 11. Concurrency contract

Booking correctness is a server guarantee, not a client convention:

1. Seat inventory is materialised from coach configuration before allocation.
2. Allocation uses `SELECT ... FOR UPDATE SKIP LOCKED` so parallel requests never pick the same row.
3. A hold row is locked before release, conversion, or expiry.
4. `schedule.bookedSeats` is incremented in the same transaction as the seat update and decremented
   with a `GREATEST(... , 0)` guard, so the counter cannot go negative.
5. Clients may see `409` when they lose a race; they must re-read availability rather than retry
   blindly.

## 12. Change policy

- Additive response fields are non-breaking; removals and renames are breaking.
- New required request fields are breaking for clients; provide a default instead.
- Every enum value added must be reflected in `packages/shared` and in
  `api/ENDPOINT_REFERENCE.md` in the same change.
- Contracts are covered by unit tests in `packages/shared/src/*.test.ts` and by integration tests in
  `api/tests/`.
