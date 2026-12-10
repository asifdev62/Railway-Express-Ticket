# Functional Requirements

Status: `Implemented` / `Planned` / `Out of scope`. Priority: M = must for MVP, S = should.
Every requirement is testable; acceptance scenarios live in `ACCEPTANCE_CRITERIA.md`.

## A. Accounts and access (`FR-AUTH`)

| ID         | Pri | Requirement                                                                 | Status      |
| ---------- | --- | --------------------------------------------------------------------------- | ----------- |
| FR-AUTH-01 | M   | A visitor can register with name, email, and password (8–128 chars).        | Implemented |
| FR-AUTH-02 | M   | Duplicate email registration is rejected without revealing account details. | Implemented |
| FR-AUTH-03 | M   | A registered passenger can sign in and receive a session cookie.            | Implemented |
| FR-AUTH-04 | M   | A signed-in user can sign out; the session is revoked.                      | Implemented |
| FR-AUTH-05 | M   | New users are `PASSENGER`; clients cannot choose a role.                    | Implemented |
| FR-AUTH-06 | M   | Emails in `ADMIN_EMAILS` / `STAFF_EMAILS` are promoted at sign-up.          | Implemented |
| FR-AUTH-07 | M   | An admin can change another user's role.                                    | Implemented |
| FR-AUTH-08 | M   | Unauthenticated access to protected routes returns `401`.                   | Implemented |
| FR-AUTH-09 | M   | Insufficient role returns `403`; foreign resources return `404`.            | Implemented |
| FR-AUTH-10 | S   | Email verification and password reset.                                      | Planned     |

## B. Catalog (`FR-CAT`)

| ID        | Pri | Requirement                                                                          | Status      |
| --------- | --- | ------------------------------------------------------------------------------------ | ----------- |
| FR-CAT-01 | M   | An admin can create, read, update, and deactivate stations.                          | Implemented |
| FR-CAT-02 | M   | Station codes are unique, 2–8 uppercase alphanumerics; timezone must be valid IANA.  | Implemented |
| FR-CAT-03 | M   | An admin can manage trains with unique codes.                                        | Implemented |
| FR-CAT-04 | M   | An admin can configure coaches with unique code and position per train, 1–500 seats. | Implemented |
| FR-CAT-05 | M   | An admin can replace a train's entire coach configuration in one request.            | Implemented |
| FR-CAT-06 | M   | An admin can create routes with 2–100 ordered stops.                                 | Implemented |
| FR-CAT-07 | M   | Route stops must start at offset 0/0, be monotonic, and not repeat a station.        | Implemented |
| FR-CAT-08 | M   | An admin can create, update, list, and delete schedules.                             | Implemented |
| FR-CAT-09 | M   | A train cannot have two schedules with the same departure instant.                   | Implemented |
| FR-CAT-10 | M   | `serviceDate` is derived server-side from `departureAt` (UTC).                       | Implemented |
| FR-CAT-11 | M   | Every admin catalog mutation writes an audit record.                                 | Implemented |
| FR-CAT-12 | M   | Referenced catalog rows cannot be deleted (route stops, schedules).                  | Implemented |
| FR-CAT-13 | S   | An admin can deactivate without deleting to preserve history.                        | Implemented |
| FR-CAT-14 | S   | Coach changes reconcile existing seat inventory.                                     | Planned     |

## C. Search (`FR-SRCH`)

| ID         | Pri | Requirement                                                                     | Status      |
| ---------- | --- | ------------------------------------------------------------------------------- | ----------- |
| FR-SRCH-01 | M   | Anyone can search by source station, destination station, and date.             | Implemented |
| FR-SRCH-02 | M   | Only journeys where the source stop precedes the destination stop are returned. | Implemented |
| FR-SRCH-03 | M   | Results include train, route, departure, arrival, duration, and availability.   | Implemented |
| FR-SRCH-04 | M   | Results are paginated (default 20, max 100) and deterministically ordered.      | Implemented |
| FR-SRCH-05 | M   | Source and destination must differ; unknown stations return `404`.              | Implemented |
| FR-SRCH-06 | M   | An empty result is a valid `200` with zero total.                               | Implemented |
| FR-SRCH-07 | S   | Past service dates are excluded from search.                                    | Planned     |

## D. Seats and holds (`FR-SEAT`)

| ID         | Pri | Requirement                                                                   | Status      |
| ---------- | --- | ----------------------------------------------------------------------------- | ----------- |
| FR-SEAT-01 | M   | Availability for a schedule returns capacity, booked, held, available, state. | Implemented |
| FR-SEAT-02 | M   | Per-seat status is exposed with coach and seat-in-coach numbering.            | Implemented |
| FR-SEAT-03 | M   | Inventory is materialised from coaches, idempotently, on first use.           | Implemented |
| FR-SEAT-04 | M   | A passenger can hold 1–100 seats on a schedule for the configured TTL.        | Implemented |
| FR-SEAT-05 | M   | A hold reserves specific seats, chosen or lowest-numbered first.              | Implemented |
| FR-SEAT-06 | M   | A passenger can release their hold; seats return immediately.                 | Implemented |
| FR-SEAT-07 | M   | Expired holds release their seats; booking with one returns `409`.            | Implemented |
| FR-SEAT-08 | M   | Concurrent requests never allocate the same seat.                             | Implemented |
| FR-SEAT-09 | M   | Availability is readable without signing in.                                  | Implemented |
| FR-SEAT-10 | S   | An admin can trigger an expiry sweep on demand.                               | Implemented |

## E. Booking (`FR-BOOK`)

| ID         | Pri | Requirement                                                                    | Status       |
| ---------- | --- | ------------------------------------------------------------------------------ | ------------ |
| FR-BOOK-01 | M   | A passenger can book by converting their active hold.                          | Implemented  |
| FR-BOOK-02 | M   | A passenger can book directly with a schedule and seat selection.              | Implemented  |
| FR-BOOK-03 | M   | Contact details (`name`, `email`, `phone?`) are required and snapshotted.      | Implemented  |
| FR-BOOK-04 | M   | Booking total is `seatCount × TICKET_FARE_MINOR` in `TICKET_CURRENCY`.         | Implemented  |
| FR-BOOK-05 | M   | Each booking has a unique, opaque reference.                                   | Implemented  |
| FR-BOOK-06 | M   | Replaying a request with the same idempotency key never duplicates a resource. | Implemented  |
| FR-BOOK-07 | M   | A passenger can list and read only their own bookings.                         | Implemented  |
| FR-BOOK-08 | M   | A passenger can cancel a `CONFIRMED` booking; seats are released.              | Implemented  |
| FR-BOOK-09 | M   | Only `CONFIRMED → CANCELLED` is allowed for passengers.                        | Implemented  |
| FR-BOOK-10 | M   | An admin can view any booking and change status with an audit record.          | Implemented  |
| FR-BOOK-11 | M   | Booking a non-`SCHEDULED` schedule or inactive train/route is rejected.        | Implemented  |
| FR-BOOK-12 | S   | Refunds are calculated and recorded on cancellation.                           | Out of scope |
| FR-BOOK-13 | S   | Cancellation is blocked after a configurable cut-off before departure.         | Out of scope |

## F. Payments and notifications (`FR-PAY`)

| ID        | Pri | Requirement                                                       | Status  |
| --------- | --- | ----------------------------------------------------------------- | ------- |
| FR-PAY-01 | M   | A checkout session is created server-side from a booking.         | Planned |
| FR-PAY-02 | M   | Card data is never stored or transmitted through our servers.     | Planned |
| FR-PAY-03 | M   | Webhook signatures are verified against the raw body.             | Planned |
| FR-PAY-04 | M   | Webhook events are idempotent; replays do not change state twice. | Planned |
| FR-PAY-05 | M   | Booking confirmation is driven by the verified payment event.     | Planned |
| FR-PAY-06 | S   | A confirmation email is sent once per confirmed booking.          | Planned |

## G. Web experience (`FR-WEB`)

| ID        | Pri | Requirement                                                             | Status  |
| --------- | --- | ----------------------------------------------------------------------- | ------- |
| FR-WEB-01 | M   | A visitor can search from the home page and see results.                | Planned |
| FR-WEB-02 | M   | A passenger can pick seats and see a live hold countdown.               | Planned |
| FR-WEB-03 | M   | Checkout collects contact details and shows the confirmation reference. | Planned |
| FR-WEB-04 | M   | A passenger can view and cancel their bookings.                         | Planned |
| FR-WEB-05 | M   | An admin can manage catalog entities from the browser.                  | Planned |
| FR-WEB-06 | M   | Staff can look up bookings without any mutation controls.               | Planned |
| FR-WEB-07 | M   | Seat conflicts and expired holds produce actionable recovery UI.        | Planned |
| FR-WEB-08 | S   | All screens are usable at 360 px width and keyboard-only.               | Planned |

## H. Operations (`FR-OPS`)

| ID        | Pri | Requirement                                                             | Status      |
| --------- | --- | ----------------------------------------------------------------------- | ----------- |
| FR-OPS-01 | M   | `/health` reports database reachability with `200`/`503`.               | Implemented |
| FR-OPS-02 | M   | The API validates its environment at boot and refuses to start invalid. | Implemented |
| FR-OPS-03 | M   | Errors are logged with the shared logger, without secrets.              | Implemented |
| FR-OPS-04 | M   | Admin actions are auditable after the fact.                             | Implemented |
| FR-OPS-05 | M   | Booking writes are rate limited per user/IP.                            | Implemented |
| FR-OPS-06 | S   | An admin can read the audit log through the API.                        | Planned     |
| FR-OPS-07 | S   | Rate limits are shared across instances and published.                  | Planned     |
