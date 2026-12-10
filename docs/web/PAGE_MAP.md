# Page Map

Status: implemented routes are real (files exist). Planned routes are the M4.5 target and are named so
navigation, E2E tests, and tasks can reference them consistently.

## 1. Implemented

| Route        | File                     | Access    | Purpose                                              |
| ------------ | ------------------------ | --------- | ---------------------------------------------------- |
| `/`          | `app/page.tsx`           | Public    | Landing with sign-in / create-account / health links |
| `/login`     | `app/login/page.tsx`     | Public    | Email + password sign-in                             |
| `/register`  | `app/register/page.tsx`  | Public    | Account creation                                     |
| `/dashboard` | `app/dashboard/page.tsx` | Signed in | Session summary, role, admin/staff entry points      |
| `/admin`     | `app/admin/page.tsx`     | Admin     | Placeholder console                                  |
| `/staff`     | `app/staff/page.tsx`     | Staff     | Placeholder read-only area                           |
| `/health`    | rewrite → API            | Public    | JSON health probe                                    |

Notes:

- `/dashboard` redirects to `/login` when `getServerSession()` returns `null`.
- Role-specific links are rendered conditionally; the API still enforces access.
- `/health` is a rewrite, not a page: it returns the API JSON payload.

## 2. Planned — passenger

| Route                          | Purpose                                | Data                                                     |
| ------------------------------ | -------------------------------------- | -------------------------------------------------------- |
| `/search?from=&to=&date=`      | Search form + results                  | `GET /catalog/stations`, `GET /catalog/journeys/search`  |
| `/journeys/[scheduleId]/seats` | Seat selection and hold creation       | `GET /bookings/availability/:id`, `POST /bookings/holds` |
| `/checkout/[holdId]`           | Contact details and booking submission | hold state, `POST /bookings`                             |
| `/bookings/[id]/confirmation`  | Confirmation with reference            | `GET /bookings/:id`                                      |
| `/bookings`                    | My bookings, status filter, pagination | `GET /bookings`                                          |
| `/bookings/[id]`               | Booking detail, cancel action          | `GET /bookings/:id`, `PATCH /bookings/:id/status`        |

Behavioural requirements: `/checkout` must reload state on refresh (no in-memory hold), `/bookings/[id]`
returns `notFound()` for foreign ids (the API returns `404`), and every route declares `metadata.title`.

## 3. Planned — admin

| Route                  | Purpose                               | Data                                   |
| ---------------------- | ------------------------------------- | -------------------------------------- |
| `/admin/stations`      | Station list, search, create/edit     | `/admin/catalog/stations`              |
| `/admin/trains`        | Train list and coach configuration    | `/admin/catalog/trains`, `.../coaches` |
| `/admin/routes`        | Route list and stop editor            | `/admin/catalog/routes`                |
| `/admin/schedules`     | Schedule list, create, status changes | `/admin/catalog/schedules`             |
| `/admin/bookings`      | Booking search by reference/status    | `/admin/bookings`                      |
| `/admin/bookings/[id]` | Booking detail and status actions     | `/admin/bookings/:id`                  |
| `/admin/users`         | User list and role changes            | `/api/v1/admin/users`                  |
| `/admin/audit`         | Audit log viewer (needs T-041)        | `/admin/audit-logs` (planned)          |

All admin routes are guarded in the layout; a non-admin sees a permission message, not a login redirect
(the API returns `403`, which is distinct from `401`).

## 4. Planned — staff

| Route                  | Purpose                             | Data                  |
| ---------------------- | ----------------------------------- | --------------------- |
| `/staff/bookings`      | Read-only booking list by reference | `/admin/bookings`     |
| `/staff/bookings/[id]` | Read-only booking detail            | `/admin/bookings/:id` |

No mutation controls are rendered for `STAFF`, even though some endpoints would reject them anyway.

## 5. Navigation structure

```
SiteHeader
  Brand → /
  Public: Search, Sign in, Create account
  Signed in: Dashboard, My bookings, Sign out
  Admin: Admin console → Stations, Trains, Routes, Schedules, Bookings, Users
  Staff: Staff area → Bookings
```

Rules:

- The header renders only links allowed by the current role; the server is still the authority.
- Active route is indicated with `text-sky-300` and `aria-current="page"`.
- On small screens the header collapses to a menu button with an accessible name.

## 6. Redirects and guards

| Condition                             | Destination                    |
| ------------------------------------- | ------------------------------ |
| `/dashboard` without a session        | `/login`                       |
| `/admin/*` without `ADMIN`            | `/dashboard` with a notice     |
| `/staff/*` without `STAFF` or `ADMIN` | `/dashboard` with a notice     |
| `/checkout` with an expired hold      | `/journeys/[scheduleId]/seats` |
| `/bookings/[id]` with a foreign id    | `notFound()`                   |
| Signed-in user visiting `/login`      | `/dashboard`                   |
| Unknown route                         | `app/not-found.tsx` (to add)   |

## 7. Fixtures for E2E

The browser journey needs deterministic data: 2 stations, 1 train with 2 coaches (100 seats), 1 route
with 2 stops, and a schedule dated `today + 7 days` in UTC. Seed via the admin API in test setup, then
clean up by ids. Never assert on wall-clock formatting that depends on the runner's timezone.
