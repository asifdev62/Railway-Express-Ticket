import type { PrismaClient } from "@prisma/client";
import type * as bookingExpirationModule from "../src/application/booking/expiration";
import type * as bookingServiceModule from "../src/application/booking/service";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const hasDatabase = Boolean(testDatabaseUrl);

if (testDatabaseUrl) {
  process.env.DATABASE_URL = testDatabaseUrl;
}

describe.skipIf(!hasDatabase)("booking with PostgreSQL", () => {
  let prisma: PrismaClient;
  let bookingService: typeof bookingServiceModule;
  let expiration: typeof bookingExpirationModule;

  const suffix = Date.now().toString(36);
  const userIds: string[] = [];
  const scheduleIds: string[] = [];
  let routeId = "";
  let originStationId = "";
  let destinationStationId = "";
  let journeyCounter = 0;

  const contact = (name: string, email: string) => ({ name, email });

  const createUser = async (label: string) => {
    const id = `booking-user-${suffix}-${label}`;
    userIds.push(id);

    await prisma.user.create({
      data: {
        id,
        name: `Booking Test ${label}`,
        email: `${id}@example.com`,
        emailVerified: true,
      },
    });

    return id;
  };

  const createJourney = async (capacity: number) => {
    journeyCounter += 1;
    const code = `BK-${suffix}-${journeyCounter}`;

    const train = await prisma.train.create({
      data: {
        code,
        name: `Booking Train ${journeyCounter}`,
        coaches: {
          create: [
            {
              code: "A1",
              seatCount: capacity,
              position: 0,
            },
          ],
        },
      },
    });

    const schedule = await prisma.schedule.create({
      data: {
        trainId: train.id,
        routeId,
        serviceDate: new Date("2026-12-20T00:00:00.000Z"),
        departureAt: new Date(
          `2026-12-20T${String(6 + journeyCounter).padStart(2, "0")}:00:00.000Z`,
        ),
        status: "SCHEDULED",
      },
    });

    scheduleIds.push(schedule.id);
    return schedule.id;
  };

  beforeAll(async () => {
    process.env.SEAT_HOLD_TTL_SECONDS = "600";
    process.env.TICKET_FARE_MINOR = "50000";
    process.env.TICKET_CURRENCY = "INR";

    const db = await import("@repo/db");
    prisma = db.prisma;
    bookingService = await import("../src/application/booking/service");
    expiration = await import("../src/application/booking/expiration");

    const origin = await prisma.station.create({
      data: {
        code: `O${suffix}`.toUpperCase().slice(0, 8),
        name: "Booking Origin",
        city: "Origin City",
        timezone: "UTC",
      },
    });

    const destination = await prisma.station.create({
      data: {
        code: `D${suffix}`.toUpperCase().slice(0, 8),
        name: "Booking Destination",
        city: "Destination City",
        timezone: "UTC",
      },
    });

    originStationId = origin.id;
    destinationStationId = destination.id;

    const route = await prisma.route.create({
      data: {
        code: `R-${suffix}`.toUpperCase(),
        name: "Booking Route",
        stops: {
          create: [
            {
              stationId: origin.id,
              sequence: 0,
              arrivalOffsetMinutes: 0,
              departureOffsetMinutes: 0,
            },
            {
              stationId: destination.id,
              sequence: 1,
              arrivalOffsetMinutes: 120,
              departureOffsetMinutes: 120,
            },
          ],
        },
      },
    });

    routeId = route.id;
  });

  afterAll(async () => {
    if (!prisma) {
      return;
    }

    if (scheduleIds.length > 0) {
      await prisma.journeySeat.deleteMany({ where: { scheduleId: { in: scheduleIds } } });
      await prisma.booking.deleteMany({ where: { scheduleId: { in: scheduleIds } } });
      await prisma.seatHold.deleteMany({ where: { scheduleId: { in: scheduleIds } } });
      await prisma.schedule.deleteMany({ where: { id: { in: scheduleIds } } });
    }

    if (routeId) {
      await prisma.route.delete({ where: { id: routeId } }).catch(() => undefined);
    }

    if (originStationId) {
      await prisma.station.delete({ where: { id: originStationId } }).catch(() => undefined);
    }

    if (destinationStationId) {
      await prisma.station.delete({ where: { id: destinationStationId } }).catch(() => undefined);
    }

    if (userIds.length > 0) {
      await prisma.auditLog
        .deleteMany({ where: { actorId: { in: userIds } } })
        .catch(() => undefined);
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }

    await prisma.$disconnect();
  });

  it("creates a hold, exposes availability, and converts it into a booking", async () => {
    const passengerId = await createUser("flow");
    const scheduleId = await createJourney(2);

    const initial = await bookingService.getSeatAvailability(scheduleId);
    expect(initial).toMatchObject({
      capacity: 2,
      availableSeats: 2,
      bookedSeats: 0,
      heldSeats: 0,
      status: "AVAILABLE",
    });

    const holdResult = await bookingService.createHold(passengerId, {
      scheduleId,
      seatCount: 1,
      idempotencyKey: `hold-${suffix}-flow`,
    });

    expect(holdResult.created).toBe(true);
    expect(holdResult.hold).toMatchObject({
      scheduleId,
      status: "ACTIVE",
      seatCount: 1,
    });
    expect(holdResult.hold.seats).toHaveLength(1);

    const held = await bookingService.getSeatAvailability(scheduleId);
    expect(held).toMatchObject({ availableSeats: 1, heldSeats: 1, bookedSeats: 0 });

    const bookingResult = await bookingService.createBooking(passengerId, {
      holdId: holdResult.hold.id,
      contact: contact("Flow Passenger", "flow@example.com"),
      idempotencyKey: `booking-${suffix}-flow`,
    });

    expect(bookingResult.created).toBe(true);
    expect(bookingResult.booking).toMatchObject({
      scheduleId,
      status: "CONFIRMED",
      seatCount: 1,
      totalAmount: 50_000,
      currency: "INR",
    });
    expect(bookingResult.booking.seats[0]?.status).toBe("BOOKED");

    const booked = await bookingService.getSeatAvailability(scheduleId);
    expect(booked).toMatchObject({ availableSeats: 1, heldSeats: 0, bookedSeats: 1 });

    const hold = await bookingService.getHold(passengerId, holdResult.hold.id);
    expect(hold.status).toBe("CONVERTED");

    const list = await bookingService.listBookings(passengerId, { page: 1, limit: 20 });
    expect(list.pagination.total).toBe(1);
    expect(list.data[0]?.id).toBe(bookingResult.booking.id);

    await expect(
      bookingService.getBooking("another-user", bookingResult.booking.id),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it("is idempotent for hold and booking creation", async () => {
    const passengerId = await createUser("idempotent");
    const scheduleId = await createJourney(2);
    const holdKey = `hold-${suffix}-idempotent`;
    const bookingKey = `booking-${suffix}-idempotent`;

    const firstHold = await bookingService.createHold(passengerId, {
      scheduleId,
      seatCount: 1,
      idempotencyKey: holdKey,
    });
    const secondHold = await bookingService.createHold(passengerId, {
      scheduleId,
      seatCount: 1,
      idempotencyKey: holdKey,
    });

    expect(secondHold.created).toBe(false);
    expect(secondHold.hold.id).toBe(firstHold.hold.id);

    const firstBooking = await bookingService.createBooking(passengerId, {
      holdId: firstHold.hold.id,
      contact: contact("Idempotent Passenger", "idempotent@example.com"),
      idempotencyKey: bookingKey,
    });
    const secondBooking = await bookingService.createBooking(passengerId, {
      holdId: firstHold.hold.id,
      contact: contact("Idempotent Passenger", "idempotent@example.com"),
      idempotencyKey: bookingKey,
    });

    expect(secondBooking.created).toBe(false);
    expect(secondBooking.booking.id).toBe(firstBooking.booking.id);
    expect(await prisma.seatHold.count({ where: { idempotencyKey: holdKey } })).toBe(1);
    expect(await prisma.booking.count({ where: { idempotencyKey: bookingKey } })).toBe(1);
  });

  it("expires a hold and releases its seats", async () => {
    const passengerId = await createUser("expiry");
    const scheduleId = await createJourney(1);

    const hold = await bookingService.createHold(passengerId, {
      scheduleId,
      seatCount: 1,
      idempotencyKey: `hold-${suffix}-expiry`,
    });

    await prisma.seatHold.update({
      where: { id: hold.hold.id },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });

    const expired = await expiration.expireExpiredHolds();
    expect(expired).toBeGreaterThanOrEqual(1);

    const availability = await bookingService.getSeatAvailability(scheduleId);
    expect(availability).toMatchObject({
      capacity: 1,
      availableSeats: 1,
      heldSeats: 0,
      bookedSeats: 0,
    });

    await expect(
      bookingService.createBooking(passengerId, {
        holdId: hold.hold.id,
        contact: contact("Expired Passenger", "expired@example.com"),
      }),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it("never oversells the last seat under concurrent bookings", async () => {
    const firstPassenger = await createUser("race-a");
    const secondPassenger = await createUser("race-b");
    const scheduleId = await createJourney(1);

    const results = await Promise.allSettled([
      bookingService.createBooking(firstPassenger, {
        scheduleId,
        seatCount: 1,
        contact: contact("Race A", "race-a@example.com"),
      }),
      bookingService.createBooking(secondPassenger, {
        scheduleId,
        seatCount: 1,
        contact: contact("Race B", "race-b@example.com"),
      }),
    ]);

    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);

    const availability = await bookingService.getSeatAvailability(scheduleId);
    expect(availability).toMatchObject({
      capacity: 1,
      availableSeats: 0,
      bookedSeats: 1,
      status: "SOLD_OUT",
    });
    expect(await prisma.journeySeat.count({ where: { scheduleId, status: "BOOKED" } })).toBe(1);
  });

  it("cancels a booking and returns its seats to inventory", async () => {
    const passengerId = await createUser("cancel");
    const scheduleId = await createJourney(1);

    const created = await bookingService.createBooking(passengerId, {
      scheduleId,
      seatCount: 1,
      contact: contact("Cancel Passenger", "cancel@example.com"),
    });

    const cancelled = await bookingService.updateBookingStatus(
      passengerId,
      created.booking.id,
      "CANCELLED",
    );
    expect(cancelled.status).toBe("CANCELLED");
    expect(cancelled.cancelledAt).not.toBeNull();

    const repeated = await bookingService.updateBookingStatus(
      passengerId,
      created.booking.id,
      "CANCELLED",
    );
    expect(repeated.status).toBe("CANCELLED");

    const availability = await bookingService.getSeatAvailability(scheduleId);
    expect(availability).toMatchObject({
      capacity: 1,
      availableSeats: 1,
      bookedSeats: 0,
      status: "AVAILABLE",
    });
  });

  it("honours explicit seat numbers and rejects a held seat", async () => {
    const firstPassenger = await createUser("seat-a");
    const secondPassenger = await createUser("seat-b");
    const scheduleId = await createJourney(2);

    const first = await bookingService.createHold(firstPassenger, {
      scheduleId,
      seatNumbers: [2],
    });
    expect(first.hold.seats[0]?.seatNumber).toBe(2);

    await expect(
      bookingService.createHold(secondPassenger, {
        scheduleId,
        seatNumbers: [2],
      }),
    ).rejects.toMatchObject({ statusCode: 409 });
  });
});
