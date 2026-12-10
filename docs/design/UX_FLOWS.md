# UX Flows

Status: flows for the passenger journey are **Planned** (M4.5); admin flows are **Partial** (API ready,
screens missing). This document defines the intended behaviour before implementation.

## 1. Passenger journey

```mermaid
flowchart LR
  A[Home / search form] --> B[Results list]
  B --> C{Seats available?}
  C -- no --> B
  C -- yes --> D[Seat selection]
  D --> E[Hold created<br/>countdown starts]
  E --> F[Checkout: contact details]
  F --> G{Booking created?}
  G -- yes --> H[Confirmation<br/>reference + journey]
  G -- 409 conflict --> D
  G -- hold expired --> E
  H --> I[My bookings]
  I --> J[Cancel booking]
```

### 1.1 Search

- Inputs: source station, destination station, travel date. Station pickers search by code/name.
- Validation: source ≠ destination, date required; no past dates (see T-044).
- Default date: today. Default passengers: 1 seat.
- Result state: loading skeleton, empty state ("No trains on this date"), error state with retry.

### 1.2 Results

Each card shows: departure and arrival times in the **station's** timezone, duration, train code and
name, availability ("58 seats left" / "Sold out"), and a primary action.

Rules:

- Sold-out results are visible but not actionable.
- Availability is refreshed on focus and before entering seat selection.
- Selecting a result passes `scheduleId` to seat selection.

### 1.3 Seat selection and hold

- The seat grid shows coach grouping and per-seat state from `/bookings/availability/:scheduleId`.
- Selecting seats sends `POST /bookings/holds` with `seatNumbers`.
- On success: show the hold panel with remaining time from `expiresAt`, seat list, and fare estimate.
- On `409` with allocation details: refresh availability, explain "those seats were just taken", keep
  the user's other selections if still free.
- On `401`: route to `/login` with a return path; do not lose the selected schedule.
- Countdown becomes assertive under 60 seconds; at zero, stop the flow and offer "Select seats again".
- Leaving the page warns about losing the hold; `DELETE /bookings/holds/:id` releases seats explicitly.

### 1.4 Checkout

- Fields: name, email, phone (optional). Pre-fill from the session where possible; allow edits.
- Submit sends `POST /bookings` with `holdId` + `contact` + an idempotency key generated once per form
  mount (regenerate only when the intent changes, e.g. new seats).
- Button is disabled while submitting; a retry uses the same key, so it is safe.
- Errors: `HOLD_EXPIRED` → back to seat selection with a clear message; seat conflict → refresh; `429`
  → disable until `Retry-After`.

### 1.5 Confirmation

- Shows the reference prominently (copyable), journey summary, seats, passenger contact, and total.
- Must survive a refresh: fetch the booking by id from the URL, not from component state.
- Provides links to "My bookings" and "Book another journey".

### 1.6 My bookings and cancellation

- List is newest first, paginated, with status filter.
- Detail shows journey, seats, amount, and timestamps.
- Cancel is available only for `CONFIRMED`; requires confirmation and shows the consequence ("seats
  are released, no refund" until refunds exist).
- After cancel, the row reflects `CANCELLED` without a full reload.

## 2. Admin flows

### 2.1 Build a bookable schedule

```mermaid
flowchart LR
  S1[Stations] --> S2[Train]
  S2 --> S3[Coaches]
  S1 --> S4[Route + stops]
  S3 --> S5[Schedule]
  S4 --> S5
  S5 --> S6[Verify in search]
```

Order matters: coaches before schedules (inventory is derived). The UI should link the four entities and
warn when a train has no coaches.

### 2.2 Schedule creation

- Fields: train, route, departure instant (with timezone), status.
- Show the derived service date and the first/last stop times for sanity.
- Conflict (`409`) explains that the train already departs at that instant.

### 2.3 Route builder

- Ordered stop list; each row: station, arrival offset, departure offset, optional distance.
- Client validation mirrors `routeStopsSchema`: first row `0/0`, each arrival ≥ previous departure,
  unique stations.
- Errors point at the specific row and field.

### 2.4 Booking lookup (Admin and Staff)

- Search by reference first; secondary filters: status, schedule.
- Detail is read-only for Staff; Admin sees status actions with a reason field.
- Every admin mutation confirms before writing and shows a success notice with the audit action name.

## 3. Cross-cutting UX rules

| Situation             | Behaviour                                                              |
| --------------------- | ---------------------------------------------------------------------- |
| Session expired       | Redirect to `/login`, return to the same path after sign-in            |
| Network failure       | Inline error with retry; never a blank screen                          |
| Empty data            | Explain why it is empty and offer the next action                      |
| Destructive action    | Explicit confirmation naming the consequence                           |
| Loading               | Skeleton for lists, inline spinner for buttons, never a frozen UI      |
| Long operation (>1 s) | Keep the button busy with progress text, block double submit           |
| Validation errors     | Field-level messages, announced, focus moves to the first error        |
| Currency and time     | Format in the browser using the station timezone and ISO currency code |

## 4. Out of scope for these flows

Seat maps, class selection, multiple travellers, payments UI (M5 adds a redirect step after checkout),
waitlists, and refunds.
