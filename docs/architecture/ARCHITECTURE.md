# Architecture

Status: **Implemented** for the foundation, accounts, catalog, and booking modules.

## 1. Shape of the system

Railway Ticket Express is a modular monolith: one deployable API process, one Next.js app, one
PostgreSQL database. Modules are separated by folder and by service boundaries, not by network hops.
That keeps transactions simple (seat allocation is a single database transaction) while leaving room
to split a module out later.

```mermaid
flowchart LR
  U[Browser] -->|HTTPS, same origin| W[Next.js 16 app<br/>web]
  W -->|rewrite /api/* and /health| A[Express 5 API<br/>api]
  A -->|Prisma 6| D[(PostgreSQL)]
  A -->|Better Auth| D
  A -.->|planned| S[Stripe]
  A -.->|planned| R[Resend]
  A --> L[(pino logs)]
```

Runtime containers:

| Container  | Technology                    | Responsibility                                                  |
| ---------- | ----------------------------- | --------------------------------------------------------------- |
| Web        | Next.js App Router, React 19  | Rendering, forms, session-aware routes, proxy to the API        |
| API        | Express 5, TypeScript strict  | Auth host, validation, business rules, all database access      |
| Database   | PostgreSQL 16+ (Neon)         | Durable state, enums, unique constraints, row locks             |
| Shared     | `packages/shared` (Zod)       | Contracts, DTOs, enums, pagination primitives                   |
| DB package | `packages/db` (Prisma client) | Schema, migrations, singleton client — imported by the API only |
| Config     | `packages/config`             | TypeScript/ESLint base                                          |

## 2. Dependency direction

```mermaid
flowchart TD
  web[web] --> shared[packages/shared]
  api[api] --> shared
  api --> db[packages/db]
  db --> prisma[(prisma schema)]
  web -. forbidden .-> db
  shared -. forbidden .-> db
```

Enforced by review plus ESLint/type resolution:

- `packages/*` never imports from `api/*` or `web/*`.
- `web` never imports `@repo/db` and never opens a database connection.
- `packages/shared` contains no I/O and no business rules — only contracts and primitives.
- No cross-module table access: booking calls `catalogService.getScheduleForBooking`, not
  `prisma.schedule`.

## 3. API layer layout

```
api/src/
  api/app.ts                 Express wiring: helmet, pino-http, Better Auth, JSON, routers, errors
  api/server.ts              listen(), graceful shutdown
  api/routes/health.ts       database probe
  api/middleware/            validate, rate-limit, error-handler, not-found
  api/types/express.d.ts     Request.user / Request.session augmentation
  modules/auth/              account routes, requireAuth / requireRole guards
  modules/catalog/           routes + controller + schema
  modules/booking/           routes + controller + schema
  application/catalog/       catalog service: rules, orchestration, DTO mapping
  application/booking/       booking service + lazy hold expiration
  infrastructure/config/     Zod-validated environment (fails fast at boot)
  infrastructure/auth/       Better Auth instance (Prisma adapter)
  infrastructure/repositories/ Prisma queries, raw SQL, row locks
  platform/                  AppError hierarchy, pino logger, dotenv loader
```

Dependencies point inward: `api → modules → application → infrastructure/platform`.
The HTTP layer may import modules; modules may import application; application may import
infrastructure and platform. Infrastructure never imports modules or the HTTP layer.

| Layer          | May do                                                    | Must not do                                   |
| -------------- | --------------------------------------------------------- | --------------------------------------------- |
| api            | Mount routers, apply global middleware, start the server  | Contain business rules                        |
| modules        | Mount paths, apply guards, parse schemas, shape responses | Query the database, duplicate service logic   |
| application    | Enforce rules, orchestrate transactions, map DTOs         | Import `express`, read `req`/`res`            |
| infrastructure | Prisma queries, raw SQL, row locks, auth adapter, env     | Decide business rules or throw HTTP semantics |
| platform       | Errors, logging, env loading                              | Know about domains                            |

The one intentional cross-module call is booking → catalog:
`application/booking/service.ts` imports the catalog service. Catalog never imports booking.

## 4. Key request flows

### 4.1 Sign-in and session

```mermaid
sequenceDiagram
  participant B as Browser
  participant W as Next.js
  participant A as Express
  participant D as Postgres
  B->>W: POST /api/auth/sign-in/email (form action)
  W->>A: rewrite to /api/auth/sign-in/email
  A->>D: verify credential (Better Auth + Prisma adapter)
  A-->>B: Set-Cookie session (HTTP-only, SameSite=Lax)
  B->>W: GET /dashboard
  W->>A: GET /api/auth/get-session (server-side, forwards cookie)
  A-->>W: user + session
  W-->>B: rendered dashboard or /login redirect
```

The Next server reads the cookie with `next/headers` and calls `getServerSession()`. Client components
use `authClient` from `lib/auth-client.ts`. No session token is ever stored in `localStorage`.

### 4.2 Journey search

`GET /catalog/journeys/search` → repository finds routes containing both stations → service keeps
routes where the source stop precedes the destination → schedules on the service date are fetched →
per-schedule items compute departure/arrival from stop offsets and availability from coach capacity
minus `bookedSeats`.

### 4.3 Hold and booking

```mermaid
sequenceDiagram
  participant C as Client
  participant A as API
  participant B as booking service
  participant D as Postgres
  C->>A: POST /bookings/holds
  A->>B: createHold(passengerId, input)
  B->>D: lock schedule, materialise seats if missing
  B->>D: expire due holds
  B->>D: BEGIN; INSERT hold; UPDATE seats ... FOR UPDATE SKIP LOCKED; COMMIT
  A-->>C: 201 hold (seats HELD, expiresAt)
  C->>A: POST /bookings { holdId, contact }
  A->>B: createBooking
  B->>D: lock hold, verify ACTIVE and unexpired
  B->>D: INSERT booking; flip HELD→BOOKED; hold CONVERTED; COMMIT
  A-->>C: 201 booking (reference, totalAmount)
```

Failure paths: insufficient seats → `409`; expired hold → `409` with `HOLD_EXPIRED`; hold owned by
another user → `404`; duplicate idempotency key → same resource (`200`) or `409`.

## 5. Configuration

`config/env.ts` validates the whole environment with Zod at import time and throws on the first
invalid value, so a misconfigured deployment never starts. Notable knobs:

| Variable                      | Default | Effect                                |
| ----------------------------- | ------- | ------------------------------------- |
| `SEAT_HOLD_TTL_SECONDS`       | `600`   | Hold lifetime, 30 s – 24 h            |
| `TICKET_FARE_MINOR`           | `50000` | Flat fare per seat in minor units     |
| `TICKET_CURRENCY`             | `INR`   | ISO 4217 code stored on every booking |
| `ADMIN_EMAILS`/`STAFF_EMAILS` | empty   | Roles assigned at sign-up             |

## 6. Observability

- Structured logs via `pino` + `pino-http`; cookie and authorization headers are not logged.
- `GET /health` returns `200` with `checks.database = "up"`, or `503` with `"down"`, plus latency.
- Every admin catalog mutation and admin booking status change writes an `audit_log` row with actor,
  action, entity, and metadata.
- Errors are logged once, in the error middleware, with the original exception.

## 7. Architectural non-goals for this milestone

- No microservices, message broker, or background worker (hold expiry is lazy).
- No Redis or shared cache; rate limiting is in-process (see AMB-010).
- No GraphQL, RPC layer, or generated OpenAPI document yet.
- No multi-leg journeys, seat maps, classes, waitlists, refunds.
- No direct database access from the Next.js app, ever.
