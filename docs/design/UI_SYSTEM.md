# UI System

Status: visual foundation **Implemented** (Tailwind CSS v4, dark theme); the component set beyond
auth screens is **Planned**.

## 1. Direction

A calm, high-contrast dark interface: deep slate background, one accent colour, generous spacing, and
explicit state labels. Railway products carry dense information, so hierarchy matters more than
decoration. No gradients, no glassmorphism, no drop shadows beyond a subtle border.

## 2. Design tokens

Tokens live as Tailwind utility classes today. If the set grows, promote them to CSS variables in
`web/src/app/globals.css`.

| Token         | Value                               | Usage                              |
| ------------- | ----------------------------------- | ---------------------------------- |
| Background    | `bg-slate-950`                      | Page canvas                        |
| Surface       | `bg-slate-900/60`                   | Cards, panels                      |
| Border        | `border-slate-800`                  | Default dividers and card edges    |
| Border strong | `border-slate-700`                  | Interactive controls at rest       |
| Text primary  | `text-slate-100`                    | Headings and body                  |
| Text muted    | `text-slate-400`                    | Secondary copy, metadata           |
| Text faint    | `text-slate-500`                    | Labels, timestamps                 |
| Accent        | `bg-sky-500` / `text-sky-300`       | Primary action, focus, links       |
| Accent hover  | `bg-sky-400`                        | Primary hover                      |
| Danger        | `text-rose-400` / `border-rose-500` | Destructive action, errors         |
| Success       | `text-emerald-400`                  | Confirmation, available seats      |
| Warning       | `text-amber-400`                    | Hold expiring, sold-out edge cases |

The base page is `min-h-screen bg-slate-950 text-slate-100 antialiased` with `color-scheme: dark`.

## 3. Typography

| Role    | Classes                                                       |
| ------- | ------------------------------------------------------------- |
| Display | `text-4xl sm:text-6xl font-semibold tracking-tight`           |
| H1      | `text-3xl font-semibold tracking-tight`                       |
| H2      | `text-xl font-semibold`                                       |
| Body    | `text-base text-slate-300` / `text-slate-400` for secondary   |
| Small   | `text-sm`                                                     |
| Eyebrow | `text-xs uppercase tracking-wide text-slate-500`              |
| Brand   | `text-sm font-medium uppercase tracking-[0.3em] text-sky-400` |

System font stack only; no webfont loading in the MVP.

## 4. Spacing and layout

- Page container: `mx-auto max-w-3xl px-6 py-12` for reading layouts, `max-w-6xl` for tables and grids.
- Vertical rhythm: `gap-6` between sections, `gap-3` inside button groups, `space-y-2` in forms.
- Cards: `rounded-2xl border border-slate-800 bg-slate-900/60 p-6`.
- Interactive pill: `rounded-full px-5 py-2 text-sm font-medium`.
- Full-height hero: `min-h-[calc(100vh-4.5rem)]` (header is 4.5 rem).

Responsive rule: single column below `sm`, two columns for form/detail pairs at `sm` and up. Tables
switch to stacked cards under `md`.

## 5. Component inventory (target)

| Component        | Purpose                                                   | State       |
| ---------------- | --------------------------------------------------------- | ----------- |
| `SiteHeader`     | Brand, nav, session-aware links                           | Implemented |
| `Button`         | `primary` / `secondary` / `danger` / `ghost` variants     | Planned     |
| `Field`          | Label + input + hint + error, wired by `aria-describedby` | Planned     |
| `Card`           | Surface container with optional header/footer             | Planned     |
| `Alert`          | `error` / `warning` / `success` / `info` banner           | Planned     |
| `EmptyState`     | Icon, explanation, primary action                         | Planned     |
| `Skeleton`       | List and card placeholders                                | Planned     |
| `Badge`          | Status chips for booking and seat states                  | Planned     |
| `JourneyCard`    | Search result summary                                     | Planned     |
| `SeatGrid`       | Coach-grouped seat picker with legend                     | Planned     |
| `HoldCountdown`  | Remaining hold time with urgent state                     | Planned     |
| `BookingSummary` | Reference, journey, seats, total                          | Planned     |
| `Pagination`     | Page controls bound to `pagination` meta                  | Planned     |
| `DataTable`      | Admin list with sort/filter affordances                   | Planned     |
| `ConfirmDialog`  | Destructive confirmation with consequence text            | Planned     |

## 6. State conventions

| State    | Visual                                                                                                                                       |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Default  | `border-slate-700 text-slate-200`                                                                                                            |
| Hover    | `hover:border-sky-400 hover:text-sky-300`                                                                                                    |
| Focus    | `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950` |
| Disabled | `disabled:opacity-50 disabled:cursor-not-allowed`                                                                                            |
| Busy     | Disabled + spinner + progress text ("Booking…")                                                                                              |
| Error    | `border-rose-500 text-rose-400` plus an inline message                                                                                       |
| Selected | `border-sky-400 bg-sky-500/10 text-sky-200`                                                                                                  |

## 7. Seat state language

Seats must be distinguishable without colour:

| Seat state | Label       | Treatment                                         |
| ---------- | ----------- | ------------------------------------------------- |
| Available  | "Available" | Outlined, seat number, hover accent               |
| Selected   | "Selected"  | Filled accent + check icon + bold number          |
| Held       | "On hold"   | Muted fill, diagonal pattern, not interactive     |
| Booked     | "Booked"    | Muted fill, strikethrough number, `aria-disabled` |

Legend is always visible above the grid, in the same order as the states.

## 8. Accessibility baseline

- Every input has a visible `<label>`; errors use `aria-invalid` and `aria-describedby`.
- Focus is never trapped except in a modal; modals restore focus on close.
- Colour is a reinforcement, never the only signal (seat states, availability, status badges).
- Live regions announce: booking success, hold expiry, seat conflict, and rate limiting.
- Minimum tap target 44×44 px; seat cells at least 36×36 px with spacing.
- Motion is limited to opacity/translate transitions under 200 ms; respect `prefers-reduced-motion`.

## 9. Content tone

- Verb-first actions: "Book this journey", "Release seats", "Publish schedule".
- Errors state the cause and the next step: "Those seats were just taken. Pick from the refreshed map."
- Never expose internal codes to users; map `code` values to human copy in the client.
- Time zones: always show the station's local time with an explicit zone label when it differs from
  the browser's.

## 10. What not to add

- No component library dependency without an architecture decision.
- No inline style objects for colours; use Tailwind classes or CSS variables.
- No light theme until dark mode is finished and reviewed.
- No icon-only buttons without an accessible name.
