# Domain Model

Status: **Implemented** for accounts, catalog, and booking. Payments are **Planned**.

## 1. Bounded contexts

| Context    | Responsibility                                                 | Tables                                                         |
| ---------- | -------------------------------------------------------------- | -------------------------------------------------------------- |
| Accounts   | Identity, sessions, roles                                      | `user`, `session`, `account`, `verification`                   |
| Catalog    | What can be sold: stations, trains, coaches, routes, schedules | `station`, `train`, `coach`, `route`, `route_stop`, `schedule` |
| Booking    | Inventory, holds, bookings                                     | `journey_seat`, `seat_hold`, `booking`                         |
| Payments   | Money movement (planned)                                       | none yet                                                       |
| Operations | Audit trail and read-only staff views                          | `audit_log`                                                    |

Context boundaries are module boundaries in `api/src/modules` (transport and contracts) and
`api/src/application` (use cases). Catalog does not know about
bookings; booking consumes catalog through a service function.

## 2. Aggregates and invariants

### Station (entity)

- `code` is unique, 2–8 uppercase alphanumerics, immutable in practice (change = new station).
- `timezone` must be a valid IANA zone; it is presentation metadata only.
- Deactivation (`isActive = false`) hides it from public listing but keeps history.

### Train and Coach (aggregate: Train)

- `Train.code` is unique; `Coach.code` and `Coach.position` are unique **within** the train.
- Capacity is derived: `Σ coach.seatCount`. There is no stored capacity column.
- A train with no coaches can exist but cannot be booked.
- Changing coaches after seats are materialised is a known drift risk (see `SEAT_INVENTORY.md` §9).

### Route and RouteStop (aggregate: Route)

- Stops are ordered by `sequence` and timings are minute offsets from the origin departure.
- First stop offsets must be `0`/`0`; offsets are monotonic; a station appears at most once.
- Because offsets are relative, a route is timezone-independent; a schedule supplies the absolute
  departure.

### Schedule (aggregate root for a run)

- Identifies one train running one route on one service date.
- `(trainId, departureAt)` is unique — a train cannot depart twice at the same instant.
- Bookable only if `status = SCHEDULED` **and** train and route are active.
- `bookedSeats` is a derived counter, never the source of truth for a single seat.

### JourneySeat (entity inside Schedule)

- One physical seat on one schedule, numbered `1..capacity` in coach-position order.
- Exactly one of three states; `(scheduleId, seatNumber)` unique.
- Created lazily; never moved between schedules.

### SeatHold (aggregate root)

- Reserves 1–100 seats on one schedule for one passenger for a bounded TTL.
- Belongs to exactly one passenger; a hold cannot be shared or transferred.
- States: `ACTIVE → CONVERTED | EXPIRED | RELEASED`.
- A converted hold produces at most one booking (`booking.holdId` unique).

### Booking (aggregate root)

- A confirmed commercial commitment for 1–100 seats on one schedule.
- Immutable facts after creation: `reference`, `scheduleId`, `passengerId`, seat set, `totalAmount`,
  `currency`.
- Mutable: `status`, `confirmedAt`, `cancelledAt`.
- Contact details are snapshotted on the booking, not read live from `user`, so a profile change does
  not rewrite a ticket.

### AuditLog

- Append-only: `actorId`, `action`, `entityType`, `entityId`, `metadata`, `createdAt`.
- Written for every admin catalog mutation and admin booking status change.
- No update or delete path exists in code.

## 3. Domain rules (single source of truth)

| #   | Rule                                                                    | Enforced in                           |
| --- | ----------------------------------------------------------------------- | ------------------------------------- |
| R1  | A seat cannot be held or booked by two customers on one schedule        | `journey_seat` unique + row locks     |
| R2  | A hold expires after the TTL and its seats return to the pool           | `expiration.ts` + `expiresAt` checks  |
| R3  | A booking for a hold uses exactly the seats that hold reserved          | `convertHeldSeatsToBooking`           |
| R4  | Booking totals are `seatCount × TICKET_FARE_MINOR` in `TICKET_CURRENCY` | `fareFor()`                           |
| R5  | A passenger can only act on their own holds and bookings                | ownership checks + `404`              |
| R6  | Roles are assigned by the server, never by the client                   | Better Auth `input: false` + env      |
| R7  | Admin mutations are audited                                             | service `audit()` calls               |
| R8  | Cancelling a booking returns its seats to the pool                      | `releaseSeatsForBooking`              |
| R9  | Search only offers journeys where source precedes destination           | `buildJourneySearchItem`              |
| R10 | Money is never a float                                                  | `Int` columns + minor-unit arithmetic |

## 4. Services (domain logic that is not an entity)

| Service function                         | Rule it protects                                 |
| ---------------------------------------- | ------------------------------------------------ |
| `resolveSeatSelection`                   | Seat count bounds, uniqueness, `seatCount` match |
| `assertBookable`                         | Schedule/train/route eligibility                 |
| `ensureSeatInventory`                    | Lazy materialisation from coach configuration    |
| `expireExpiredHolds` / `expireHoldIfDue` | TTL enforcement and counter accuracy             |
| `canTransitionBookingStatus`             | Allowed status moves for passenger vs admin      |
| `buildJourneySearchItem`                 | Time/offset projection and availability summary  |
| `getScheduleForBooking`                  | The only catalog view booking may depend on      |

## 5. Domain events (Planned)

None are published today; state changes are synchronous. Candidate events for M5/M6:
`booking.confirmed`, `booking.cancelled`, `hold.expired`, `schedule.cancelled`. Until then, email
sending and payment reconciliation must not be assumed to be event-driven.

## 6. What this model deliberately ignores

- Multiple travellers per booking (contact is per booking).
- Seat preferences, classes, and pricing tiers.
- Waitlists and partial fulfilment.
- Multi-leg itineraries.
- Partial cancellation of a subset of seats.
