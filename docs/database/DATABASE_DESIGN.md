# Database Design

Status: **Implemented** in `packages/db/prisma/schema.prisma` (PostgreSQL 16+, Prisma 6).

## 1. Entity relationship diagram

```mermaid
erDiagram
  User ||--o{ Session : has
  User ||--o{ Account : has
  User ||--o{ Booking : places
  User ||--o{ SeatHold : creates

  Station ||--o{ RouteStop : "served at"
  Route ||--o{ RouteStop : contains
  Route ||--o{ Schedule : "runs as"
  Train ||--o{ Coach : has
  Train ||--o{ Schedule : "operates"

  Schedule ||--o{ JourneySeat : "inventory"
  Schedule ||--o{ SeatHold : "reserved on"
  Schedule ||--o{ Booking : "sold on"

  SeatHold ||--o{ JourneySeat : holds
  SeatHold ||--o| Booking : converts_to
  Booking ||--o{ JourneySeat : owns
  User ||--o{ AuditLog : acts_in
```

## 2. Tables

### Accounts (Better Auth owned)

| Table          | Key columns                                                                   | Notes                                            |
| -------------- | ----------------------------------------------------------------------------- | ------------------------------------------------ |
| `user`         | `id`, `name`, `email` (unique), `emailVerified`, `role` (default `PASSENGER`) | `role` is server-assigned; string + enum in code |
| `session`      | `id`, `token` (unique), `expiresAt`, `userId`, `ipAddress`, `userAgent`       | 7-day lifetime, cascade on user delete           |
| `account`      | `id`, `accountId`, `providerId`, `userId`, `password` (hash)                  | Better Auth credential provider                  |
| `verification` | `id`, `identifier`, `value`, `expiresAt`                                      | Reserved for email verification / reset          |

### Catalog

| Table        | Key columns                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `station`    | `id` cuid, `code` (unique, uppercase), `name`, `city`, `timezone` (IANA), `isActive`                                                                               |
| `train`      | `id` cuid, `code` (unique), `name`, `isActive`                                                                                                                     |
| `coach`      | `id`, `trainId`, `code`, `seatCount`, `position`, unique `(trainId, code)` and `(trainId, position)`                                                               |
| `route`      | `id` cuid, `code` (unique), `name`, `isActive`                                                                                                                     |
| `route_stop` | `id`, `routeId`, `stationId`, `sequence`, `arrivalOffsetMinutes`, `departureOffsetMinutes`, `distanceKm?`; unique `(routeId, sequence)` and `(routeId, stationId)` |
| `schedule`   | `id`, `trainId`, `routeId`, `serviceDate` (`date`), `departureAt` (timestamptz), `status`, `bookedSeats`; unique `(trainId, departureAt)`                          |

Stop offsets are minutes after the origin departure, so all route timings are timezone-independent.
`serviceDate` is derived from `departureAt` in UTC and is the search key.

### Inventory and sales

| Table          | Key columns                                                                                                                                                                                                                              |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `journey_seat` | `id`, `scheduleId`, `seatNumber`, `coachCode`, `seatInCoach`, `status` (`AVAILABLE`/`HELD`/`BOOKED`), `holdId?`, `bookingId?`, `heldUntil?`; unique `(scheduleId, seatNumber)`                                                           |
| `seat_hold`    | `id`, `scheduleId`, `passengerId`, `status` (`ACTIVE`/`CONVERTED`/`EXPIRED`/`RELEASED`), `seatCount`, `expiresAt`, `idempotencyKey?`, `convertedAt?`; unique `(passengerId, idempotencyKey)`                                             |
| `booking`      | `id`, `reference` (unique), `scheduleId`, `passengerId`, `holdId?` (unique), `status`, `seatCount`, `totalAmount`, `currency`, contact fields, `idempotencyKey?`, `confirmedAt?`, `cancelledAt?`; unique `(passengerId, idempotencyKey)` |
| `audit_log`    | `id`, `actorId`, `action`, `entityType`, `entityId`, `metadata` (JSON), `createdAt`                                                                                                                                                      |

## 3. Enumerations

| Enum             | Values                                         | Used by               |
| ---------------- | ---------------------------------------------- | --------------------- |
| `ScheduleStatus` | `SCHEDULED`, `CANCELLED`, `COMPLETED`          | `schedule.status`     |
| `SeatStatus`     | `AVAILABLE`, `HELD`, `BOOKED`                  | `journey_seat.status` |
| `HoldStatus`     | `ACTIVE`, `CONVERTED`, `EXPIRED`, `RELEASED`   | `seat_hold.status`    |
| `BookingStatus`  | `PENDING`, `CONFIRMED`, `CANCELLED`, `EXPIRED` | `booking.status`      |

`user.role` is a `String` column because Better Auth owns the model; validation happens through
`roleSchema` in `packages/shared`. Keep the two lists in sync by hand.

## 4. Indexes and why they exist

| Index                               | Serves                                         |
| ----------------------------------- | ---------------------------------------------- |
| `station.name`                      | admin search by name                           |
| `route_stop.stationId`              | journey search: routes touching a station      |
| `schedule (routeId, serviceDate)`   | journey search by route + date                 |
| `schedule.serviceDate`              | admin listing by date                          |
| `journey_seat (scheduleId, status)` | availability counts, allocation `WHERE status` |
| `journey_seat.holdId`, `bookingId`  | release/conversion updates                     |
| `seat_hold (scheduleId, status)`    | per-schedule hold listing                      |
| `seat_hold.expiresAt`               | expiry sweep ordering                          |
| `booking (passengerId, createdAt)`  | passenger booking history, newest first        |
| `booking (scheduleId, status)`      | admin filtering by schedule/status             |
| `audit_log (entityType, entityId)`  | entity history                                 |
| `audit_log.createdAt`               | recent activity                                |

## 5. Integrity rules (database-enforced)

1. `(scheduleId, seatNumber)` is unique — a seat cannot exist twice on a schedule.
2. `(passengerId, idempotencyKey)` is unique on both `seat_hold` and `booking` — replay safety.
3. `booking.holdId` is unique — one booking per hold.
4. Cascades: deleting a `user` removes sessions, accounts, holds, and bookings; deleting a `schedule`
   removes its seats; `route_stop.stationId` is `Restrict` so a used station cannot be deleted;
   `schedule.trainId`/`routeId` are `Restrict` so catalog rows in use cannot vanish.
5. Money and counters are integers; no floating point anywhere.

## 6. Rules enforced in code, not the schema

- Route stops must start at `0/0`, be strictly ordered, and cannot repeat a station.
- A schedule must reference an existing, active train and route to be bookable.
- A schedule is bookable only while `status = SCHEDULED` and its train and route are active.
- `schedule.bookedSeats` never exceeds coach capacity and never goes below zero (guarded decrement).
- `booking.seatCount` equals the number of seats converted from the hold.
- Status transitions follow `docs/domain/BOOKING_LIFECYCLE.md`.

## 7. Deliberate omissions

| Not modelled                     | Reason                                                      |
| -------------------------------- | ----------------------------------------------------------- |
| Fare table / pricing rules       | MVP uses one flat fare from env (`TICKET_FARE_MINOR`)       |
| Payment / refund tables          | M5; Stripe is the system of record for charges              |
| Seat layout (rows, aisles, type) | Coach-level capacity only (AMB-002)                         |
| Passenger manifests per seat     | One booking contact per booking, not per traveller          |
| Soft deletes                     | `isActive` flags on catalog entities; audit log for history |
| Multi-leg itinerary tables       | Out of scope (AMB-001)                                      |

## 8. Reading order for contributors

1. `DATABASE_DESIGN.md` (this file) — the shape.
2. `SEAT_INVENTORY.md` — the concurrency-critical part.
3. `MIGRATIONS_AND_CONVENTIONS.md` — how to change it safely.
