# AGENTS.md

Project instructions for coding agents working in this repository.

## Project context

Railway Ticket Express is a railway ticket booking platform. The product is a modular monolith
deployed as a client/server monorepo. The current milestone covers the **foundation, accounts,
catalog, and booking**: authentication, stations, trains, coaches, routes/stops, seat configuration,
schedules, passenger journey search, seat holds, and bookings. Payments and notifications are not
implemented yet.

MVP scope (approved): search and book journeys, passenger accounts, and payments. One class, a
100-seat pool per journey, flat fare. Cancellation, refunds, waitlists, seat maps, classes, and
multi-leg journeys are explicitly out of scope. The Staff role exists but is limited to read-only
operational areas; catalog administration is Admin-only.

## Stack

- Next.js 16 (App Router) + React 19 + Tailwind CSS v4
- Express 5 + TypeScript 5.9 (strict)
- PostgreSQL + Prisma 6
- Better Auth (added with the accounts milestone)
- Zod for validation and shared contracts
- pnpm workspaces + Turborepo
- Vitest + Playwright for tests
- Vercel serverless deployment, Neon PostgreSQL, Stripe (test mode), Resend for email

Do not upgrade major versions without an explicit decision. Prisma CLI and `@prisma/client` must
stay on the same exact version.

## Repository layout

```
web                   Next.js client
api                   Express API (also the Better Auth host)
api/src/api           HTTP layer: app, server, routers, middleware, Express types
api/src/modules       Domain modules: routes, controller, schema, guards
api/src/application   Use cases: services, expiration, cross-module calls
api/src/infrastructure Prisma repositories, Better Auth instance, env config
api/src/platform      Cross-cutting: AppError hierarchy, logger, dotenv loader
packages/db           Prisma schema and client singleton (API only)
packages/shared       Zod contracts, DTOs, shared types
packages/config       Shared TypeScript/ESLint base configuration
```

## Architecture rules

1. **Respect the dependency direction.** `web → shared`; `api → shared + db`. Never import from
   `api/*` or `web/*` into `packages/*`, and never import the database package from `web`.
   Inside `api`, dependencies point inward: `api → modules → application → infrastructure/platform`.
2. **The API owns all data access.** The Next.js app must not use Prisma or connect to PostgreSQL.
3. **One API module per domain.** Booking, catalog, payments, and auth each own a folder under
   `api/src/modules/<domain>/` (routes, controller, schema, guards). Business rules live in
   `api/src/application/<domain>/`; Prisma access lives in
   `api/src/infrastructure/repositories/`. Controllers do not touch Prisma.
4. **No cross-module table access.** Call another module's service instead of reading its tables.
5. **Same-origin API.** The web app proxies `/api/*` and `/health` to Express. Do not introduce
   cross-site cookies or permissive CORS.
6. **No business logic in `packages/shared`.** It holds contracts and primitives only.
7. **Validate at boundaries.** Every request body, query, and external webhook is parsed with Zod.

## Coding standards

- TypeScript strict mode; no `any`, no non-null assertions, no `@ts-ignore`.
- Prefer named exports; use `import type` for type-only imports.
- Keep functions small and explicit. Return typed results, not silent fallbacks.
- Money is stored as integer minor units plus an ISO currency code.
- Timestamps are stored in UTC; local time is a presentation concern.
- Use the centralized `AppError` hierarchy and the error middleware. Do not hand-roll error JSON.
- Use the shared logger (`pino`); never `console.log` in application code.
- Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`).
- Format with Prettier. Do not commit generated output (`dist`, `.next`, `.turbo`).

## Security rules

- Secrets live in environment variables and are validated at boot. Never commit `.env`.
- Session cookies are HTTP-only, Secure, and SameSite=Lax. Use Better Auth; do not roll custom auth.
- Rate-limit authentication and booking endpoints. Verify Stripe webhook signatures on the raw body.
- Never store card data; use hosted checkout.
- Scope every user-owned read/write to the authenticated user. Return 404 for other users' resources.
- Redact cookies, authorization headers, and PII from logs.
- Admin-only actions require an explicit role check and an audit record.

## Testing rules

- Unit tests: Vitest, colocated with the module. Cover services, schemas, and state transitions.
- Integration tests: Vitest + Supertest against a real PostgreSQL database. Cover API contracts,
  authorization, transactions, and webhook idempotency.
- E2E tests: Playwright for the booking journey and admin flows.
- Concurrency is a required test: parallel bookings for the last seat must never oversell.
- A change is not done until lint, typecheck, and the relevant tests pass.

## Commands

```
pnpm dev          # web + api
pnpm build        # production builds
pnpm lint         # ESLint (root)
pnpm typecheck    # tsc across packages
pnpm format       # Prettier
pnpm db:generate  # Prisma client
pnpm db:migrate   # Prisma migrations
```

## Current guardrails

- Do not add business features outside the approved milestone scope.
- Do not add a new top-level package without an architecture decision.
- Planning, product, requirements, architecture, API, database, domain, design, and web documents
  live in `docs/`; start at `docs/README.md`. Update the affected document in the same change as the
  code. When documents disagree, trust the code and the Zod contracts in `packages/shared` first.
