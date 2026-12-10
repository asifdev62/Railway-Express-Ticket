# Component Inventory

Status: three components exist today (`SiteHeader`, `LoginForm`, `RegisterForm`). The rest are the M4.5
target set, sized so they can be built incrementally.

## 1. Implemented

| Component      | File                           | Responsibility                                               |
| -------------- | ------------------------------ | ------------------------------------------------------------ |
| `SiteHeader`   | `components/site-header.tsx`   | Brand link, navigation, session-aware actions                |
| `LoginForm`    | `components/login-form.tsx`    | Email/password form → Better Auth, error states, submit lock |
| `RegisterForm` | `components/register-form.tsx` | Name/email/password form → Better Auth, validation messages  |

Conventions already in use: client components use `authClient`, forms disable during submit, errors
render inline, links use `next/link`, styling is Tailwind utilities only.

## 2. Primitives (build first)

These unblock every screen; keep them dumb and prop-driven.

| Component       | Props (minimum)                                                                        | Notes                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `Button`        | `variant: primary \| secondary \| danger \| ghost`, `size`, `busy`, `disabled`, `type` | Renders a spinner + progress text when `busy`; never renders an icon-only control without `aria-label` |
| `Field`         | `label`, `error?`, `hint?`, `required?`, plus input props                              | Wires `id`, `aria-invalid`, `aria-describedby`                                                         |
| `Card`          | `title?`, `description?`, `actions?`, `children`                                       | `rounded-2xl border border-slate-800 bg-slate-900/60 p-6`                                              |
| `Alert`         | `tone: error \| warning \| success \| info`, `title?`, `children`                      | `role="alert"` for errors, `role="status"` for success                                                 |
| `Badge`         | `tone`, `children`                                                                     | Used for booking/seat/schedule states                                                                  |
| `EmptyState`    | `title`, `description`, `action?`                                                      | Must explain why the list is empty                                                                     |
| `Skeleton`      | `lines`, `height`                                                                      | Respects reduced motion                                                                                |
| `Pagination`    | `page`, `totalPages`, `onPageChange`                                                   | Renders only when `totalPages > 1`                                                                     |
| `ConfirmDialog` | `title`, `description`, `confirmLabel`, `tone`, `onConfirm`                            | Traps focus, restores it on close                                                                      |

## 3. Passenger components

| Component        | Inputs                                        | Key states                                        |
| ---------------- | --------------------------------------------- | ------------------------------------------------- |
| `SearchForm`     | station lists, default date                   | idle, validating, source = destination error      |
| `StationPicker`  | stations, value, onChange                     | loading, no results, keyboard navigation          |
| `JourneyCard`    | `JourneySearchItem`                           | available, sold out, selected                     |
| `ResultsList`    | page of items, pagination                     | loading, empty, error                             |
| `SeatGrid`       | coaches + seats, selected numbers, onToggle   | available, selected, held, booked, max-reached    |
| `SeatLegend`     | —                                             | static, matches `UI_SYSTEM.md` §7                 |
| `HoldCountdown`  | `expiresAt`                                   | normal, urgent (<60 s), expired                   |
| `HoldPanel`      | hold, seats, fare estimate, onRelease         | active, releasing, expired                        |
| `CheckoutForm`   | hold, session user, idempotency key, onSubmit | idle, submitting, field errors, conflict, expired |
| `BookingSummary` | booking                                       | confirmed, cancelled, pending                     |
| `BookingCard`    | booking, onCancel                             | list item, cancelling                             |
| `StatusBadge`    | booking or schedule status                    | colour + label, never colour alone                |

Implementation notes:

- `SeatGrid` is a client component; it must be keyboard operable and expose `aria-label` per seat
  ("Seat 12, coach C1, available").
- `HoldCountdown` computes from the server `expiresAt`, not from a client-side start time; it must
  handle clock skew by trusting the server value and re-checking on submit.
- `CheckoutForm` owns the idempotency key and regenerates it only when the seat selection changes.

## 4. Admin components

| Component          | Inputs                                  | Notes                                           |
| ------------------ | --------------------------------------- | ----------------------------------------------- |
| `DataTable`        | columns, rows, empty state, loading     | Stacked cards under `md`                        |
| `StationForm`      | station or null                         | Code uppercase, timezone hint                   |
| `TrainForm`        | train or null                           | Code + name                                     |
| `CoachEditor`      | coaches, onReplace                      | Position auto-assign, duplicate detection       |
| `RouteStopEditor`  | stops, stations, onChange               | First row locked to 0/0, live offset validation |
| `ScheduleForm`     | trains, routes, schedule or null        | Shows derived service date                      |
| `BookingSearch`    | filters, onSearch                       | Reference first, status/schedule secondary      |
| `StatusActionForm` | booking, allowed transitions, onConfirm | Admin only, requires confirmation               |
| `RoleSelect`       | user, onChange                          | Admin only, never self-demote silently          |
| `AuditTable`       | audit rows                              | Needs T-041 API first                           |

## 5. Component rules

1. No component calls the API directly; data comes from a page or a small hook/helper.
2. Props are explicit and typed from `@repo/shared` DTOs; no `any`.
3. Every interactive component is keyboard reachable with a visible focus state.
4. Every async component exposes loading, error, and empty states.
5. Destructive components require `ConfirmDialog` with the consequence in the description.
6. Shared visual rules live in `design/UI_SYSTEM.md`; do not invent one-off colours.
7. Server components stay server; only components with state or handlers get `"use client"`.

## 6. File layout target

```
components/
  ui/            Button, Field, Card, Alert, Badge, Skeleton, Pagination, ConfirmDialog
  passenger/     SearchForm, StationPicker, JourneyCard, SeatGrid, HoldPanel, CheckoutForm
  admin/         DataTable, StationForm, CoachEditor, RouteStopEditor, ScheduleForm
  bookings/      BookingSummary, BookingCard, StatusBadge
  site-header.tsx
```
