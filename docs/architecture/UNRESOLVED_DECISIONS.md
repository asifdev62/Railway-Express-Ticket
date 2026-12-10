# Unresolved Decisions

Status: living register. `AMB-###` IDs are referenced from requirements, API docs, and pull requests.

Each row states the question, what the code does **today**, and what must happen for the row to close.

| ID      | Area     | Topic                                      | What we do today                                                               | Needed by | Status   |
| ------- | -------- | ------------------------------------------ | ------------------------------------------------------------------------------ | --------- | -------- |
| AMB-001 | Domain   | Multi-leg / connecting journeys            | Single-segment search only; a leg must run source → destination on one route   | M6+       | Deferred |
| AMB-002 | Domain   | Seat map vs coach capacity                 | Coach-level capacity only; `journey_seat` rows are generated, no visual map    | M4        | Accepted |
| AMB-003 | Domain   | Cancellation and refunds                   | `CONFIRMED → CANCELLED` releases seats; no refund, fee, or policy is modelled  | M5        | Open     |
| AMB-004 | Payments | Capture timing and booking status          | Booking is created `CONFIRMED`; no payment gate exists                         | M5        | Open     |
| AMB-005 | Web      | Search → seat selection → checkout         | No passenger booking UI yet; availability endpoint exists                      | M4        | Open     |
| AMB-006 | API      | Registration field validation              | Only Better Auth core fields; extra user fields rejected; `role` server-owned  | —         | Resolved |
| AMB-007 | API      | Booking reference format                   | Opaque `RTE-` + 10 hex chars, unique; no checksum, no client parsing           | —         | Resolved |
| AMB-008 | API      | Duplicate submission product behaviour     | Technical idempotency per passenger key; repeated submissions are never merged | —         | Resolved |
| AMB-009 | Database | Hold expiry enforcement                    | Lazy sweep on read/write paths; no worker, no cron                             | —         | Resolved |
| AMB-010 | Ops      | Rate-limit storage                         | In-process `Map`, per instance; resets on cold start                           | M6        | Open     |
| AMB-011 | NFR      | Rate-limit contract, retention, audit APIs | 60 writes/min on booking paths; no retention policy; no audit read endpoint    | M6        | Open     |
| AMB-012 | API      | Formatting rules for names and money       | Trim + length caps; codes uppercased; money integer minor units + ISO 4217     | —         | Accepted |

## Notes per item

### AMB-001 — Multi-leg journeys

Search returns only schedules whose route contains the source stop **before** the destination stop.
Connecting itineraries, split tickets, and leg pricing are out of scope for the MVP. Revisit only
after payments ship; it changes the booking aggregate, not just the query.

### AMB-002 — Seat map vs capacity

The MVP books a seat **number** from a generated pool so the API can allocate atomically, but the UI
commitment is coach-level capacity. If a visual seat map is added later, `journey_seat.coachCode` and
`seatInCoach` already carry enough structure; what is missing is a layout model (rows, aisles, types).

### AMB-003 — Cancellation and refunds

Cancellation exists as a state transition so seats are released and the counter stays honest. There is
no refund calculation, no cancellation window, and no policy text. Decide before payment launch:
who can cancel, until when, and whether money moves.

### AMB-004 — Payments

Currently `booking.status` starts at `CONFIRMED`. With Stripe, the intended flow is:

```
hold CONVERTED → booking PENDING → checkout.session.completed (webhook) → CONFIRMED
```

This requires the webhook to be the only writer of `CONFIRMED` for paid bookings, plus an expiry path
for abandoned sessions. Until decided, do not "fix" the current behaviour in isolation.

### AMB-005 — Booking UI

The API supports availability, holds, and direct booking, but the web app has no search, seat
selection, or checkout screens. Flow, empty states, and hold countdown UX need a decision in
`design/UX_FLOWS.md` before implementation.

### AMB-006 — Registration fields (resolved)

Decision: accept only Better Auth core fields (`name`, `email`, `password`) plus server-owned `role`.
No admin-created users in this milestone. Guests cannot set a role through any payload.

### AMB-007 — Booking reference (resolved)

Decision: `reference` is opaque. Format `RTE-XXXXXXXXXX` (uppercase hex from `randomBytes(5)`), unique
index, no checksum. Clients must not parse or reconstruct it. Changing the format later is
non-breaking as long as the field stays a string.

### AMB-008 — Duplicate submissions (resolved)

Decision: idempotency is a technical contract, scoped to a passenger. There is no product-level merge
of two separate submissions, and no cross-passenger dedupe. A replayed key returns the original
resource or `409 IDEMPOTENCY_CONFLICT`.

### AMB-009 — Hold expiry (resolved)

Decision: expiry is lazy (`api/src/application/booking/expiration.ts`) and runs before availability reads, hold
creation, and booking creation, plus an admin-triggered sweep. This avoids a worker at MVP scale.
Revisit if seat release latency becomes visible to passengers.

### AMB-010 — Rate-limit storage (open)

The limiter keeps buckets in a module-level `Map` (max 5 000 keys, swept on write). On serverless this
means per-instance limits and resets on cold start. Options: Upstash/Redis fixed window, platform edge
rules, or a Postgres-backed counter. Choose before launch and publish the contract.

### AMB-011 — Performance, retention, audit (open)

No SLOs are published, no data retention window is defined for sessions/audit logs, and there is no
audit read endpoint even though rows are written. Decide: p95 latency targets for search and booking,
retention for `audit_log` and expired holds, and whether Staff needs an audit view.

### AMB-012 — Formatting (accepted)

Names: trim, 2–120 chars, no transliteration. Codes: uppercase `A–Z0–9-`, length by entity. Money:
integer minor units with `TICKET_CURRENCY`. Phone: digit/space/`+ - ( )`, 6–20 chars. No locale-aware
formatting on the server; presentation belongs to the web app.

## How to close a row

1. Write the decision and its consequences in the row.
2. Update the affected document(s) and the code in the same pull request.
3. Change `Status` to `Resolved` (or `Accepted` when the risk is knowingly carried).
4. Reference the `AMB-###` id in the commit body.
