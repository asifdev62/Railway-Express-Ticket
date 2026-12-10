# MVP Scope

The MVP is the smallest product that lets a passenger complete a booking end to end and lets an admin
keep the catalog correct — without overselling.

## 1. In scope

| #   | Capability                    | Detail                                                                 | Status                  |
| --- | ----------------------------- | ---------------------------------------------------------------------- | ----------------------- |
| S1  | Passenger accounts            | Email + password sign-up, sign-in, sign-out, session-aware pages       | Implemented             |
| S2  | Roles                         | Passenger, Staff (read-only ops), Admin (catalog + bookings)           | Implemented             |
| S3  | Station catalog               | Create/update/deactivate stations with IANA timezone                   | Implemented             |
| S4  | Train and coach configuration | Trains with ordered coaches and seat counts                            | Implemented             |
| S5  | Routes and stops              | Ordered stops with minute offsets; first stop at zero                  | Implemented             |
| S6  | Schedules                     | One train + one route + departure instant; unique per train/time       | Implemented             |
| S7  | Journey search                | Source, destination, date; duration and availability summary           | Implemented             |
| S8  | Seat availability             | Per-seat state and counts for a schedule                               | Implemented             |
| S9  | Seat holds                    | TTL reservation, optional explicit seat numbers, release               | Implemented             |
| S10 | Booking                       | Hold conversion or direct booking, flat fare, opaque reference         | Implemented             |
| S11 | Cancellation                  | Passenger cancels a confirmed booking; seats return to the pool        | Implemented (no refund) |
| S12 | Admin booking operations      | Search all bookings, change status, trigger hold sweep, audit trail    | Implemented             |
| S13 | Passenger web experience      | Search, results, seat selection, checkout, confirmation, my bookings   | Planned (M4.5)          |
| S14 | Admin/staff web experience    | Catalog management, booking lookup, staff read-only views              | Planned (M4.5)          |
| S15 | Payments                      | Stripe hosted checkout, verified webhook, confirmation email           | Planned (M5)            |
| S16 | Operations                    | Health checks, structured logs, env validation, audit log              | Implemented             |
| S17 | Hardening                     | Shared rate limits, E2E, alerting, retention, inventory reconciliation | Planned (M6)            |

## 2. Out of scope

| Excluded                          | Why                                                    | Revisit  |
| --------------------------------- | ------------------------------------------------------ | -------- |
| Refunds and cancellation fees     | Needs a policy and money movement; AMB-003             | Post-MVP |
| Waitlists / queueing              | Sold out means sold out; adds a second inventory model | Post-MVP |
| Seat maps (rows, aisles, windows) | Coach-level capacity is enough for MVP; AMB-002        | Post-MVP |
| Travel classes and tiered fares   | One flat fare per seat keeps pricing out of the MVP    | Post-MVP |
| Multi-leg / connecting journeys   | Leg pricing and inventory rules; AMB-001               | Post-MVP |
| Multiple travellers per booking   | One contact per booking                                | Post-MVP |
| Partial cancellation              | Requires per-seat lifecycle and refunds                | Post-MVP |
| Loyalty, coupons, referrals       | Not needed to prove the core journey                   | Post-MVP |
| Native mobile apps                | Responsive web first                                   | Post-MVP |
| Multi-language UI                 | English at launch                                      | Post-MVP |
| Operator self-service onboarding  | Single operator assumed; admins are internal           | Post-MVP |

## 3. MVP rules (fixed for this milestone)

1. **One class.** Every seat is the same product.
2. **One pool per journey.** Capacity is whatever the train's coaches define; 100 seats is the
   configuration target, not a hard-coded limit.
3. **Flat fare.** `seatCount × TICKET_FARE_MINOR`, one currency (`TICKET_CURRENCY`).
4. **Short holds.** Default 10 minutes, configurable between 30 seconds and 24 hours.
5. **No money movement without payment.** Until M5, a booking is confirmed without a charge; this is
   a staging behaviour, not a launch behaviour (AMB-004).
6. **Single segment.** A journey is source stop → later destination stop on one route.

## 4. Acceptance of "MVP complete"

The MVP is complete when all of these are true:

- [ ] A passenger can search, select seats, hold, and book in the browser (S13).
- [ ] A confirmation shows a reference that can be found by admin and staff (S12, S13).
- [ ] An admin can manage stations, trains, coaches, routes, and schedules without API calls (S14).
- [ ] Parallel attempts on the last seat produce exactly one booking (S9, S10).
- [ ] Hold expiry releases seats and the availability page reflects it (S9).
- [ ] Payment (test mode) confirms a booking through a verified webhook (S15).
- [ ] Rate limits are shared across instances and published (S17).
- [ ] E2E suite covers the passenger and admin journeys (S17).

## 5. Scope change process

1. Open a decision row in `architecture/UNRESOLVED_DECISIONS.md` with the ID `AMB-###`.
2. State the user problem, the smallest viable behaviour, and what it displaces from the current sprint.
3. Update `MVP_SCOPE.md`, `EPICS.md`, and `TASK_BREAKDOWN.md` together when approved.
4. Do not implement a scope change through a "small" pull request without the row.

## 6. Explicitly deferred decisions

| Decision                    | Row     | Blocks                                     |
| --------------------------- | ------- | ------------------------------------------ |
| Payment capture timing      | AMB-004 | Payment implementation, `PENDING` bookings |
| Refund policy               | AMB-003 | Any money-back flow                        |
| Seat map                    | AMB-002 | Visual seat selection                      |
| Shared rate limiting        | AMB-010 | Launch sign-off                            |
| Retention and audit APIs    | AMB-011 | Compliance review                          |
| Passenger booking UX detail | AMB-005 | Web implementation of S13                  |
