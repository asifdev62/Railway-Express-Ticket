# Seat Inventory and Concurrency

Status: **Implemented** in `api/src/application/booking/service.ts` and
`api/src/infrastructure/repositories/booking.repository.ts`.
This is the most correctness-sensitive part of the system; read it before changing any booking code.

## 1. Two-layer model

| Layer               | Storage                     | Purpose                                                      |
| ------------------- | --------------------------- | ------------------------------------------------------------ |
| Configured capacity | `coach.seatCount` per train | What marketing and search display (`capacity = Σ seatCount`) |
| Physical inventory  | `journey_seat` per schedule | What the allocator can actually lock and sell                |

`journey_seat` is **materialised lazily**: the first availability read, hold, or booking for a
schedule generates one row per configured seat (`coachCode` + `seatInCoach`, numbered 1…N in coach
position order). `createMany({ skipDuplicates: true })` makes this idempotent, and the schedule row is
locked first so two concurrent first-reads cannot interleave.

```
capacity 100  =  C1 (60 seats) + C2 (40 seats)
journey_seat  =  #1..#60  → C1 / 1..60
                 #61..#100 → C2 / 1..40
```

## 2. Seat states

```
AVAILABLE ──hold──▶ HELD ──convert──▶ BOOKED
    ▲                 │                  │
    └──release/expire─┘                  │
    └────────────cancel──────────────────┘
```

- `AVAILABLE`: free. `holdId`, `bookingId`, `heldUntil` are `NULL`.
- `HELD`: reserved by an active hold until `heldUntil`.
- `BOOKED`: owned by a confirmed booking.

Invariant: a seat is never in two states, and `holdId`/`bookingId` are only set in the matching state.

## 3. Allocation algorithm

Allocation is one SQL statement, so it is atomic without read-modify-write races:

```sql
WITH picked AS (
  SELECT id
  FROM journey_seat
  WHERE scheduleId = $1
    AND status = 'AVAILABLE'
    [AND seatNumber IN (...)]        -- only when the client chose seats
  ORDER BY seatNumber
  LIMIT $2
  FOR UPDATE SKIP LOCKED
)
UPDATE journey_seat AS seat
SET status = 'HELD', holdId = $3, heldUntil = $4, updatedAt = NOW()
FROM picked
WHERE seat.id = picked.id
RETURNING seat.*;
```

Why it is correct:

- `FOR UPDATE` locks candidate rows for the duration of the transaction.
- `SKIP LOCKED` makes a concurrent request step over locked rows instead of blocking, so throughput
  stays flat under contention and the loser simply gets fewer rows.
- The caller compares `allocated.length` with the requested count; a shortfall throws `409` and the
  whole transaction rolls back (no partial allocation, no leaked hold).

Direct booking uses the same pattern, flipping `AVAILABLE → BOOKED` in one statement.

## 4. Lock order

Always acquire locks in this order to avoid deadlocks:

1. `schedule` (`SELECT ... FOR UPDATE`) — only when materialising inventory.
2. `seat_hold` (when converting, releasing, or expiring a known hold).
3. `journey_seat` (inside the allocation/convert statement).
4. `booking` (when changing status).

Never lock seats before a hold and never lock two schedules in one transaction.

## 5. Photos of each operation

| Operation         | Writes                                              | Counter behaviour           |
| ----------------- | --------------------------------------------------- | --------------------------- |
| Availability read | materialise missing seats, expire due holds         | decrement on expiry         |
| Create hold       | `seat_hold` row, seats → `HELD`                     | `bookedSeats += allocated`  |
| Release hold      | seats → `AVAILABLE`, hold → `RELEASED`              | `bookedSeats -= released`   |
| Convert hold      | `booking` row, seats → `BOOKED`, hold → `CONVERTED` | unchanged (already counted) |
| Direct booking    | `booking` row, seats → `BOOKED`                     | `bookedSeats += allocated`  |
| Cancel / expire   | seats → `AVAILABLE`, `booking.status` updated       | `bookedSeats -= released`   |
| Hold expiry sweep | seats → `AVAILABLE`, hold → `EXPIRED`               | `bookedSeats -= released`   |

`schedule.bookedSeats` is a denormalised counter: incremented on hold/booking, decremented with
`GREATEST(bookedSeats - n, 0)` so a double-release can never produce a negative number. It powers the
cheap availability summary in journey search; the authoritative per-seat truth is `journey_seat`.

## 6. Expiry

- TTL comes from `SEAT_HOLD_TTL_SECONDS` (default 600 s, range 30 s – 24 h).
- Expiry is **lazy** (AMB-009). `expireExpiredHolds()` runs before availability reads, hold creation,
  and booking creation, selected with `FOR UPDATE SKIP LOCKED` and `LIMIT 500`.
- `expireHoldIfDue(holdId)` handles the single-hold path with a row lock so a conversion cannot race
  the release.
- `POST /api/v1/admin/bookings/expire-holds` exists for manual sweeps.

Consequence: a seat can stay `HELD` past its deadline until the next read on that schedule. Booking a
past-due hold is still rejected with `409 HOLD_EXPIRED`, because the check is on `expiresAt`, not on
the sweep having run.

## 7. Idempotency

- Unique `(passengerId, idempotencyKey)` on `seat_hold` and `booking`.
- On `P2002`, the service re-reads by key: an active hold or any booking is returned with `200`;
  otherwise `409 IDEMPOTENCY_CONFLICT`.
- The `Idempotency-Key` header and body field must agree when both are sent.
- A converted hold replayed through `POST /bookings` returns the existing booking, not a second one.

## 8. Failure modes and expected results

| Situation                                         | Result                                                |
| ------------------------------------------------- | ----------------------------------------------------- |
| Request more seats than remain                    | `409`, `details: { requestedSeats, allocatedSeats }`  |
| Many clients race for the last seat               | One `201`, the rest `409`                             |
| Hold expired, then used to book                   | `409 HOLD_EXPIRED`                                    |
| Hold already converted                            | `200` with the existing booking on replay, else `409` |
| Foreign hold id                                   | `404 NOT_FOUND`                                       |
| Schedule not `SCHEDULED`, or train/route inactive | `409 Schedule is not open for booking`                |
| Train has zero configured seats                   | `409 This train has no configured seats`              |
| Two sweeps run concurrently                       | `SKIP LOCKED` partitions them; no double decrement    |

## 9. Known drift risk (open)

`ensureSeatInventory` only **adds** seats. If an admin shrinks a coach or deletes one after seats were
materialised, old `journey_seat` rows remain and availability (which counts rows) can exceed the
advertised coach capacity. Mitigation today: configure coaches before publishing schedules. Proper fix
is tracked in `planning/TASK_BREAKDOWN.md` (inventory reconciliation on coach change).

## 10. Non-goals

- No waitlist: sold out means sold out.
- No seat preference or adjacency logic; allocation is lowest-number-first unless the client picks.
- No overbooking like airlines; inventory is exact.
