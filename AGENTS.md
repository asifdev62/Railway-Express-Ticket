# AGENTS.md

Project instructions for coding agents working in this repository.

## Project context

Railway Ticket Express is a railway ticket booking platform. It is a pnpm workspace with a Next.js
web app (`web/`) and an Express API (`api/`). The approved MVP covers search and book journeys,
passenger accounts, and payments. Cancellation, refunds, waitlists, seat maps, classes, and
multi-leg journeys are out of scope.

## Stack

- Next.js 16 (App Router) + React 19 + Tailwind CSS v4
- Express 5 + TypeScript 5.9 (strict)
- MongoDB + Mongoose
- Zod for validation (adopt where needed)
- pnpm, ESLint, Prettier

Do not upgrade major versions without an explicit decision.

## Repository layout

```
web/                 Next.js app
web/src/app          App Router (pages, layout, styles)
web/src/components   React components
web/src/lib          Client-side helpers
web/src/types        Shared TypeScript types
web/public           Static assets
api/                 Express API
api/src/app.ts       Express app (server)
api/src/server.ts    Express server entry
api/src/modules      Domain modules (route, controller, service, model)
docs                 Project documentation
```

## Architecture rules

1. **Respect the boundary.** The browser never imports server code from `api/src`. Client code
   lives in `web/src/app`, `web/src/components`, and `web/src/lib`.
2. **The API owns data access.** Only `api/src` connects to MongoDB. Never import Mongoose or
   connect to MongoDB from client components.
3. **Layer the server.** Routes parse the request, controllers orchestrate, services hold business
   logic, and models define Mongoose schemas. Controllers do not build raw queries inline.
4. **Same-origin API.** Next.js proxies `/api/*` and `/health` to Express. Do not introduce
   cross-site cookies or permissive CORS.
5. **Validate at boundaries.** Parse every request body, query, and external webhook.
6. **Small, explicit functions.** Return typed results, not silent fallbacks.

## Coding standards

- TypeScript strict mode; no `any`, no non-null assertions, no `@ts-ignore`.
- Prefer named exports; use `import type` for type-only imports.
- Money is stored as integer minor units plus an ISO currency code.
- Timestamps are stored in UTC; local time is a presentation concern.
- Centralise error handling in the API error middleware.
- Never `console.log` in feature code; use a shared logger once added.
- Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`).
- Format with Prettier. Do not commit generated output (`.next`, `dist`, `node_modules`).

## Security rules

- Secrets live in environment variables and are validated at boot. Never commit `.env`.
- Session cookies are HTTP-only, Secure, and SameSite=Lax.
- Rate-limit authentication and booking endpoints.
- Never store card data; use hosted checkout.
- Scope every user-owned read/write to the authenticated user. Return 404 for other users'
  resources.
- Redact cookies, authorization headers, and PII from logs.
- Admin-only actions require an explicit role check.

## Testing rules

- Unit tests cover services, schemas, and state transitions.
- Integration tests cover API contracts, authorization, and transactions against a real MongoDB
  database.
- Concurrency is a required test: parallel bookings for the last seat must never oversell.
- A change is not done until lint, typecheck, and the relevant tests pass.

## Commands

```
pnpm dev          # web + api
pnpm dev:web      # web only
pnpm dev:api      # api only
pnpm build        # production build of the web app
pnpm start        # start the built web app
pnpm start:api    # start the api
pnpm lint         # ESLint
pnpm typecheck    # tsc across the project
pnpm format       # Prettier
```

## Current guardrails

- Do not add business features outside the approved milestone scope.
- Planning, product, requirements, architecture, API, database, domain, design, and web documents
  live in `docs/`; start at `docs/README.md`.
- When documents disagree, trust the code and the TypeScript types first.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
