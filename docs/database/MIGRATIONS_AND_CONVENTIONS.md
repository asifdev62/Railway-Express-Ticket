# Migrations and Database Conventions

Status: **Implemented** workflow. Rules apply to every schema change.

## 1. Version pinning

- Prisma CLI and `@prisma/client` must stay on the **same exact version** (currently Prisma 6).
- Do not bump either package in a feature pull request; version changes are their own change with a
  regeneration step and a full test run.
- `pnpm db:generate` must be run after any schema edit; CI regenerates before typecheck.

## 2. Workflow

```bash
# 1. edit packages/db/prisma/schema.prisma
pnpm db:generate                       # regenerate the client
pnpm --filter @repo/db migrate dev --name <snake_case_name>
pnpm typecheck && pnpm test            # client + contract + integration
```

Production uses `prisma migrate deploy` (never `migrate dev`). `db:push` is for throwaway local
experiments only and must never be part of a release.

| Command          | Environment | Behaviour                               |
| ---------------- | ----------- | --------------------------------------- |
| `db:generate`    | any         | Regenerate the client                   |
| `db:migrate`     | local       | Create + apply a named migration        |
| `migrate deploy` | CI/prod     | Apply pending migrations, fail if drift |
| `db:push`        | local only  | Sync schema without a migration file    |
| `db:studio`      | local       | Browse data                             |

## 3. Naming

| Item           | Convention                             | Example                              |
| -------------- | -------------------------------------- | ------------------------------------ |
| Table          | `snake_case`, singular, `@@map`        | `route_stop`, `seat_hold`            |
| Column         | Prisma `camelCase`, DB `camelCase`     | `departureOffsetMinutes`             |
| Relation field | camelCase, plural for lists            | `stops`, `coaches`                   |
| Enum type      | `PascalCase`, values upper snake       | `BookingStatus.CONFIRMED`            |
| Index          | Prisma-generated or explicit `@@index` | `@@unique([scheduleId, seatNumber])` |
| Migration name | snake_case, verb + noun                | `add_seat_hold_expiry_index`         |

Deviations in existing tables (`user`, `session`, `account`, `verification`) come from Better Auth and
are mapped with `@@map`.

## 4. Column rules

- Timestamps: `DateTime` for instants (UTC), `DateTime @db.Date` for calendar dates only
  (`schedule.serviceDate`).
- Money: `Int` minor units + a `String` ISO 4217 currency. No `Float`, no `Decimal` for fares.
- IDs: `String @id @default(cuid())` for domain tables; Better Auth supplies its own `id` strings.
- Booleans: `isActive` style with an explicit default, never nullable.
- Enums: Postgres enums for state machines; `String` only where an external system owns the values
  (`user.role`).
- Nullable columns must be justified — prefer a default when "unknown" is not a real state.

## 5. Changing an existing table

Additive-first, two-release pattern:

1. **Add** the new nullable column/table, backfill, keep writing both representations if needed.
2. **Switch** reads to the new field, keep writes dual for one release.
3. **Drop** the old column in a later migration, after a restore rehearsal.

Never combine a destructive change with a feature in one release. Renames are add + backfill + drop,
not `RENAME COLUMN` on a live table.

## 6. Adding an enum value

1. Add the value to the Prisma enum.
2. Update the matching Zod enum in `packages/shared` (they are separate sources of truth).
3. Update `docs/database/DATABASE_DESIGN.md` and `docs/api/ENDPOINT_REFERENCE.md`.
4. Check every switch over the enum in services and controllers.
5. Add a unit test that the new value is accepted by the schema.

Postgres allows adding enum values without a table rewrite, but **removing** values requires a new
type and a migration of dependent columns. Treat removals as a major change.

## 7. Indexes

- Add an index when a query has a documented access pattern (search by date, list by owner, expiry
  sweep). Do not add speculative indexes.
- Composite order matters: `(scheduleId, status)` serves filtering by schedule then status.
- Every new unique constraint must be reflected in the API: a `P2002` needs a `409` mapping with a
  human message.

## 8. Seed and test data

- No production data is ever copied to a test database.
- Local seeds create stations, one train with coaches, one route, and a future schedule; they are
  safe to re-run (upsert by code).
- Integration tests build their own fixture graph and clean up in FK-safe order.

## 9. Review checklist for schema changes

- [ ] Migration is additive or split into the two-release pattern.
- [ ] `pnpm db:generate` committed result is clean (client is not committed, schema is).
- [ ] Unique/foreign-key behaviour chosen deliberately (`Restrict` vs `Cascade` vs `SetNull`).
- [ ] New indexes match a real query in a repository function.
- [ ] Zod contracts updated, or the change is server-internal.
- [ ] `DATABASE_DESIGN.md`, `SEAT_INVENTORY.md`, or `ENDPOINT_REFERENCE.md` updated if affected.
- [ ] Integration test covers the new constraint.
