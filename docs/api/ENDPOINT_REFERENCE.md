# Endpoint Reference

Status: **Implemented** unless marked otherwise. All paths are relative to the API origin. Through
the web app the same paths are reachable because `/api/*` and `/health` are rewritten to the API.

Notation: `:param` is a path parameter, `?` marks an optional query field, and **Auth** shows the
minimum role (`—` = anonymous allowed).

## 1. System

| Method | Path      | Auth | Description                                | Success       |
| ------ | --------- | ---- | ------------------------------------------ | ------------- |
| `GET`  | `/health` | —    | Liveness + database probe, latency, uptime | `200` / `503` |

```json
{
  "status": "ok",
  "service": "railway-ticket-api",
  "timestamp": "2026-12-10T09:12:44.018Z",
  "uptimeSeconds": 8421,
  "checks": { "database": "up" },
  "latencyMs": 3
}
```

## 2. Authentication and accounts

Better Auth owns `/api/auth/*`. Relevant paths (they are library-defined, not custom handlers):

| Method | Path                      | Description                                     |
| ------ | ------------------------- | ----------------------------------------------- |
| `POST` | `/api/auth/sign-up/email` | Register; `role` is server-assigned             |
| `POST` | `/api/auth/sign-in/email` | Password sign-in, sets the session cookie       |
| `POST` | `/api/auth/sign-out`      | Clear the session                               |
| `GET`  | `/api/auth/get-session`   | Current session or `null` (used by Next server) |

Application-level account routes:

| Method  | Path                           | Auth  | Description                                    | Success |
| ------- | ------------------------------ | ----- | ---------------------------------------------- | ------- |
| `GET`   | `/api/v1/me`                   | User  | Echo of `{ user, session }`                    | `200`   |
| `GET`   | `/api/v1/staff/overview`       | Staff | Access probe for the staff area                | `200`   |
| `GET`   | `/api/v1/admin/users`          | Admin | List users for role administration             | `200`   |
| `PATCH` | `/api/v1/admin/users/:id/role` | Admin | Set `role` to `PASSENGER`, `STAFF`, or `ADMIN` | `200`   |

## 3. Public catalog

| Method | Path                              | Query                                                                | Success |
| ------ | --------------------------------- | -------------------------------------------------------------------- | ------- |
| `GET`  | `/api/v1/catalog/stations`        | `page?`, `limit?`, `query?`, `isActive?`                             | `200`   |
| `GET`  | `/api/v1/catalog/stations/:id`    | —                                                                    | `200`   |
| `GET`  | `/api/v1/catalog/journeys/search` | `sourceStationId`, `destinationStationId`, `date`, `page?`, `limit?` | `200`   |

Notes:

- The public station list is forced to active stations even if `isActive=false` is requested.
- Journey search returns an empty page when no active route visits the source before the destination.
- Search requires different source and destination stations.

Journey search item (abridged):

```json
{
  "scheduleId": "clx0sched001",
  "train": { "id": "clx0train1", "code": "RTE-101", "name": "Deccan Express" },
  "route": { "id": "clx0route1", "code": "R1", "name": "Mumbai → Pune" },
  "serviceDate": "2026-12-20",
  "source": {
    "station": {
      "id": "clx0st1",
      "code": "CSMT",
      "name": "Mumbai CSMT",
      "city": "Mumbai",
      "timezone": "Asia/Kolkata"
    },
    "departureAt": "2026-12-20T04:30:00.000Z"
  },
  "destination": {
    "station": {
      "id": "clx0st2",
      "code": "PUNE",
      "name": "Pune Junction",
      "city": "Pune",
      "timezone": "Asia/Kolkata"
    },
    "arrivalAt": "2026-12-20T07:45:00.000Z"
  },
  "durationMinutes": 195,
  "availability": {
    "capacity": 100,
    "bookedSeats": 42,
    "availableSeats": 58,
    "status": "AVAILABLE"
  }
}
```

## 4. Admin catalog

All routes require `ADMIN` and write an `audit_log` row per mutation.

### Stations

| Method   | Path                                 | Body / Query                                     | Success |
| -------- | ------------------------------------ | ------------------------------------------------ | ------- |
| `GET`    | `/api/v1/admin/catalog/stations`     | `page?`, `limit?`, `query?`, `isActive?`         | `200`   |
| `POST`   | `/api/v1/admin/catalog/stations`     | `code`, `name`, `city`, `timezone?`, `isActive?` | `201`   |
| `GET`    | `/api/v1/admin/catalog/stations/:id` | —                                                | `200`   |
| `PATCH`  | `/api/v1/admin/catalog/stations/:id` | Any subset of create fields                      | `200`   |
| `DELETE` | `/api/v1/admin/catalog/stations/:id` | —                                                | `204`   |

### Trains and coaches

| Method   | Path                                                     | Body / Query                                    | Success |
| -------- | -------------------------------------------------------- | ----------------------------------------------- | ------- |
| `GET`    | `/api/v1/admin/catalog/trains`                           | `page?`, `limit?`, `query?`, `isActive?`        | `200`   |
| `POST`   | `/api/v1/admin/catalog/trains`                           | `code`, `name`, `isActive?`                     | `201`   |
| `GET`    | `/api/v1/admin/catalog/trains/:id`                       | —                                               | `200`   |
| `PATCH`  | `/api/v1/admin/catalog/trains/:id`                       | `code?`, `name?`, `isActive?`                   | `200`   |
| `DELETE` | `/api/v1/admin/catalog/trains/:id`                       | —                                               | `204`   |
| `PUT`    | `/api/v1/admin/catalog/trains/:trainId/coaches`          | `{ coaches: [{ code, seatCount, position? }] }` | `200`   |
| `POST`   | `/api/v1/admin/catalog/trains/:trainId/coaches`          | `code`, `seatCount`, `position?`                | `201`   |
| `PATCH`  | `/api/v1/admin/catalog/trains/:trainId/coaches/:coachId` | Any subset of coach fields                      | `200`   |
| `DELETE` | `/api/v1/admin/catalog/trains/:trainId/coaches/:coachId` | —                                               | `204`   |

`PUT .../coaches` replaces the whole configuration. Positions not supplied are assigned from the
lowest free index; codes and positions must be unique per train.

### Routes

| Method   | Path                               | Body / Query                                                 | Success |
| -------- | ---------------------------------- | ------------------------------------------------------------ | ------- |
| `GET`    | `/api/v1/admin/catalog/routes`     | `page?`, `limit?`, `query?`, `isActive?`                     | `200`   |
| `POST`   | `/api/v1/admin/catalog/routes`     | `code`, `name`, `stops[]`, `isActive?`                       | `201`   |
| `GET`    | `/api/v1/admin/catalog/routes/:id` | —                                                            | `200`   |
| `PATCH`  | `/api/v1/admin/catalog/routes/:id` | `code?`, `name?`, `isActive?`, `stops[]?` (full replacement) | `200`   |
| `DELETE` | `/api/v1/admin/catalog/routes/:id` | —                                                            | `204`   |

`stops[]` items: `stationId`, `arrivalOffsetMinutes`, `departureOffsetMinutes`, `distanceKm?`.
Offsets are minutes after the origin departure, must be monotonic, and the first stop must be `0/0`.

### Schedules

| Method   | Path                                  | Body / Query                                                  | Success |
| -------- | ------------------------------------- | ------------------------------------------------------------- | ------- |
| `GET`    | `/api/v1/admin/catalog/schedules`     | `page?`, `limit?`, `trainId?`, `routeId?`, `date?`, `status?` | `200`   |
| `POST`   | `/api/v1/admin/catalog/schedules`     | `trainId`, `routeId`, `departureAt`, `status?`                | `201`   |
| `GET`    | `/api/v1/admin/catalog/schedules/:id` | —                                                             | `200`   |
| `PATCH`  | `/api/v1/admin/catalog/schedules/:id` | `trainId?`, `routeId?`, `departureAt?`, `status?`             | `200`   |
| `DELETE` | `/api/v1/admin/catalog/schedules/:id` | —                                                             | `204`   |

`departureAt` must be ISO 8601 with an offset. `serviceDate` is derived from it server-side.
A train cannot have two schedules with the same `departureAt`.

## 5. Seat availability and holds

| Method   | Path                                        | Auth      | Body / Query                                                    | Success       |
| -------- | ------------------------------------------- | --------- | --------------------------------------------------------------- | ------------- |
| `GET`    | `/api/v1/bookings/availability/:scheduleId` | —         | —                                                               | `200`         |
| `POST`   | `/api/v1/bookings/holds`                    | Passenger | `scheduleId`, `seatCount?`, `seatNumbers[]?`, `idempotencyKey?` | `201` / `200` |
| `GET`    | `/api/v1/bookings/holds`                    | Passenger | `page?`, `limit?`, `status?`, `scheduleId?`                     | `200`         |
| `GET`    | `/api/v1/bookings/holds/:id`                | Passenger | —                                                               | `200`         |
| `DELETE` | `/api/v1/bookings/holds/:id`                | Passenger | —                                                               | `204`         |

Availability is public so the UI can show seat counts before sign-in. It lazily materialises
`journey_seat` rows from the train’s coach configuration and expires stale holds first.

```json
{
  "data": {
    "scheduleId": "clx0sched001",
    "capacity": 100,
    "bookedSeats": 12,
    "heldSeats": 4,
    "availableSeats": 84,
    "status": "AVAILABLE",
    "updatedAt": "2026-12-10T09:20:00.000Z",
    "seats": [
      {
        "id": "clx0seat1",
        "seatNumber": 1,
        "coachCode": "C1",
        "seatInCoach": 1,
        "status": "BOOKED",
        "heldUntil": null
      }
    ]
  }
}
```

## 6. Bookings

| Method  | Path                          | Auth      | Body / Query                                                                                            | Success       |
| ------- | ----------------------------- | --------- | ------------------------------------------------------------------------------------------------------- | ------------- |
| `POST`  | `/api/v1/bookings`            | Passenger | `holdId?` or `scheduleId?`, `seatCount?`, `seatNumbers[]?`, `contact` (**required**), `idempotencyKey?` | `201` / `200` |
| `GET`   | `/api/v1/bookings`            | Passenger | `page?`, `limit?`, `status?`, `scheduleId?`, `reference?`                                               | `200`         |
| `GET`   | `/api/v1/bookings/:id`        | Passenger | —                                                                                                       | `200`         |
| `PATCH` | `/api/v1/bookings/:id/status` | Passenger | `{ "status": "CANCELLED" }`                                                                             | `200`         |

`contact` is `{ name, email, phone? }`. The legacy flat fields `passengerName`, `passengerEmail`,
`passengerPhone` are still accepted, but new clients should use `contact`.

Passenger status changes are limited to `CONFIRMED → CANCELLED`. Cancellation releases the seats and
decrements `schedule.bookedSeats`. Refund handling is **out of scope** for this milestone.

## 7. Admin and staff bookings

| Method  | Path                                  | Auth        | Body / Query                                                              | Success |
| ------- | ------------------------------------- | ----------- | ------------------------------------------------------------------------- | ------- |
| `GET`   | `/api/v1/admin/bookings`              | Staff/Admin | `page?`, `limit?`, `status?`, `scheduleId?`, `passengerId?`, `reference?` | `200`   |
| `GET`   | `/api/v1/admin/bookings/:id`          | Staff/Admin | —                                                                         | `200`   |
| `PATCH` | `/api/v1/admin/bookings/:id/status`   | Admin       | `{ "status": "CONFIRMED" \| "CANCELLED" \| "EXPIRED" \| "PENDING" }`      | `200`   |
| `POST`  | `/api/v1/admin/bookings/expire-holds` | Admin       | —                                                                         | `200`   |

Admin status changes write an audit record (`booking.status.update`) with the previous and new
status, and release seats when moving to `CANCELLED` or `EXPIRED`.

## 8. Planned (not implemented)

| Method | Path                                 | Milestone | Notes                                          |
| ------ | ------------------------------------ | --------- | ---------------------------------------------- |
| `POST` | `/api/v1/payments/checkout-sessions` | M5        | Stripe hosted checkout for an existing booking |
| `POST` | `/api/v1/payments/webhooks/stripe`   | M5        | Raw-body signature verification, idempotent    |
| `GET`  | `/api/v1/admin/audit-logs`           | M6        | Audit read API (AMB-011)                       |
| `GET`  | `/api/v1/admin/stats`                | M6        | Operational counters for the staff area        |

## 9. Contract sources

| Contract        | File                                                   |
| --------------- | ------------------------------------------------------ |
| Catalog schemas | `packages/shared/src/catalog.ts`                       |
| Booking schemas | `packages/shared/src/booking.ts`                       |
| Auth schemas    | `packages/shared/src/auth.ts`                          |
| Health schema   | `packages/shared/src/index.ts`                         |
| Route wiring    | `api/src/api/app.ts` and `api/src/modules/*/routes.ts` |
