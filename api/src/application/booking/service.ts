import { randomBytes } from "node:crypto";

import { Prisma } from "@prisma/client";
import type {
  BookingCreateInput,
  BookingDto,
  BookingListQuery,
  BookingStatus,
  HoldCreateInput,
  HoldDto,
  HoldListQuery,
  PaginationMeta,
  PassengerContact,
  SeatAvailability,
  SeatDto,
} from "@repo/shared";

import { env } from "../../infrastructure/config/env";
import { ConflictError, NotFoundError, ValidationError } from "../../platform/errors";
import * as catalogService from "../catalog/service";
import * as expiration from "./expiration";
import * as repository from "../../infrastructure/repositories/booking.repository";

type HoldRecord = Prisma.SeatHoldGetPayload<{ include: { seats: true } }>;
type BookingRecord = Prisma.BookingGetPayload<{ include: { seats: true } }>;
type SeatRecord = {
  id: string;
  seatNumber: number;
  coachCode: string;
  seatInCoach: number;
  status: "AVAILABLE" | "HELD" | "BOOKED";
  heldUntil: Date | null;
};

const toIso = (date: Date) => date.toISOString();

const pagination = (page: number, limit: number, total: number): PaginationMeta => ({
  page,
  limit,
  total,
  totalPages: total === 0 ? 0 : Math.ceil(total / limit),
});

const isUniqueConstraint = (error: unknown, fields?: string[]) => {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
    return false;
  }

  if (!fields) {
    return true;
  }

  const target = error.meta?.target;

  if (Array.isArray(target)) {
    return fields.every((field) => target.includes(field));
  }

  if (typeof target === "string") {
    return fields.every((field) => target.includes(field));
  }

  return true;
};

const toSeatDto = (seat: SeatRecord): SeatDto => ({
  id: seat.id,
  seatNumber: seat.seatNumber,
  coachCode: seat.coachCode,
  seatInCoach: seat.seatInCoach,
  status: seat.status,
  heldUntil: seat.heldUntil ? toIso(seat.heldUntil) : null,
});

const toHoldDto = (hold: HoldRecord): HoldDto => ({
  id: hold.id,
  scheduleId: hold.scheduleId,
  passengerId: hold.passengerId,
  status: hold.status,
  seatCount: hold.seatCount,
  expiresAt: toIso(hold.expiresAt),
  convertedAt: hold.convertedAt ? toIso(hold.convertedAt) : null,
  seats: hold.seats.map(toSeatDto),
  createdAt: toIso(hold.createdAt),
  updatedAt: toIso(hold.updatedAt),
});

const toBookingDto = (booking: BookingRecord): BookingDto => ({
  id: booking.id,
  reference: booking.reference,
  scheduleId: booking.scheduleId,
  passengerId: booking.passengerId,
  holdId: booking.holdId,
  status: booking.status,
  seatCount: booking.seatCount,
  totalAmount: booking.totalAmount,
  currency: booking.currency,
  contact: {
    name: booking.passengerName,
    email: booking.passengerEmail,
    ...(booking.passengerPhone ? { phone: booking.passengerPhone } : {}),
  },
  seats: booking.seats.map(toSeatDto),
  confirmedAt: booking.confirmedAt ? toIso(booking.confirmedAt) : null,
  cancelledAt: booking.cancelledAt ? toIso(booking.cancelledAt) : null,
  createdAt: toIso(booking.createdAt),
  updatedAt: toIso(booking.updatedAt),
});

const bookingReference = () => `RTE-${randomBytes(5).toString("hex").toUpperCase()}`;

const fareFor = (seatCount: number) => seatCount * env.TICKET_FARE_MINOR;

const normalizeContact = (input: BookingCreateInput): PassengerContact => {
  if (input.contact) {
    return input.contact;
  }

  if (input.passengerName && input.passengerEmail) {
    return {
      name: input.passengerName,
      email: input.passengerEmail,
      ...(input.passengerPhone ? { phone: input.passengerPhone } : {}),
    };
  }

  throw new ValidationError("Passenger contact details are required");
};

export const resolveSeatSelection = (input: {
  seatNumbers?: number[];
  seatCount?: number;
}): { seatNumbers?: number[]; seatCount: number } => {
  const seatNumbers = input.seatNumbers
    ? [...new Set(input.seatNumbers)].sort((left, right) => left - right)
    : undefined;

  if (seatNumbers && seatNumbers.length === 0) {
    throw new ValidationError("Select at least one seat");
  }

  const seatCount = seatNumbers ? seatNumbers.length : (input.seatCount ?? 1);

  if (
    input.seatNumbers &&
    input.seatCount !== undefined &&
    input.seatCount !== seatNumbers?.length
  ) {
    throw new ValidationError("seatCount must match the number of selected seats");
  }

  if (seatCount < 1 || seatCount > 100) {
    throw new ValidationError("Seat count must be between 1 and 100");
  }

  return { ...(seatNumbers ? { seatNumbers } : {}), seatCount };
};

export const canTransitionBookingStatus = (
  from: BookingStatus,
  to: BookingStatus,
  isAdmin: boolean,
): boolean => {
  if (from === to) {
    return true;
  }

  if (!isAdmin) {
    return from === "CONFIRMED" && to === "CANCELLED";
  }

  if (from === "PENDING") {
    return to === "CONFIRMED" || to === "CANCELLED" || to === "EXPIRED";
  }

  if (from === "CONFIRMED") {
    return to === "CANCELLED";
  }

  return false;
};

const buildSeatConfigs = (
  coaches: catalogService.ScheduleBookingContext["coaches"],
): repository.SeatConfig[] => {
  let seatNumber = 0;

  return coaches.flatMap((coach) =>
    Array.from({ length: coach.seatCount }, (_, index) => {
      seatNumber += 1;

      return {
        seatNumber,
        coachCode: coach.code,
        seatInCoach: index + 1,
      };
    }),
  );
};

export async function ensureSeatInventory(context: catalogService.ScheduleBookingContext) {
  const seats = buildSeatConfigs(context.coaches);

  if (seats.length === 0) {
    return;
  }

  await repository.transaction(async (tx) => {
    await repository.lockSchedule(tx, context.id);
    await repository.createSeats(tx, context.id, seats);
  });
}

const assertBookable = (context: catalogService.ScheduleBookingContext) => {
  if (context.status !== "SCHEDULED") {
    throw new ConflictError("Schedule is not open for booking");
  }

  if (!context.train.isActive || !context.route.isActive) {
    throw new ConflictError("Schedule is not open for booking");
  }

  if (context.capacity < 1) {
    throw new ConflictError("This train has no configured seats");
  }
};

export async function getSeatAvailability(scheduleId: string): Promise<SeatAvailability> {
  const context = await catalogService.getScheduleForBooking(scheduleId);
  await expiration.expireExpiredHolds();
  await ensureSeatInventory(context);

  const seats = await repository.findSeatsForSchedule(scheduleId);
  const bookedSeats = seats.filter((seat) => seat.status === "BOOKED").length;
  const heldSeats = seats.filter((seat) => seat.status === "HELD").length;
  const availableSeats = seats.filter((seat) => seat.status === "AVAILABLE").length;

  return {
    scheduleId,
    capacity: seats.length,
    bookedSeats,
    heldSeats,
    availableSeats,
    status: availableSeats > 0 ? "AVAILABLE" : "SOLD_OUT",
    updatedAt: new Date().toISOString(),
    seats: seats.map(toSeatDto),
  };
}

export async function createHold(passengerId: string, input: HoldCreateInput) {
  const selection = resolveSeatSelection(input);
  const context = await catalogService.getScheduleForBooking(input.scheduleId);

  assertBookable(context);
  await ensureSeatInventory(context);
  await expiration.expireExpiredHolds();

  if (input.idempotencyKey) {
    const existing = await repository.findHoldByIdempotencyKey(passengerId, input.idempotencyKey);

    if (existing) {
      const expired = await expiration.expireHoldIfDue(existing.id);

      if (expired || existing.status !== "ACTIVE") {
        throw new ConflictError("Idempotency key has already been used", {
          reason: "IDEMPOTENCY_CONFLICT",
        });
      }

      return { hold: toHoldDto(existing), created: false };
    }
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + env.SEAT_HOLD_TTL_SECONDS * 1000);

  try {
    const hold = await repository.transaction(async (tx) => {
      const created = await repository.createHold(tx, {
        scheduleId: input.scheduleId,
        passengerId,
        seatCount: selection.seatCount,
        expiresAt,
        ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
      });

      const allocated = await repository.allocateSeatsForHold(tx, {
        scheduleId: input.scheduleId,
        holdId: created.id,
        heldUntil: expiresAt,
        seatCount: selection.seatCount,
        ...(selection.seatNumbers ? { seatNumbers: selection.seatNumbers } : {}),
      });

      if (allocated.length !== selection.seatCount) {
        throw new ConflictError("Not enough seats are available", {
          requestedSeats: selection.seatCount,
          allocatedSeats: allocated.length,
        });
      }

      await repository.incrementScheduleSeats(tx, input.scheduleId, allocated.length);

      return repository.findHoldForUpdate(tx, created.id);
    });

    if (!hold) {
      throw new ConflictError("Seat hold could not be created");
    }

    return { hold: toHoldDto(hold), created: true };
  } catch (error) {
    if (input.idempotencyKey && isUniqueConstraint(error, ["passengerId", "idempotencyKey"])) {
      const existing = await repository.findHoldByIdempotencyKey(passengerId, input.idempotencyKey);

      if (existing && existing.status === "ACTIVE" && existing.expiresAt > new Date()) {
        return { hold: toHoldDto(existing), created: false };
      }

      throw new ConflictError("Idempotency key has already been used", {
        reason: "IDEMPOTENCY_CONFLICT",
      });
    }

    throw error;
  }
}

export async function getHold(passengerId: string, holdId: string) {
  await expiration.expireHoldIfDue(holdId);
  const hold = await repository.findHoldById(holdId);

  if (!hold || hold.passengerId !== passengerId) {
    throw new NotFoundError("Seat hold not found");
  }

  return toHoldDto(hold);
}

export async function listHolds(passengerId: string, query: HoldListQuery) {
  await expiration.expireExpiredHolds();

  const [holds, total] = await repository.listHolds({
    skip: (query.page - 1) * query.limit,
    take: query.limit,
    passengerId,
    status: query.status,
    scheduleId: query.scheduleId,
  });

  return {
    data: holds.map(toHoldDto),
    pagination: pagination(query.page, query.limit, total),
  };
}

export async function releaseHold(passengerId: string, holdId: string) {
  await expiration.expireHoldIfDue(holdId);

  await repository.transaction(async (tx) => {
    await repository.lockHold(tx, holdId);
    const hold = await repository.findHoldForUpdate(tx, holdId);

    if (!hold || hold.passengerId !== passengerId) {
      throw new NotFoundError("Seat hold not found");
    }

    if (hold.status === "CONVERTED") {
      throw new ConflictError("Seat hold has already been converted to a booking");
    }

    if (hold.status !== "ACTIVE") {
      return;
    }

    const marked = await repository.markHoldStatus(tx, holdId, "RELEASED", "ACTIVE");

    if (marked.count === 0) {
      return;
    }

    const released = await repository.releaseSeatsForHold(tx, holdId);
    await repository.decrementScheduleSeats(tx, hold.scheduleId, released.count);
  });
}

const createBookingFromHold = async (
  passengerId: string,
  input: BookingCreateInput & { holdId: string },
  contact: PassengerContact,
) => {
  await expiration.expireHoldIfDue(input.holdId);

  const preview = await repository.findHoldById(input.holdId);

  if (!preview || preview.passengerId !== passengerId) {
    throw new NotFoundError("Seat hold not found");
  }

  if (input.scheduleId && input.scheduleId !== preview.scheduleId) {
    throw new ValidationError("The hold belongs to a different schedule");
  }

  const context = await catalogService.getScheduleForBooking(preview.scheduleId);
  assertBookable(context);

  try {
    return await repository.transaction(async (tx) => {
      await repository.lockHold(tx, input.holdId);
      const hold = await repository.findHoldForUpdate(tx, input.holdId);

      if (!hold || hold.passengerId !== passengerId) {
        throw new NotFoundError("Seat hold not found");
      }

      if (hold.status === "CONVERTED") {
        const existing = await repository.findBookingByHoldIdForUpdate(tx, hold.id);

        if (existing) {
          return { booking: toBookingDto(existing), created: false };
        }

        throw new ConflictError("Seat hold has already been used");
      }

      if (hold.status !== "ACTIVE") {
        throw new ConflictError("Seat hold is no longer active", { status: hold.status });
      }

      const now = new Date();

      if (hold.expiresAt <= now) {
        throw new ConflictError("Seat hold has expired", { reason: "HOLD_EXPIRED" });
      }

      const heldSeats = hold.seats.filter((seat) => seat.status === "HELD");

      if (heldSeats.length === 0) {
        throw new ConflictError("Seat hold no longer has any seats");
      }

      const booking = await repository.createBooking(tx, {
        reference: bookingReference(),
        scheduleId: hold.scheduleId,
        passengerId,
        holdId: hold.id,
        status: "CONFIRMED",
        seatCount: heldSeats.length,
        totalAmount: fareFor(heldSeats.length),
        currency: env.TICKET_CURRENCY,
        passengerName: contact.name,
        passengerEmail: contact.email,
        ...(contact.phone ? { passengerPhone: contact.phone } : {}),
        confirmedAt: now,
        ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
      });

      const converted = await repository.convertHeldSeatsToBooking(tx, {
        scheduleId: hold.scheduleId,
        holdId: hold.id,
        bookingId: booking.id,
      });

      if (converted.length !== heldSeats.length) {
        throw new ConflictError("Seat hold is no longer valid");
      }

      const marked = await repository.markHoldStatus(tx, hold.id, "CONVERTED", "ACTIVE");

      if (marked.count === 0) {
        throw new ConflictError("Seat hold is no longer active");
      }

      const saved = await repository.findBookingForUpdate(tx, booking.id);

      return { booking: toBookingDto(saved ?? booking), created: true };
    });
  } catch (error) {
    if (input.idempotencyKey && isUniqueConstraint(error, ["passengerId", "idempotencyKey"])) {
      const existing = await repository.findBookingByIdempotencyKey(
        passengerId,
        input.idempotencyKey,
      );

      if (existing) {
        return { booking: toBookingDto(existing), created: false };
      }
    }

    throw error;
  }
};

const createDirectBooking = async (
  passengerId: string,
  input: BookingCreateInput & { scheduleId: string },
  contact: PassengerContact,
) => {
  const selection = resolveSeatSelection(input);
  const context = await catalogService.getScheduleForBooking(input.scheduleId);

  assertBookable(context);
  await ensureSeatInventory(context);
  await expiration.expireExpiredHolds();

  if (input.idempotencyKey) {
    const existing = await repository.findBookingByIdempotencyKey(
      passengerId,
      input.idempotencyKey,
    );

    if (existing) {
      return { booking: toBookingDto(existing), created: false };
    }
  }

  const now = new Date();

  try {
    return await repository.transaction(async (tx) => {
      const booking = await repository.createBooking(tx, {
        reference: bookingReference(),
        scheduleId: input.scheduleId,
        passengerId,
        status: "CONFIRMED",
        seatCount: selection.seatCount,
        totalAmount: fareFor(selection.seatCount),
        currency: env.TICKET_CURRENCY,
        passengerName: contact.name,
        passengerEmail: contact.email,
        ...(contact.phone ? { passengerPhone: contact.phone } : {}),
        confirmedAt: now,
        ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
      });

      const allocated = await repository.allocateSeatsForBooking(tx, {
        scheduleId: input.scheduleId,
        bookingId: booking.id,
        seatCount: selection.seatCount,
        ...(selection.seatNumbers ? { seatNumbers: selection.seatNumbers } : {}),
      });

      if (allocated.length !== selection.seatCount) {
        throw new ConflictError("Not enough seats are available", {
          requestedSeats: selection.seatCount,
          allocatedSeats: allocated.length,
        });
      }

      await repository.incrementScheduleSeats(tx, input.scheduleId, allocated.length);
      const saved = await repository.findBookingForUpdate(tx, booking.id);

      return { booking: toBookingDto(saved ?? booking), created: true };
    });
  } catch (error) {
    if (input.idempotencyKey && isUniqueConstraint(error, ["passengerId", "idempotencyKey"])) {
      const existing = await repository.findBookingByIdempotencyKey(
        passengerId,
        input.idempotencyKey,
      );

      if (existing) {
        return { booking: toBookingDto(existing), created: false };
      }
    }

    throw error;
  }
};

export async function createBooking(passengerId: string, input: BookingCreateInput) {
  const contact = normalizeContact(input);

  if (input.holdId) {
    return createBookingFromHold(
      passengerId,
      input as BookingCreateInput & { holdId: string },
      contact,
    );
  }

  if (input.scheduleId) {
    return createDirectBooking(
      passengerId,
      input as BookingCreateInput & { scheduleId: string },
      contact,
    );
  }

  throw new ValidationError("Provide a holdId or a scheduleId");
}

export async function listBookings(passengerId: string, query: BookingListQuery) {
  const [bookings, total] = await repository.listBookings({
    skip: (query.page - 1) * query.limit,
    take: query.limit,
    passengerId,
    status: query.status,
    scheduleId: query.scheduleId,
    reference: query.reference,
  });

  return {
    data: bookings.map(toBookingDto),
    pagination: pagination(query.page, query.limit, total),
  };
}

export async function getBooking(passengerId: string, bookingId: string) {
  const booking = await repository.findBookingById(bookingId);

  if (!booking || booking.passengerId !== passengerId) {
    throw new NotFoundError("Booking not found");
  }

  return toBookingDto(booking);
}

export async function updateBookingStatus(
  passengerId: string,
  bookingId: string,
  status: BookingStatus,
  options: { isAdmin?: boolean } = {},
) {
  const isAdmin = options.isAdmin ?? false;

  return repository.transaction(async (tx) => {
    await repository.lockBooking(tx, bookingId);
    const booking = await repository.findBookingForUpdate(tx, bookingId);

    if (!booking || (!isAdmin && booking.passengerId !== passengerId)) {
      throw new NotFoundError("Booking not found");
    }

    if (booking.status === status) {
      return toBookingDto(booking);
    }

    if (!canTransitionBookingStatus(booking.status, status, isAdmin)) {
      throw new ConflictError(`Cannot change booking status from ${booking.status} to ${status}`);
    }

    if (status === "CANCELLED" || status === "EXPIRED") {
      const released = await repository.releaseSeatsForBooking(tx, bookingId);
      await repository.decrementScheduleSeats(tx, booking.scheduleId, released.count);
    }

    const updated = await repository.updateBookingStatus(tx, bookingId, {
      status,
      ...(status === "CONFIRMED" ? { confirmedAt: new Date() } : {}),
      ...(status === "CANCELLED" || status === "EXPIRED" ? { cancelledAt: new Date() } : {}),
    });

    if (isAdmin) {
      await repository.createAuditLog(tx, {
        actorId: passengerId,
        action: "booking.status.update",
        entityType: "Booking",
        entityId: bookingId,
        metadata: {
          from: booking.status,
          to: status,
        },
      });
    }

    return toBookingDto(updated);
  });
}

export async function listAllBookings(query: BookingListQuery) {
  const [bookings, total] = await repository.listBookings({
    skip: (query.page - 1) * query.limit,
    take: query.limit,
    passengerId: query.passengerId,
    status: query.status,
    scheduleId: query.scheduleId,
    reference: query.reference,
  });

  return {
    data: bookings.map(toBookingDto),
    pagination: pagination(query.page, query.limit, total),
  };
}

export async function getAnyBooking(bookingId: string) {
  const booking = await repository.findBookingById(bookingId);

  if (!booking) {
    throw new NotFoundError("Booking not found");
  }

  return toBookingDto(booking);
}

export async function expireHoldsNow() {
  const expired = await expiration.expireExpiredHolds();
  return { expired };
}
