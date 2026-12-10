import { Prisma } from "@prisma/client";
import { prisma } from "@repo/db";
import type { BookingStatus, HoldStatus } from "@repo/shared";

export const holdWithSeats = {
  seats: {
    orderBy: { seatNumber: "asc" },
  },
} satisfies Prisma.SeatHoldInclude;

export const bookingWithSeats = {
  seats: {
    orderBy: { seatNumber: "asc" },
  },
} satisfies Prisma.BookingInclude;

export type JourneySeatRow = {
  id: string;
  scheduleId: string;
  seatNumber: number;
  coachCode: string;
  seatInCoach: number;
  status: "AVAILABLE" | "HELD" | "BOOKED";
  holdId: string | null;
  bookingId: string | null;
  heldUntil: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export function transaction<T>(callback: (tx: Prisma.TransactionClient) => Promise<T>) {
  return prisma.$transaction(callback, {
    maxWait: 10_000,
    timeout: 20_000,
  });
}

export type SeatConfig = {
  seatNumber: number;
  coachCode: string;
  seatInCoach: number;
};

export function lockSchedule(tx: Prisma.TransactionClient, scheduleId: string) {
  return tx.$queryRaw<Array<{ id: string }>>`
    SELECT "id" FROM "schedule" WHERE "id" = ${scheduleId} FOR UPDATE
  `;
}

export function findSeatsForSchedule(scheduleId: string) {
  return prisma.journeySeat.findMany({
    where: { scheduleId },
    orderBy: { seatNumber: "asc" },
  });
}

export function countSeatsForSchedule(scheduleId: string) {
  return prisma.journeySeat.groupBy({
    by: ["status"],
    where: { scheduleId },
    _count: { _all: true },
  });
}

export function createSeats(tx: Prisma.TransactionClient, scheduleId: string, seats: SeatConfig[]) {
  if (seats.length === 0) {
    return Promise.resolve({ count: 0 });
  }

  return tx.journeySeat.createMany({
    data: seats.map((seat) => ({
      scheduleId,
      seatNumber: seat.seatNumber,
      coachCode: seat.coachCode,
      seatInCoach: seat.seatInCoach,
    })),
    skipDuplicates: true,
  });
}

export function incrementScheduleSeats(
  tx: Prisma.TransactionClient,
  scheduleId: string,
  seatCount: number,
) {
  return tx.schedule.update({
    where: { id: scheduleId },
    data: { bookedSeats: { increment: seatCount } },
  });
}

export function decrementScheduleSeats(
  tx: Prisma.TransactionClient,
  scheduleId: string,
  seatCount: number,
) {
  if (seatCount <= 0) {
    return Promise.resolve(0);
  }

  return tx.$executeRaw`
    UPDATE "schedule"
    SET "bookedSeats" = GREATEST("bookedSeats" - ${seatCount}, 0),
        "updatedAt" = NOW()
    WHERE "id" = ${scheduleId}
  `;
}

export function findHoldById(id: string) {
  return prisma.seatHold.findUnique({
    where: { id },
    include: holdWithSeats,
  });
}

export function findHoldByIdempotencyKey(passengerId: string, idempotencyKey: string) {
  return prisma.seatHold.findUnique({
    where: {
      passengerId_idempotencyKey: { passengerId, idempotencyKey },
    },
    include: holdWithSeats,
  });
}

export function lockHold(tx: Prisma.TransactionClient, id: string) {
  return tx.$queryRaw<Array<{ id: string }>>`
    SELECT "id" FROM "seat_hold" WHERE "id" = ${id} FOR UPDATE
  `;
}

export function findHoldForUpdate(tx: Prisma.TransactionClient, id: string) {
  return tx.seatHold.findUnique({
    where: { id },
    include: holdWithSeats,
  });
}

export function findExpiredHoldsForUpdate(tx: Prisma.TransactionClient, now: Date) {
  return tx.$queryRaw<Array<{ id: string; scheduleId: string }>>`
    SELECT "id", "scheduleId"
    FROM "seat_hold"
    WHERE "status" = 'ACTIVE'::"HoldStatus" AND "expiresAt" <= ${now}
    ORDER BY "expiresAt" ASC
    LIMIT 500
    FOR UPDATE SKIP LOCKED
  `;
}

export function countHeldSeatsForHold(tx: Prisma.TransactionClient, holdId: string) {
  return tx.journeySeat.count({
    where: { holdId, status: "HELD" },
  });
}

export function markHoldStatus(
  tx: Prisma.TransactionClient,
  id: string,
  status: HoldStatus,
  currentStatus?: HoldStatus,
) {
  return tx.seatHold.updateMany({
    where: {
      id,
      ...(currentStatus ? { status: currentStatus } : {}),
    },
    data: {
      status,
      ...(status === "CONVERTED" ? { convertedAt: new Date() } : {}),
    },
  });
}

export function releaseSeatsForHold(tx: Prisma.TransactionClient, holdId: string) {
  return tx.journeySeat.updateMany({
    where: { holdId, status: "HELD" },
    data: {
      status: "AVAILABLE",
      holdId: null,
      bookingId: null,
      heldUntil: null,
    },
  });
}

export function releaseSeatsForBooking(tx: Prisma.TransactionClient, bookingId: string) {
  return tx.journeySeat.updateMany({
    where: { bookingId, status: "BOOKED" },
    data: {
      status: "AVAILABLE",
      holdId: null,
      bookingId: null,
      heldUntil: null,
    },
  });
}

export function createHold(
  tx: Prisma.TransactionClient,
  data: Prisma.SeatHoldUncheckedCreateInput,
) {
  return tx.seatHold.create({
    data,
    include: holdWithSeats,
  });
}

export type AllocateSeatsInput = {
  scheduleId: string;
  holdId?: string;
  bookingId?: string;
  heldUntil?: Date;
  seatCount: number;
  seatNumbers?: number[];
};

export function allocateSeatsForHold(
  tx: Prisma.TransactionClient,
  input: Required<Pick<AllocateSeatsInput, "scheduleId" | "holdId" | "heldUntil" | "seatCount">> &
    Pick<AllocateSeatsInput, "seatNumbers">,
) {
  const filter =
    input.seatNumbers && input.seatNumbers.length > 0
      ? Prisma.sql`AND "seatNumber" IN (${Prisma.join(input.seatNumbers)})`
      : Prisma.empty;

  return tx.$queryRaw<JourneySeatRow[]>`
    WITH picked AS (
      SELECT "id"
      FROM "journey_seat"
      WHERE "scheduleId" = ${input.scheduleId}
        AND "status" = 'AVAILABLE'::"SeatStatus"
        ${filter}
      ORDER BY "seatNumber"
      LIMIT ${input.seatCount}
      FOR UPDATE SKIP LOCKED
    )
    UPDATE "journey_seat" AS seat
    SET "status" = 'HELD'::"SeatStatus",
        "holdId" = ${input.holdId},
        "heldUntil" = ${input.heldUntil},
        "updatedAt" = NOW()
    FROM picked
    WHERE seat."id" = picked."id"
    RETURNING seat.*
  `;
}

export function allocateSeatsForBooking(
  tx: Prisma.TransactionClient,
  input: Required<Pick<AllocateSeatsInput, "scheduleId" | "bookingId" | "seatCount">> &
    Pick<AllocateSeatsInput, "seatNumbers">,
) {
  const filter =
    input.seatNumbers && input.seatNumbers.length > 0
      ? Prisma.sql`AND "seatNumber" IN (${Prisma.join(input.seatNumbers)})`
      : Prisma.empty;

  return tx.$queryRaw<JourneySeatRow[]>`
    WITH picked AS (
      SELECT "id"
      FROM "journey_seat"
      WHERE "scheduleId" = ${input.scheduleId}
        AND "status" = 'AVAILABLE'::"SeatStatus"
        ${filter}
      ORDER BY "seatNumber"
      LIMIT ${input.seatCount}
      FOR UPDATE SKIP LOCKED
    )
    UPDATE "journey_seat" AS seat
    SET "status" = 'BOOKED'::"SeatStatus",
        "bookingId" = ${input.bookingId},
        "heldUntil" = NULL,
        "updatedAt" = NOW()
    FROM picked
    WHERE seat."id" = picked."id"
    RETURNING seat.*
  `;
}

export function convertHeldSeatsToBooking(
  tx: Prisma.TransactionClient,
  input: { scheduleId: string; holdId: string; bookingId: string },
) {
  return tx.$queryRaw<JourneySeatRow[]>`
    UPDATE "journey_seat"
    SET "status" = 'BOOKED'::"SeatStatus",
        "bookingId" = ${input.bookingId},
        "heldUntil" = NULL,
        "updatedAt" = NOW()
    WHERE "scheduleId" = ${input.scheduleId}
      AND "holdId" = ${input.holdId}
      AND "status" = 'HELD'::"SeatStatus"
    RETURNING *
  `;
}

export function findBookingById(id: string) {
  return prisma.booking.findUnique({
    where: { id },
    include: bookingWithSeats,
  });
}

export function findBookingByHoldId(holdId: string) {
  return prisma.booking.findUnique({
    where: { holdId },
    include: bookingWithSeats,
  });
}

export function findBookingByHoldIdForUpdate(tx: Prisma.TransactionClient, holdId: string) {
  return tx.booking.findUnique({
    where: { holdId },
    include: bookingWithSeats,
  });
}

export function findBookingByIdempotencyKey(passengerId: string, idempotencyKey: string) {
  return prisma.booking.findUnique({
    where: {
      passengerId_idempotencyKey: { passengerId, idempotencyKey },
    },
    include: bookingWithSeats,
  });
}

export function lockBooking(tx: Prisma.TransactionClient, id: string) {
  return tx.$queryRaw<Array<{ id: string }>>`
    SELECT "id" FROM "booking" WHERE "id" = ${id} FOR UPDATE
  `;
}

export function findBookingForUpdate(tx: Prisma.TransactionClient, id: string) {
  return tx.booking.findUnique({
    where: { id },
    include: bookingWithSeats,
  });
}

export function createBooking(
  tx: Prisma.TransactionClient,
  data: Prisma.BookingUncheckedCreateInput,
) {
  return tx.booking.create({
    data,
    include: bookingWithSeats,
  });
}

export function updateBookingStatus(
  tx: Prisma.TransactionClient,
  id: string,
  data: { status: BookingStatus; confirmedAt?: Date; cancelledAt?: Date },
) {
  return tx.booking.update({
    where: { id },
    data,
    include: bookingWithSeats,
  });
}

export function listBookings(params: {
  skip: number;
  take: number;
  passengerId?: string;
  status?: BookingStatus;
  scheduleId?: string;
  reference?: string;
}) {
  const where: Prisma.BookingWhereInput = {
    ...(params.passengerId ? { passengerId: params.passengerId } : {}),
    ...(params.status ? { status: params.status } : {}),
    ...(params.scheduleId ? { scheduleId: params.scheduleId } : {}),
    ...(params.reference ? { reference: params.reference } : {}),
  };

  return Promise.all([
    prisma.booking.findMany({
      where,
      include: bookingWithSeats,
      orderBy: { createdAt: "desc" },
      skip: params.skip,
      take: params.take,
    }),
    prisma.booking.count({ where }),
  ]);
}

export function listHolds(params: {
  skip: number;
  take: number;
  passengerId: string;
  status?: HoldStatus;
  scheduleId?: string;
}) {
  const where: Prisma.SeatHoldWhereInput = {
    passengerId: params.passengerId,
    ...(params.status ? { status: params.status } : {}),
    ...(params.scheduleId ? { scheduleId: params.scheduleId } : {}),
  };

  return Promise.all([
    prisma.seatHold.findMany({
      where,
      include: holdWithSeats,
      orderBy: { createdAt: "desc" },
      skip: params.skip,
      take: params.take,
    }),
    prisma.seatHold.count({ where }),
  ]);
}

export function createAuditLog(tx: Prisma.TransactionClient, data: Prisma.AuditLogCreateInput) {
  return tx.auditLog.create({ data });
}
