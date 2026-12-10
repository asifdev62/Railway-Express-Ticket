# Acceptance Criteria

Each criterion maps to a functional requirement and is written so it can become a Vitest or Playwright
test without reinterpretation. Format: **Given** a state, **When** an action, **Then** an observable
result.

## A. Accounts (`AC-AUTH`)

**AC-AUTH-01 — Register** (FR-AUTH-01)
Given a visitor with a unique email, when they submit a valid name, email, and 8+ character password,
then a user is created with role `PASSENGER` and a session is established.

**AC-AUTH-02 — Reject short password** (FR-AUTH-01)
Given a visitor, when they submit a 7-character password, then the API returns `400 VALIDATION_ERROR`
with an issue on `password` and no user is created.

**AC-AUTH-03 — Cannot self-assign role** (FR-AUTH-05)
Given a visitor whose email is in `ADMIN_EMAILS`, when they register and also send `role: "ADMIN"`, then
the extra field is ignored/rejected by the schema and the resulting role is `ADMIN` **only** because of
the env allow-list, not the payload.

**AC-AUTH-04 — Guarded route** (FR-AUTH-08/09)
Given no session, when `GET /api/v1/bookings` is called, then `401 UNAUTHENTICATED`.
Given a `PASSENGER` session, when `GET /api/v1/admin/catalog/stations` is called, then `403 FORBIDDEN`.
Given a `STAFF` session, when `POST /api/v1/admin/catalog/stations` is called, then `403 FORBIDDEN`.

**AC-AUTH-05 — Role change** (FR-AUTH-07)
Given an admin and a passenger, when the admin `PATCH /api/v1/admin/users/:id/role` with
`{ role: "STAFF" }`, then the response contains the updated user and the passenger's next request is
authorized as Staff.

## B. Catalog (`AC-CAT`)

**AC-CAT-01 — Unique station code** (FR-CAT-02)
Given an existing station `CSMT`, when an admin creates another station with code `CSMT`, then the API
returns `409 CONFLICT` and no second row exists.

**AC-CAT-02 — Invalid timezone** (FR-CAT-02)
Given an admin creating a station with `timezone: "Mars/Base"`, then `400 VALIDATION_ERROR` names
`timezone`.

**AC-CAT-03 — Stop ordering** (FR-CAT-07)
Given stops `[0/0, 30/35, 20/25]`, when a route is created, then a `400` is returned with an issue on
the third stop's `arrivalOffsetMinutes` and no route is stored.

**AC-CAT-04 — First stop at zero** (FR-CAT-07)
Given a route whose first stop has `arrivalOffsetMinutes: 10`, then creation fails with an issue on
index `0`.

**AC-CAT-05 — Coach configuration replacement** (FR-CAT-05)
Given a train with coaches `C1(60)` and `C2(40)`, when the admin replaces them with `A(50), B(50)`, then
the train response lists exactly the new coaches with `totalSeats = 100`.

**AC-CAT-06 — Referenced entity deletion** (FR-CAT-12)
Given a station used by a route, when an admin deletes it, then `409 CONFLICT` explains the reference
and the station still exists.

**AC-CAT-07 — Audit trail** (FR-CAT-11)
Given an admin creates a station, then exactly one `audit_log` row exists with
`action = "station.create"`, the actor id, and the station id.

**AC-CAT-08 — Schedule uniqueness** (FR-CAT-09)
Given a schedule for train T at instant D, when another schedule for T at D is created, then
`409 CONFLICT`.

## C. Search (`AC-SRCH`)

**AC-SRCH-01 — Valid journey** (FR-SRCH-01/03)
Given an active route `CSMT → PUNE` with a schedule on 2026-12-20, when searching that date and pair,
then one item is returned with `durationMinutes = destination.arrivalOffset − source.departureOffset`,
a departure after the schedule departure, and availability reflecting current counts.

**AC-SRCH-02 — Reversed direction** (FR-SRCH-02)
Given the same route, when searching `PUNE → CSMT` on a schedule that visits CSMT first, then the result
is an empty page (`total = 0`), not an error.

**AC-SRCH-03 — Same station** (FR-SRCH-05)
Given `sourceStationId === destinationStationId`, when searching, then `400 VALIDATION_ERROR`.

**AC-SRCH-04 — Unknown station** (FR-SRCH-05)
Given a non-existent destination id, then `404 NOT_FOUND`.

**AC-SRCH-05 — Pagination** (FR-SRCH-04)
Given 45 matching schedules, when searching with `limit=20&page=3`, then `data.length = 5`,
`total = 45`, `totalPages = 3`.

## D. Seats and holds (`AC-SEAT`)

**AC-SEAT-01 — Availability shape** (FR-SEAT-01/02)
Given a schedule with 100 configured seats and 3 booked, when availability is requested, then
`capacity = 100`, `bookedSeats = 3`, `heldSeats = 0`, `availableSeats = 97`, `status = "AVAILABLE"`, and
100 seat entries with contiguous `seatNumber` values.

**AC-SEAT-02 — Sold out** (FR-SEAT-01)
Given all seats held or booked, then `availableSeats = 0` and `status = "SOLD_OUT"`.

**AC-SEAT-03 — Hold allocation** (FR-SEAT-04/05)
Given 100 available seats, when a passenger holds 3 seats without specifying numbers, then the hold has
3 seats numbered `1,2,3`, all `HELD`, `expiresAt ≈ now + TTL`, and `schedule.bookedSeats` increased by 3.

**AC-SEAT-04 — Explicit seat conflict** (FR-SEAT-08)
Given seats `1,2` already held, when another passenger requests `[2,3]`, then `409` with
`requestedSeats: 2`, `allocatedSeats: 1`, and the transaction leaves no partial hold.

**AC-SEAT-05 — Release** (FR-SEAT-06)
Given an active hold of 2 seats, when the owner deletes it, then the response is `204`, both seats are
`AVAILABLE`, and `schedule.bookedSeats` decreased by 2.

**AC-SEAT-06 — Expiry** (FR-SEAT-07)
Given a hold whose `expiresAt` is in the past, when availability is requested, then the hold is
`EXPIRED` and its seats are `AVAILABLE`; booking with that hold returns `409 { reason: "HOLD_EXPIRED" }`.

**AC-SEAT-07 — Hold limit** (FR-SEAT-04)
Given a request for 101 seats, then `400 VALIDATION_ERROR` and no hold is created.

**AC-SEAT-08 — Public availability** (FR-SEAT-09)
Given no session, when availability is requested, then `200` with the documented shape.

## E. Booking (`AC-BOOK`)

**AC-BOOK-01 — Convert hold** (FR-BOOK-01/03/04/05)
Given an active hold of 2 seats and contact `{ name, email }`, when the passenger books with `holdId`,
then the booking is `CONFIRMED`, has 2 `BOOKED` seats, `totalAmount = 2 × TICKET_FARE_MINOR`,
`currency = TICKET_CURRENCY`, a unique `reference` matching `^RTE-[0-9A-F]{10}$`, and contact copied
from the request; the hold is `CONVERTED`.

**AC-BOOK-02 — Missing contact** (FR-BOOK-03)
Given an active hold and no contact details, then `400 VALIDATION_ERROR` on `contact`.

**AC-BOOK-03 — Direct booking** (FR-BOOK-02)
Given a schedule with availability and a seat selection, when booking with `scheduleId` and `contact`,
then a `CONFIRMED` booking is returned and the selected seats are `BOOKED`.

**AC-BOOK-04 — Idempotent replay** (FR-BOOK-06)
Given a successful booking with key `K`, when the same request with key `K` is retried, then the
response is `200` with the same booking id and exactly one booking row exists.

**AC-BOOK-05 — Key reuse conflict** (FR-BOOK-06)
Given a booking created with key `K`, when a different schedule is requested with key `K`, then `409`
with `reason: "IDEMPOTENCY_CONFLICT"` and no second booking exists.

**AC-BOOK-06 — Foreign resource** (FR-BOOK-07)
Given passenger A's booking id, when passenger B requests it by id, then `404 NOT_FOUND`.

**AC-BOOK-07 — Passenger cancel** (FR-BOOK-08/09)
Given a `CONFIRMED` booking, when the owner sends `status: "CANCELLED"`, then `200`, `cancelledAt` is set,
seats are `AVAILABLE`, and `schedule.bookedSeats` decreased.

**AC-BOOK-08 — Invalid transition** (FR-BOOK-09)
Given a `CANCELLED` booking, when the owner sends `status: "CONFIRMED"`, then `409 CONFLICT` and the
booking remains `CANCELLED`.

**AC-BOOK-09 — Closed schedule** (FR-BOOK-11)
Given a `CANCELLED` schedule (or inactive train), when a passenger attempts a hold or direct booking,
then `409` with `Schedule is not open for booking`.

**AC-BOOK-10 — Zero capacity** (FR-BOOK-11)
Given a train with no coaches, when a booking is attempted, then `409 This train has no configured seats`.

**AC-BOOK-11 — Last-seat race** (FR-SEAT-08, NFR-INT-01)
Given exactly one available seat, when 10 passengers book in parallel, then exactly one `201`, nine
`409`, one `BOOKED` seat, and `schedule.bookedSeats` is unchanged in total (1).

## F. Admin operations (`AC-ADM`)

**AC-ADM-01 — Search all bookings** (FR-BOOK-10)
Given bookings across passengers, when Staff lists `/admin/bookings?status=CONFIRMED`, then all confirmed
bookings are returned with pagination and no mutation is permitted from the same role.

**AC-ADM-02 — Admin status change is audited** (FR-BOOK-10, FR-CAT-11)
Given a `PENDING` booking, when an Admin sets `CONFIRMED`, then an `audit_log` row
`booking.status.update` with `{ from: "PENDING", to: "CONFIRMED" }` is written in the same transaction.

**AC-ADM-03 — Manual sweep** (FR-SEAT-10)
Given an expired active hold, when an Admin posts `/admin/bookings/expire-holds`, then the response
reports `expired: 1` and the hold is `EXPIRED`.

## G. Payments (Planned, `AC-PAY`)

**AC-PAY-01 — Webhook forgery** (FR-PAY-03)
Given an unsigned payload, when posted to the webhook endpoint, then `400` and no booking changes.

**AC-PAY-02 — Webhook replay** (FR-PAY-04)
Given a verified event already processed, when the same event id is delivered again, then `200` and no
state change (one audit entry, one status transition).

## H. Platform (`AC-OPS`)

**AC-OPS-01 — Health degradation** (FR-OPS-01)
Given the database is unreachable, when `GET /health` is called, then `503` with
`checks.database = "down"` within 2 seconds.

**AC-OPS-02 — Invalid environment** (FR-OPS-02)
Given a missing `BETTER_AUTH_SECRET` or a 20-character one, when the API boots, then it exits with an
error naming the variable instead of starting.

**AC-OPS-03 — Rate limit** (FR-OPS-05)
Given 60 booking writes in one minute by one user, when the 61st arrives, then `429 RATE_LIMITED` with a
`Retry-After` header.

**AC-OPS-04 — Error envelope** (all modules)
Given any failing request, then the body matches `{ error: { code, message, details? } }` and contains
no stack trace or internal identifier.
