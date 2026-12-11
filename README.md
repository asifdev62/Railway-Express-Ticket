# Railway Ticket Express

A railway ticket booking platform built with Next.js, Express, and MongoDB.

> **Status:** fresh project skeleton. Folders and entry points are in place; feature code is
> written incrementally.

## Stack

| Layer      | Technology                              |
| ---------- | --------------------------------------- |
| Client     | Next.js 16 (App Router), React 19       |
| Styling    | Tailwind CSS v4                         |
| Server     | Express 5, TypeScript 5.9               |
| Database   | MongoDB with Mongoose                   |
| Tooling    | pnpm, ESLint, Prettier                  |

## Repository layout

There is a single `src/` directory. The Next.js app lives in `src/app` and the Express server
lives in `src/api`.

```
src/
  app/            Next.js App Router (pages, layout, styles)
  components/     React components
  lib/            Client-side helpers (API client, formatting)
  types/          Shared TypeScript types
  app.ts          Express app (server)
  server.ts       Express server entry
public/           Static assets
docs/             Product, architecture, and planning docs
```

Browser requests to `/api/*` and `/health` are proxied by Next.js to the Express server, so the
browser stays same-origin.

## Prerequisites

- Node.js 22 or newer
- pnpm
- A running MongoDB instance (local or Atlas)

## Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Copy `.env.example` to `.env` and set `MONGODB_URI`.

3. Start the client and API together:

   ```bash
   pnpm dev
   ```

| Service    | URL                          |
| ---------- | ---------------------------- |
| Web        | http://localhost:3000        |
| API health | http://localhost:4000/health |

## Environment variables

| Variable           | Scope | Default                              | Purpose                          |
| ------------------ | ----- | ------------------------------------ | -------------------------------- |
| `NODE_ENV`         | API   | `development`                        | Runtime mode                     |
| `PORT`             | API   | `4000`                               | Express listen port              |
| `MONGODB_URI`      | API   | `mongodb://127.0.0.1:27017/railway`  | MongoDB connection string        |
| `CORS_ORIGIN`      | API   | `http://localhost:3000`              | Allowed browser origin           |
| `API_INTERNAL_URL` | Web   | `http://localhost:5000`              | Rewrite target for `/api/*`      |

## Scripts

| Command           | Description                                  |
| ----------------- | -------------------------------------------- |
| `pnpm dev`        | Run Next.js and the Express API together     |
| `pnpm dev:web`    | Run Next.js only                             |
| `pnpm dev:api`    | Run the Express API only (watch mode)        |
| `pnpm build`      | Production build of the Next.js app          |
| `pnpm start`      | Start the built Next.js app                  |
| `pnpm start:api`  | Start the Express API                        |
| `pnpm lint`       | Lint with ESLint                             |
| `pnpm typecheck`  | Type-check with TypeScript                   |
| `pnpm format`     | Format with Prettier                         |

## Conventions

- TypeScript strict mode; prefer named exports and `import type`.
- Validate request bodies at the API boundary.
- Keep MongoDB access on the server (`src/api`); never connect to MongoDB from the browser.
- See [AGENTS.md](./AGENTS.md) for the full working agreement.
