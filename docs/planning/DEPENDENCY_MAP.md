# Dependency Map

Status: reflects the current repository. Arrows mean "depends on".

## 1. Package graph

```mermaid
flowchart TD
  web["web<br/>Next.js 16"] --> shared["packages/shared<br/>Zod contracts"]
  api["api<br/>Express 5"] --> shared
  api --> db["packages/db<br/>Prisma client + schema"]
  web --> config["packages/config<br/>tsconfig / eslint base"]
  api --> config
  db --> config
  shared --> config
  db --> pg[("PostgreSQL")]
```

| Rule                                                | Consequence                                         |
| --------------------------------------------------- | --------------------------------------------------- |
| `web → shared` only                                 | Web cannot read the database or import Prisma types |
| `api → shared + db`                                 | All persistence lives behind the API                |
| `shared` has no I/O                                 | Contracts can be imported by both apps safely       |
| `packages/*` never imports `api/*` or `web/*`       | Apps stay replaceable; no circular workspace edges  |
| Prisma CLI and `@prisma/client` on the same version | One upgrade, together, never in a feature PR        |

## 2. API module graph

```mermaid
flowchart LR
  routes --> controller
  controller --> schema
  controller --> service
  service --> repository
  service --> catalogService["catalog/service"]
  repository --> prisma[("Prisma / raw SQL")]
  bookingService["booking/service"] --> catalogService
  bookingService --> expiration["booking/expiration"]
```

| Module  | May depend on                             | Must not depend on                 |
| ------- | ----------------------------------------- | ---------------------------------- |
| auth    | shared, Better Auth, Prisma (own tables)  | catalog, booking                   |
| catalog | shared, own repository                    | booking                            |
| booking | shared, own repository, `catalog/service` | catalog repository, catalog tables |

`booking → catalog/service.getScheduleForBooking` is the only cross-module service call. If a new one
appears, document it here first.

## 3. Feature dependency order

```mermaid
flowchart LR
  F1[Foundation] --> F2[Accounts]
  F2 --> F3[Catalog]
  F3 --> F4[Journey search]
  F3 --> F5[Seat inventory]
  F4 --> F8[Booking UI]
  F5 --> F6[Holds]
  F6 --> F7[Booking]
  F7 --> F9[Payments]
  F7 --> F10[Notifications]
  F7 --> F11[Admin booking ops]
  F3 --> F12[Admin catalog UI]
```

| Feature           | Requires                                     | Why                                            |
| ----------------- | -------------------------------------------- | ---------------------------------------------- |
| Journey search    | Catalog with routes, stops, schedules        | Search reads route topology and service dates  |
| Seat inventory    | Train coaches configured                     | Seats are derived from coach configuration     |
| Holds             | Seat inventory + authenticated passenger     | Hold needs ownership and allocatable seats     |
| Booking           | Holds (or seat inventory for direct booking) | Conversion needs reserved seats and a contact  |
| Payments          | Booking + pricing decision (AMB-004)         | Checkout is created from a booking, not a cart |
| Notifications     | Booking confirmed                            | Email content is the booking snapshot          |
| Admin booking ops | Booking                                      | Staff/Admin reads and status changes           |
| Booking UI        | Search + availability + holds + booking      | The UI is a thin client over those endpoints   |
| Admin catalog UI  | Catalog API                                  | Pure CRUD screens over existing endpoints      |

## 4. Critical path to launch

```
E1 Foundation ✅ → E2 Accounts ✅ → E3 Catalog ✅ → E4 Search ✅
                        ↘ E5 Inventory ✅ → E6 Booking ✅ → E7 Payments
                                                    ↘ E8 Passenger UI
                                                    ↘ E9 Admin/Staff UI
                       all → E10 Hardening (rate limit store, E2E, observability) → Launch
```

The longest remaining chain is **E6 → E7 Payments → E10 E2E/observability**. E8 and E9 can run in
parallel with E7 because both only consume already-stable APIs.

## 5. Build order (Turborepo)

`turbo run build` resolves the workspace graph:

1. `packages/config` (no build output, types only)
2. `packages/shared` (types + Zod schemas)
3. `packages/db` (generate Prisma client)
4. `api` and `web` in parallel

`pnpm db:generate` must run before API typecheck in CI; `packages/db` has no committed client.

## 6. Change-impact map

| If you change…                    | Update together                                                   |
| --------------------------------- | ----------------------------------------------------------------- |
| A Zod schema in `packages/shared` | API controller/service, web form types, schema tests              |
| `schema.prisma`                   | Migration, Prisma generate, repository, DTO mapping, DB docs      |
| Booking status rules              | `canTransitionBookingStatus`, `BOOKING_LIFECYCLE.md`, route tests |
| Seat allocation SQL               | `SEAT_INVENTORY.md`, concurrency test, counter assertions         |
| Auth config or cookie settings    | `SECURITY.md`, web `session.ts`, integration tests                |
| Environment variables             | `env.ts`, README env table, `DEPLOYMENT.md`                       |
| Route guards                      | `API_DESIGN.md` authorization matrix, `ENDPOINT_REFERENCE.md`     |
| Error codes                       | `ERROR_CATALOG.md`, error middleware, client error handling       |
