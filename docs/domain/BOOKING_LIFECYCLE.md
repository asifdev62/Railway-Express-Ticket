# Booking Lifecycle

Status: **Implemented** for holds and bookings. The payment gate (M5) will insert a `PENDING` booking
state into the flow — see AMB-004 before changing the current transitions.

## 1. Seats, holds, and bookings

Three machines run together. A booking is valid only while its seats are `BOOKED`; a hold owns `HELD`
seats only while it is `ACTIVE`.

### 1.1 Seat

```mermaid
stateDiagram-v2
  [*] --> AVAILABLE
  AVAILABLE --> HELD: create hold
  HELD --> BOOKED: convert hold
  HELD --> AVAILABLE: release / expire
  AVAILABLE --> BOOKED: direct booking
  BOOKED --> AVAILABLE: cancel / admin expire
```

### 1.2 Hold

```mermaid
stateDiagram-v2
  [*] --> ACTIVE: POST /bookings/holds
  ACTIVE --> CONVERTED: POST /bookings { holdId }
  ACTIVE --> RELEASED: DELETE /bookings/holds/:id
  ACTIVE --> EXPIRED: expiresAt reached
  CONVERTED --> [*]
  RELEASED --> [*]
  EXPIRED --> [*]
```

- Default TTL 600 s (`SEAT_HOLD_TTL_SECONDS`, 30 s – 24 h).
- `ACTIVE` is the only state that can convert.
- Releasing or expiring an already-terminal hold is a no-op (`204`), not an error.
- A converted hold cannot be released; attempting it returns `409`.

### 1.3 Booking

```mermaid
stateDiagram-v2
  [*] --> CONFIRMED: create (direct or from hold)
  CONFIRMED --> CANCELLED: passenger or admin
  PENDING --> CONFIRMED: admin (today) / payment webhook (M5)
  PENDING --> CANCELLED: admin
  PENDING --> EXPIRED: admin
```

Current creation always yields `CONFIRMED`. `PENDING` exists for the future payment gate and for
admin correction; there is no path that creates it today.

## 2. Transition matrix

`canTransitionBookingStatus(from, to, isAdmin)`:

| From        | To          | Passenger | Admin    |
| ----------- | ----------- | --------- | -------- |
| any         | same        | ✅ no-op  | ✅ no-op |
| `CONFIRMED` | `CANCELLED` | ✅        | ✅       |
| `CONFIRMED` | `EXPIRED`   | ❌        | ❌       |
| `CONFIRMED` | `PENDING`   | ❌        | ❌       |
| `PENDING`   | `CONFIRMED` | ❌        | ✅       |
| `PENDING`   | `CANCELLED` | ❌        | ✅       |
| `PENDING`   | `EXPIRED`   | ❌        | ✅       |
| `CANCELLED` | anything    | ❌        | ❌       |
| `EXPIRED`   | anything    | ❌        | ❌       |
| `PENDING`   | `PENDING`   | no-op     | no-op    |

Any other pair returns `409` naming both statuses. Admin changes write an audit row
(`booking.status.update` with `{ from, to }`).

## 3. Happy path (hold-then-book)

| Step | Actor     | Action                                   | State change                                          |
| ---- | --------- | ---------------------------------------- | ----------------------------------------------------- |
| 1    | Passenger | `GET /bookings/availability/:scheduleId` | Seats materialised; expired holds swept               |
| 2    | Passenger | `POST /bookings/holds`                   | Hold `ACTIVE`, N seats `HELD`, `bookedSeats += N`     |
| 3    | UI        | Countdown from `expiresAt`               | —                                                     |
| 4    | Passenger | `POST /bookings { holdId, contact }`     | Booking `CONFIRMED`, seats `BOOKED`, hold `CONVERTED` |
| 5    | Admin     | `GET /admin/bookings?reference=…`        | Read-only verification                                |

Counter note: seats are counted once, when held. Conversion does not increment again; release and
cancellation decrement.

## 4. Direct booking path

`POST /bookings { scheduleId, seatCount|seatNumbers, contact }` skips the visible hold but runs the
same allocation statement with `AVAILABLE → BOOKED`. Use it for single-step checkout; the hold path
remains the default for the passenger UI because it protects seats during form entry.

## 5. Failure and recovery

| Trigger                          | Response                                    | Recovery                          |
| -------------------------------- | ------------------------------------------- | --------------------------------- |
| Hold TTL elapsed before checkout | `409 { reason: "HOLD_EXPIRED" }`            | Re-select seats, new hold         |
| Seats taken mid-flow             | `409 { requestedSeats, allocatedSeats }`    | Re-fetch availability             |
| Duplicate submit (same key)      | `200` with the same resource                | Safe to show success              |
| Duplicate submit (used key)      | `409 IDEMPOTENCY_CONFLICT`                  | Start a new intent with a new key |
| Hold owned by someone else       | `404 NOT_FOUND`                             | Do not reveal existence           |
| Schedule cancelled/inactive      | `409 Schedule is not open for booking`      | Offer another schedule            |
| Passenger cancels                | `200`, seats back to pool, counter adjusted | No refund (out of scope)          |
| Admin expires a stale booking    | `200`, seats released, audited              | Same as cancel for inventory      |

## 6. Timing rules

- All comparisons use server time in UTC; client clocks are irrelevant.
- `expiresAt` is set once at hold creation and never extended (no sliding window).
- A hold is valid while `status = ACTIVE` **and** `expiresAt > now`; both are checked on conversion.
- Lazy expiry may leave seats visibly `HELD` shortly after the deadline; a booking attempt still fails.
- `serviceDate` is derived from `departureAt`; a schedule in the past can still be `SCHEDULED` until an
  admin changes it. Blocking past-date search is a pending task (see `planning/TASK_BREAKDOWN.md`).

## 7. Invariants to assert in tests

1. `seats.length = booking.seatCount = hold.seatCount` at conversion.
2. No seat has both `holdId` and `bookingId` set while `BOOKED`.
3. `schedule.bookedSeats` equals counted `HELD + BOOKED` seats after every operation.
4. A cancelled booking’s seats are `AVAILABLE` with null ownership.
5. Replaying any successful mutation with the same idempotency key never creates a second row.
