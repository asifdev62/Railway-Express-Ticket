# Web Application

Status: shell, auth screens, and session handling are **Implemented**. Search, booking, and admin
screens are **Planned** (M4.5).

## 1. Stack and structure

| Concern     | Choice                                                       |
| ----------- | ------------------------------------------------------------ |
| Framework   | Next.js 16 App Router, React 19                              |
| Styling     | Tailwind CSS v4 (`@import "tailwindcss"`)                    |
| Data access | `fetch` against the API through same-origin rewrites         |
| Session     | Better Auth cookies, read server-side via `getServerSession` |
| Contracts   | `@repo/shared` types only — no Prisma import                 |

```
web/src/
  app/                 routes (App Router)
    layout.tsx         html/body, SiteHeader, metadata
    page.tsx           landing
    login/ register/   auth screens
    dashboard/         session-gated summary
    admin/ staff/      guarded placeholders
  components/          presentational + form components
  lib/
    auth-client.ts     Better Auth browser client
    session.ts         server-side session fetch
```

`transpilePackages: ["@repo/shared"]` keeps the Zod contracts consumable from the app.

## 2. Same-origin API access

```ts
// next.config.ts
rewrites: [
  { source: "/health", destination: `${apiInternalUrl}/health` },
  { source: "/api/:path*", destination: `${apiInternalUrl}/api/:path*` },
];
```

Consequences:

- Browser code calls relative URLs (`/api/v1/...`); no base URL, no CORS, cookies are first-party.
- Server components and route handlers may call `${API_INTERNAL_URL}` directly when they need to
  forward cookies explicitly (as `getServerSession` does).
- Never call the API from the browser with an absolute origin; that would create a second origin and
  break session cookies.

## 3. Session model

```ts
// lib/session.ts (implemented)
getServerSession(): Promise<ServerSession | null>
```

- Reads the incoming `cookie` header via `next/headers`.
- Calls `GET ${API_INTERNAL_URL}/api/auth/get-session` with `cache: "no-store"`.
- Returns `null` when there is no cookie or a non-2xx response.

Rules:

- Server components that require auth call `getServerSession()` and `redirect("/login")` when absent.
- Role gating uses `session.user.role` and hides navigation; the API is still the authority.
- Client components use `authClient` (Better Auth) for sign-in/sign-out and revalidation.
- Never store session data in `localStorage` or a client cache keyed by user.

## 4. Data fetching pattern

| Where                               | Pattern                                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------- |
| Public reads (search, availability) | Server component fetch with `next: { revalidate }` or `no-store` as appropriate |
| Authenticated reads                 | Server component with forwarded cookie, `no-store`                              |
| Mutations                           | Client component → `fetch` with `credentials: "include"`                        |
| After mutation                      | `router.refresh()` or explicit refetch; never assume state                      |

Planned helper (`lib/api.ts`):

```ts
type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiErrorBody["error"] };

async function apiFetch<T>(path: string, init?: RequestInit): Promise<ApiResult<T>>;
```

It must: parse the envelope (`{ data }` / `{ data, pagination }`), map errors from `ERROR_CATALOG.md`,
attach `Idempotency-Key` for booking writes, and never throw raw parse errors into the UI.

## 5. Forms

- Client validation mirrors `packages/shared` schemas; the server remains authoritative.
- Submit buttons disable during the request and show progress text.
- Field errors come from `details` (Zod issues have `path`), not from message parsing.
- Idempotency key: generated once when a booking form mounts (`crypto.randomUUID()`), reused on retry,
  regenerated when the seat selection changes.
- On `401`, redirect to `/login?next=<path>`; on `403`, show a permission message, not a login redirect.

## 6. Rendering rules

- Prefer server components for anything that reads data at request time (search results, bookings).
- Use client components only for interactivity: forms, seat grid, countdown, dialogs.
- No data fetching in `useEffect` for first render; fetch on the server or in an event handler.
- Dynamic routes must handle `notFound()` for missing or foreign resources (the API returns `404`).

## 7. Environment

| Variable           | Used by          | Default                 |
| ------------------ | ---------------- | ----------------------- |
| `API_INTERNAL_URL` | server + rewrite | `http://localhost:4000` |

Only server-side code reads environment variables. Nothing secret is exposed to the browser.

## 8. Performance and quality

- No client-side data library in the MVP; the surface is small.
- Images and icons are inline SVG or CSS; no remote asset dependency.
- Route-level `loading.tsx` skeletons for search and booking pages.
- Bundle budget: keep the shared client bundle under 200 kB gzipped for the passenger flow.
- Every page has a title; metadata comes from `layout.tsx` plus per-route `metadata` exports.

## 9. Testing the web app

- Unit: validation helpers and formatting utilities (Vitest).
- Component: seat grid state transitions and error rendering (Planned).
- E2E: Playwright covers search → hold → book → cancel and the admin catalog path (T-039).
- Accessibility: keyboard-only pass plus an automated audit before launch.

## 10. Guardrails

- Do not import `@repo/db` or `prisma` anywhere in `web`.
- Do not add a second API origin or relax cookies/CORS.
- Do not duplicate Zod validation logic; import from `@repo/shared`.
- Do not hardcode fare, currency, or hold TTL in the UI; read them from API responses.
