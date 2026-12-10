# Personas and Jobs

Three roles exist in the product and one more in development. Roles are enforced by the API; personas
explain _why_ each role needs what it needs.

## P1 — Passenger (primary)

| Attribute      | Detail                                                                |
| -------------- | --------------------------------------------------------------------- |
| Role           | `PASSENGER` (default for every new account)                           |
| Context        | Booking on a phone, often on the move, sometimes on poor connectivity |
| Frequency      | Occasional: a few trips per month at most                             |
| Technical ease | Low; expects the flow to guide them                                   |
| Trust need     | High: a seat must not disappear after selection                       |

**Jobs to be done**

1. "Show me trains from my station to my destination on this date."
2. "Tell me honestly whether I can still get a seat."
3. "Hold my seat while I enter my details."
4. "Confirm my booking and give me something I can show or quote."
5. "Let me cancel if my plans change."

**Pain points to design against**

- Availability that changes without explanation → show hold countdown and refresh on conflict.
- Re-entering details after a timeout → keep the hold visible and offer a clear restart.
- Not knowing whether the booking worked → confirmation with reference, plus My bookings.

**Success signals**: completes a booking without support contact; never sees a double charge or a
seat taken after confirmation.

## P2 — Admin (catalog owner)

| Attribute      | Detail                                             |
| -------------- | -------------------------------------------------- |
| Role           | `ADMIN`                                            |
| Context        | Desktop, back office, planned schedule publication |
| Frequency      | Daily during schedule setup                        |
| Technical ease | Medium; understands stations, routes, coaches      |
| Trust need     | High: mistakes propagate to every future booking   |

**Jobs to be done**

1. "Add a station with the right code and timezone."
2. "Configure a train's coaches so capacity is correct."
3. "Build a route with ordered stops and realistic timings."
4. "Publish a schedule and verify it appears in search."
5. "Find a booking by reference and correct its status if needed."

**Pain points to design against**

- Silent validation failures on stop offsets → surface the exact stop and field.
- Deleting a station that a route uses → explain the dependency, do not dump a Prisma error.
- Unclear audit trail → show who changed what and when.

**Success signals**: a new schedule is searchable within minutes of creation; every mutation appears
in the audit log.

## P3 — Staff (read-only operations)

| Attribute      | Detail                                             |
| -------------- | -------------------------------------------------- |
| Role           | `STAFF`                                            |
| Context        | Station counter or support desk, passenger waiting |
| Frequency      | Continuous during shifts                           |
| Technical ease | Medium                                             |
| Trust need     | High: must not accidentally change a booking       |

**Jobs to be done**

1. "Look up this booking reference and tell the passenger its status."
2. "Check which seats and which train are on this booking."
3. "Confirm whether a schedule is still running."

**Constraints**

- Read-only by policy: staff can list and read bookings, but status changes are Admin-only.
- Must never see another passenger's session or credentials.
- Needs fast lookup by reference, not a long browse.

**Success signals**: answer a passenger query in under a minute without escalating.

## P4 — Developer/maintainer (internal)

| Attribute    | Detail                                                       |
| ------------ | ------------------------------------------------------------ |
| Context      | Builds features, reviews changes, runs releases              |
| Needs        | Contracts, invariants, test expectations, decision register  |
| Primary docs | `AGENTS.md`, `docs/README.md`, `docs/api/`, `docs/database/` |

**Jobs**: change a rule without breaking concurrency; add an endpoint without inventing an envelope;
ship a migration without downtime.

## Anti-personas (not designing for)

- Resellers buying in bulk (no bulk purchase, no hold extension).
- Travel agencies needing multi-passenger itineraries.
- Operators needing their own white-label admin.
- Developers wanting direct database access from the web tier.

## Role-to-surface map

| Surface                 | Passenger  | Staff | Admin        |
| ----------------------- | ---------- | ----- | ------------ |
| Search and results      | ✅         | ✅    | ✅           |
| Seat selection and hold | ✅         | —     | —            |
| Own bookings            | ✅         | —     | —            |
| All bookings (read)     | —          | ✅    | ✅           |
| Booking status change   | own cancel | —     | ✅           |
| Catalog management      | —          | —     | ✅           |
| User role management    | —          | —     | ✅           |
| Audit log               | —          | —     | ✅ (planned) |
