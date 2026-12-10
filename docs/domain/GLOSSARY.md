# Glossary

Terms as used in code, API payloads, and these documents. Where a term has a precise implementation,
the source file is named so it can be checked.

| Term                     | Meaning                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------- |
| **Availability**         | Count of seats that can still be sold on a schedule: `capacity − booked − held`.            |
| **Booking**              | A confirmed purchase of 1–100 seats on one schedule (`booking` table).                      |
| **Booking reference**    | Opaque public identifier, `RTE-` + 10 hex characters. Not parsed by clients (AMB-007).      |
| **Capacity**             | `Σ coach.seatCount` for the train of a schedule. Derived, never stored (AMB-002).           |
| **Coach**                | A carriage with a seat count and a position inside a train.                                 |
| **Contact**              | Passenger details snapshotted on a booking: `{ name, email, phone? }`.                      |
| **Direct booking**       | Booking created from `scheduleId` + seat selection without a visible hold.                  |
| **Fare**                 | Flat `seatCount × TICKET_FARE_MINOR` in `TICKET_CURRENCY`.                                  |
| **Hold (SeatHold)**      | Time-boxed reservation of seats on a schedule for one passenger.                            |
| **Hold TTL**             | `SEAT_HOLD_TTL_SECONDS`, default 600 s, range 30 s – 24 h.                                  |
| **Idempotency key**      | Client-supplied 1–128 char token, unique per passenger, making retries safe.                |
| **Inventory**            | The `journey_seat` rows for a schedule; materialised lazily from coach configuration.       |
| **Journey**              | A schedule's segment between a source stop and a later destination stop on the same route.  |
| **JourneySeat**          | One seat on one schedule, numbered 1…capacity in coach order.                               |
| **Materialisation**      | Creating `journey_seat` rows from coach configuration, idempotently, on first use.          |
| **Offset minutes**       | Minutes after the origin departure; how route stops store arrival/departure times.          |
| **Passenger**            | The authenticated user who owns holds and bookings (role `PASSENGER`).                      |
| **Rewrite / proxy**      | Next.js forwarding `/api/*` and `/health` to the API so everything stays same-origin.       |
| **Route**                | An ordered list of stops with relative timings.                                             |
| **Schedule**             | One train running one route, departing once; the unit that is searched and booked.          |
| **Seat hold conversion** | Turning an `ACTIVE` hold into a booking and its `HELD` seats into `BOOKED`.                 |
| **Service date**         | UTC calendar date derived from `departureAt`; the key for journey search.                   |
| **Snapshot contact**     | Contact fields stored on the booking rather than read from the user profile at render time. |
| **Sold out**             | `availableSeats = 0`; the API returns `status: "SOLD_OUT"` in availability summaries.       |
| **Staff**                | Read-only operational role: can view all bookings, cannot mutate them.                      |
| **Sweep (expiry)**       | Lazy release of holds whose `expiresAt` has passed, run before reads/writes.                |

## Status vocabularies

| Vocabulary       | Values                                         |
| ---------------- | ---------------------------------------------- |
| `ScheduleStatus` | `SCHEDULED`, `CANCELLED`, `COMPLETED`          |
| `SeatStatus`     | `AVAILABLE`, `HELD`, `BOOKED`                  |
| `HoldStatus`     | `ACTIVE`, `CONVERTED`, `EXPIRED`, `RELEASED`   |
| `BookingStatus`  | `PENDING`, `CONFIRMED`, `CANCELLED`, `EXPIRED` |
| `Role`           | `PASSENGER`, `STAFF`, `ADMIN`                  |

## Naming traps

- **`bookedSeats`** is a counter, not the number of `BOOKED` rows at every instant; it also includes
  held seats while a hold is active.
- **`seatCount`** on a hold/booking is a per-entity count; **`capacity`** is per-train configuration.
- **`serviceDate`** is a date, **`departureAt`** is an instant. Do not mix them in comparisons.
- **`reference`** is public; **`id`** is internal. Do not expose or accept `id` where a reference is
  the correct user-facing handle.
