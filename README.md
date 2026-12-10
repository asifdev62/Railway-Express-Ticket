# Railway Ticket Express

A railway ticket booking platform built as a modular monolith with a client/server monorepo.

> **Status:** foundation, accounts, catalog, and booking modules are implemented. Payments and
> notifications are not implemented yet.

## Scope

- Passenger accounts with Passenger, Staff, and Admin roles.
- Station, train, coach, route/stop, seat configuration, and schedule management.
- Passenger journey search by source, destination, and service date.
- Seat availability, time-boxed seat holds, and bookings (hold-to-book or direct).
- Payments are deliberately out of scope for this milestone.

Out of scope for the MVP: refunds, waitlists, seat maps, classes, and multi-leg bookings. Cancellation
releases seats but does not move money. Seat configuration is coach-level capacity; individual seat
maps are not modelled.

## Stack

| Layer             | Technology                                          |
| ----------------- | --------------------------------------------------- |
| Client            | Next.js 16 (App Router), React 19, Tailwind CSS v4  |
| Server            | Express 5, TypeScript 5.9                           |
| Database          | PostgreSQL, Prisma 6                                |
| Validation        | Zod                                                 |
| Auth              | Better Auth                                         |
| Tooling           | pnpm workspaces, Turborepo, ESLint, Prettier        |
| Testing           | Vitest, Supertest, Playwright                       |
| Deployment target | Vercel (web + API), Neon PostgreSQL, Stripe, Resend |

## Repository layout

```
api/            Express API and Better Auth host
  index.ts        Vercel serverless entry that exports the Express app
  src/api/        HTTP layer: app, server, routers, middleware
  src/modules/    domain modules (routes, controller, schema, guards)
  src/application/ use cases and business rules
  src/infrastructure/ Prisma repositories, auth, env config
  src/platform/  errors, logger, dotenv loader
web/            Next.js client
packages/
  db/           Prisma schema, migrations, and client singleton
  shared/       Zod contracts, DTOs, and shared types
  config/       Shared TypeScript configuration
```

The web app proxies `/api/*` and `/health` to the API, so browser requests stay same-origin. The
web app never connects to PostgreSQL directly.

## Prerequisites

- Node.js 22 or newer (Node 24 is used in development)
- pnpm 12 (`corepack enable` is the simplest way to get it)
- PostgreSQL 16+ running locally, or a Neon connection string

## Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Create a local `.env` file at the repository root and fill in the variables listed under
   [Environment variables](#environment-variables). The file is git-ignored. Both the API and the
   web app read this single file.

3. Point `DATABASE_URL` at a running PostgreSQL instance and set a 32+ character
   `BETTER_AUTH_SECRET`. The default expects a local database named `railway`.

4. Generate the Prisma client and apply migrations:

   ```bash
   pnpm db:generate
   pnpm db:migrate
   ```

5. Start the client and API together:

   ```bash
   pnpm dev
   ```

| Service          | URL                          |
| ---------------- | ---------------------------- |
| Web              | http://localhost:3000        |
| API health       | http://localhost:4000/health |
| Web health proxy | http://localhost:3000/health |

The health endpoint returns `200` when PostgreSQL responds and `503` when it does not.

## Roles and bootstrap

Better Auth registration creates `PASSENGER` users. The first administrator can be promoted by
listing their email in `ADMIN_EMAILS` before registration; `STAFF_EMAILS` does the same for staff.
Clients cannot set their own role during sign-up.

## Catalog API

All admin endpoints require an `ADMIN` session and write an audit record for each mutation.

| Method             | Endpoint                                                 | Description                                                                    |
| ------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `GET`              | `/api/v1/catalog/stations`                               | Paginated public station list                                                  |
| `GET`              | `/api/v1/catalog/stations/:id`                           | Station details                                                                |
| `GET`              | `/api/v1/catalog/journeys/search`                        | Search by `sourceStationId`, `destinationStationId`, and `date` (`YYYY-MM-DD`) |
| `GET/POST`         | `/api/v1/admin/catalog/stations`                         | List or create stations                                                        |
| `GET/PATCH/DELETE` | `/api/v1/admin/catalog/stations/:id`                     | Read, update, or delete a station                                              |
| `GET/POST`         | `/api/v1/admin/catalog/trains`                           | List or create trains                                                          |
| `GET/PATCH/DELETE` | `/api/v1/admin/catalog/trains/:id`                       | Read, update, or delete a train                                                |
| `PUT/POST`         | `/api/v1/admin/catalog/trains/:trainId/coaches`          | Replace or add coach seat configuration                                        |
| `PATCH/DELETE`     | `/api/v1/admin/catalog/trains/:trainId/coaches/:coachId` | Update or delete a coach                                                       |
| `GET/POST`         | `/api/v1/admin/catalog/routes`                           | List or create routes with ordered stops                                       |
| `GET/PATCH/DELETE` | `/api/v1/admin/catalog/routes/:id`                       | Read, update (including stops), or delete a route                              |
| `GET/POST`         | `/api/v1/admin/catalog/schedules`                        | List or create schedules                                                       |
| `GET/PATCH/DELETE` | `/api/v1/admin/catalog/schedules/:id`                    | Read, update, or delete a schedule                                             |

List endpoints accept `page` and `limit` (`limit` is capped at 100). Journeys include train
details, source departure, destination arrival, duration, station timezones, and an availability
summary derived from the configured coach capacity and the schedule's booked-seat counter. For the
MVP, configure a train's coaches to the 100-seat journey pool; the API reports the capacity that is
actually configured rather than assuming a fixed number.

Request and response contracts are defined in `packages/shared/src/catalog.ts`. Route stops use
minute offsets from the origin departure; the first stop must start at offset `0`, and stops must
be strictly ordered.

## Booking API

Availability is public; holds and bookings require a signed-in passenger. Hold and booking writes
accept an `Idempotency-Key` header (or `idempotencyKey` in the body).

| Method   | Endpoint                                    | Description                                   |
| -------- | ------------------------------------------- | --------------------------------------------- |
| `GET`    | `/api/v1/bookings/availability/:scheduleId` | Seat counts and per-seat state for a schedule |
| `POST`   | `/api/v1/bookings/holds`                    | Hold seats for the configured TTL             |
| `GET`    | `/api/v1/bookings/holds`                    | List the signed-in passenger's holds          |
| `DELETE` | `/api/v1/bookings/holds/:id`                | Release a hold                                |
| `POST`   | `/api/v1/bookings`                          | Book from a hold, or directly from a schedule |
| `GET`    | `/api/v1/bookings`                          | List the signed-in passenger's bookings       |
| `GET`    | `/api/v1/bookings/:id`                      | Booking detail                                |
| `PATCH`  | `/api/v1/bookings/:id/status`               | Cancel (`CONFIRMED` → `CANCELLED`)            |
| `GET`    | `/api/v1/admin/bookings`                    | Staff/Admin booking search                    |
| `PATCH`  | `/api/v1/admin/bookings/:id/status`         | Admin status change (audited)                 |
| `POST`   | `/api/v1/admin/bookings/expire-holds`       | Admin-triggered hold expiry sweep             |

Seat allocation is transactional and uses `SELECT ... FOR UPDATE SKIP LOCKED`, so parallel attempts
for the last seat never oversell. The full contract, error catalog, and concurrency rules live in
[`docs/api/`](./docs/api/API_DESIGN.md).

## Environment variables

| Variable                | Scope       | Default                                       | Purpose                                             |
| ----------------------- | ----------- | --------------------------------------------- | --------------------------------------------------- |
| `DATABASE_URL`          | API, Prisma | —                                             | PostgreSQL connection string                        |
| `API_PORT`              | API         | `4000`                                        | Express listen port                                 |
| `NODE_ENV`              | API         | `development`                                 | Runtime mode                                        |
| `LOG_LEVEL`             | API         | `info`                                        | Pino log level                                      |
| `API_INTERNAL_URL`      | Web         | `http://localhost:4000`                       | Rewrite target for `/api/*` and `/health`           |
| `BETTER_AUTH_SECRET`    | API         | —                                             | Better Auth signing secret (32+ characters)         |
| `BETTER_AUTH_URL`       | API         | `http://localhost:4000`                       | Better Auth base URL                                |
| `TRUSTED_ORIGINS`       | API         | `http://localhost:3000,http://localhost:4000` | Allowed browser origins                             |
| `ADMIN_EMAILS`          | API         | empty                                         | Comma-separated emails promoted to Admin on sign-up |
| `STAFF_EMAILS`          | API         | empty                                         | Comma-separated emails promoted to Staff on sign-up |
| `SEAT_HOLD_TTL_SECONDS` | API         | `600`                                         | Hold lifetime in seconds (30–86400)                 |
| `TICKET_FARE_MINOR`     | API         | `50000`                                       | Flat fare per seat, in minor units                  |
| `TICKET_CURRENCY`       | API         | `INR`                                         | ISO 4217 currency code stored on bookings           |

## Scripts

| Command             | Description                              |
| ------------------- | ---------------------------------------- |
| `pnpm dev`          | Run web and API in watch mode            |
| `pnpm build`        | Build both apps for production           |
| `pnpm start`        | Start the built apps (run per app)       |
| `pnpm lint`         | Lint the repository with ESLint          |
| `pnpm lint:fix`     | Apply ESLint fixes                       |
| `pnpm typecheck`    | Type-check every workspace package       |
| `pnpm test`         | Run Vitest suites                        |
| `pnpm format`       | Format with Prettier                     |
| `pnpm format:check` | Verify formatting                        |
| `pnpm db:generate`  | Generate the Prisma client               |
| `pnpm db:migrate`   | Create and apply a development migration |
| `pnpm db:push`      | Push the schema without a migration      |
| `pnpm db:studio`    | Open Prisma Studio                       |

## Project conventions

The full working agreement lives in [AGENTS.md](./AGENTS.md). Key points:

- The API owns all database access.
- Contracts are defined with Zod in `packages/shared`.
- Errors use the centralized `AppError` hierarchy and error middleware.
- Money is stored in minor units with an ISO currency code.
- Timestamps are UTC; station timezones are returned for presentation.

## Planning documents

The full document set lives in [`docs/`](./docs/README.md): product vision and MVP scope,
requirements and acceptance criteria, domain model and booking lifecycle, database design and seat
inventory rules, API design and endpoint reference, architecture, security, testing, deployment,
design system, and planning (epics, milestones, timeline, task breakdown, dependency map, risks).
