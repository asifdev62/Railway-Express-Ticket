# Error Catalog

Status: **Implemented.** All errors leave the API through `api/src/api/middleware/error-handler.ts`.

## Envelope

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Not enough seats are available",
    "details": { "requestedSeats": 2, "allocatedSeats": 1 }
  }
}
```

- `code` — stable, machine readable, safe to branch on.
- `message` — human readable, may change without notice. Client UI should prefer `code` plus field
  errors from `details`.
- `details` — optional. Zod issue arrays, allocation counts, conflicting status, or a `reason` tag.

## Codes

| HTTP | Code                | Thrown by                                         | Typical cause                                                   |
| ---- | ------------------- | ------------------------------------------------- | --------------------------------------------------------------- |
| 400  | `VALIDATION_ERROR`  | `ValidationError`, `ZodError`, JSON parse failure | Field fails a schema, bad path/query param, malformed body      |
| 401  | `UNAUTHENTICATED`   | `requireAuth`, role guard                         | No or expired session cookie                                    |
| 403  | `FORBIDDEN`         | `requireRole`                                     | Authenticated but the role is not allowed                       |
| 404  | `NOT_FOUND`         | `NotFoundError`, Prisma `P2025`                   | Missing record, or a record owned by another passenger          |
| 409  | `CONFLICT`          | `ConflictError`, Prisma `P2002`/`P2003`           | Duplicate code, seats gone, hold expired, invalid status change |
| 413  | `PAYLOAD_TOO_LARGE` | Body parser                                       | Request body exceeds the 100 kb JSON limit                      |
| 429  | `RATE_LIMITED`      | `rateLimit` middleware                            | More than 60 booking writes per minute per user/IP              |
| 500  | `INTERNAL_ERROR`    | Error middleware fallback                         | Unhandled exception (logged, never exposed)                     |

## Domain-specific conflict details

| Scenario                               | `code`             | `details`                                            |
| -------------------------------------- | ------------------ | ---------------------------------------------------- |
| Not enough seats                       | `CONFLICT`         | `{ requestedSeats, allocatedSeats }`                 |
| Hold already converted / released      | `CONFLICT`         | `{ status: "CONVERTED" \| "RELEASED" \| "EXPIRED" }` |
| Hold expired during checkout           | `CONFLICT`         | `{ reason: "HOLD_EXPIRED" }`                         |
| Idempotency key reused with new intent | `CONFLICT`         | `{ reason: "IDEMPOTENCY_CONFLICT" }`                 |
| Invalid booking status transition      | `CONFLICT`         | `message` names the from/to statuses                 |
| Duplicate station/train/route/coach    | `CONFLICT`         | `message` names the conflicting code/position        |
| Missing station references             | `VALIDATION_ERROR` | `{ stationIds: string[] }`                           |
| Schedule closed for booking            | `CONFLICT`         | `message: "Schedule is not open for booking"`        |

## Semantics worth remembering

1. **404 over 403 for ownership.** Reading another passenger’s hold or booking returns `404 NOT_FOUND`
   so identifiers cannot be probed. `403` is reserved for role failures.
2. **409 is normal in a race.** Losing a seat race is an expected outcome, not a bug. Clients should
   refresh availability instead of retrying immediately.
3. **Validation errors are aggregated.** Zod collects every issue, so clients can highlight several
   fields at once.
4. **No leak of internals.** Prisma errors are mapped to `CONFLICT`/`NOT_FOUND`; anything unmapped
   becomes `INTERNAL_ERROR` and the original error is logged with `pino`.
5. **`Retry-After` is seconds.** Sent only with `429`; clients must honour it.

## Client guidance

```ts
type ApiErrorBody = {
  error: {
    code:
      | "VALIDATION_ERROR"
      | "UNAUTHENTICATED"
      | "FORBIDDEN"
      | "NOT_FOUND"
      | "CONFLICT"
      | "PAYLOAD_TOO_LARGE"
      | "RATE_LIMITED"
      | "INTERNAL_ERROR";
    message: string;
    details?: unknown;
  };
};
```

- `VALIDATION_ERROR` → render field-level feedback from `details` (Zod issues have `path`).
- `UNAUTHENTICATED` → redirect to `/login` and preserve the return path.
- `CONFLICT` with seat details → re-fetch `/bookings/availability/:scheduleId`.
- `RATE_LIMITED` → disable the submit button for `Retry-After` seconds.
