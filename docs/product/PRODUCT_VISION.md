# Product Vision

## 1. Problem

Booking a train ticket online should take less time than standing in a queue. Most regional railway
operators still force passengers through cluttered resellers, unclear seat availability, and checkout
flows that only work on desktop. The result is abandoned bookings, duplicate submissions, and support
calls about seats that were "available" seconds earlier.

## 2. Product statement

**Railway Ticket Express** is a focused booking platform: find a train on a given day, see honest
availability, reserve a seat for a few minutes while you pay, and get a confirmation you can trust.

It is built as a modular monolith so the booking rules live in one place and seat allocation stays
transactionally correct.

## 3. Who it serves

| User      | Job to be done                                            | Success looks like                                          |
| --------- | --------------------------------------------------------- | ----------------------------------------------------------- |
| Passenger | "Get me from A to B on this date without losing my seat." | Search → book in under 3 minutes, one confirmation          |
| Admin     | "Keep the catalog and schedules accurate."                | Publish a bookable schedule in minutes, with an audit trail |
| Staff     | "Answer a passenger's question about a booking."          | Find any booking by reference and read its state            |

## 4. Principles

1. **Honest availability.** If the API says a seat is available, it can be booked. No vanity counters.
2. **Never oversell.** Correctness beats throughput; a `409` is better than a double booking.
3. **Short, fair holds.** Seats are reserved for minutes, not hours, and released automatically.
4. **One source of truth.** The API owns data and rules; clients render, they do not decide.
5. **Boring infrastructure.** PostgreSQL, HTTP, cookies, hosted checkout. No exotic moving parts.
6. **Small surface, finished edges.** A narrow feature set that works end to end beats a broad one
   full of placeholders.

## 5. What "good" looks like at launch

| Signal                 | Target                                                         |
| ---------------------- | -------------------------------------------------------------- |
| Search → confirmation  | Under 3 minutes on a phone, no dead ends                       |
| Oversell incidents     | Zero, verified by a concurrency test and production monitoring |
| Duplicate bookings     | Zero from retries, thanks to idempotency keys                  |
| Admin catalog task     | Station → schedule published without touching the database     |
| Booking lookup         | Any booking found by reference in one screen                   |
| Availability freshness | Hold expiry visible within one page refresh                    |

## 6. Non-goals

- Becoming a travel marketplace or reseller platform.
- Rich seat maps, travel classes, or dynamic pricing at launch.
- Multi-leg itineraries, waitlists, or partial cancellations.
- Mobile-native apps; the web app is responsive first.
- Multi-language support at launch.

## 7. Positioning

| Alternative             | Weakness this product addresses                   |
| ----------------------- | ------------------------------------------------- |
| Legacy operator portals | Dense UI, unclear availability, frequent re-entry |
| Reseller aggregators    | Markups, redirects, inconsistent seat guarantees  |
| Manual counter booking  | Queue time, no online confirmation                |

## 8. Long-term direction (post-MVP)

In order of intended value: payments with refunds, notifications, multi-leg journeys, seat maps and
classes, operator analytics. Each item requires an explicit scope decision; none is implied by the
current architecture.

## 9. How success is measured

Instrumentation is **planned** (M6). Metrics to add:

- Search → results → seat selection → checkout funnel conversion.
- Hold creation to conversion rate, and hold expiry rate.
- Booking conflicts per 1 000 attempts (oversell pressure indicator).
- Time from schedule publication to first booking (catalog usefulness).
- Support contacts per 100 bookings (clarity indicator).

Until dashboards exist, these are reviewed from logs and the audit table.
