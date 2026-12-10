import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getSeatAvailability: vi.fn(),
  createHold: vi.fn(),
  listHolds: vi.fn(),
  getHold: vi.fn(),
  releaseHold: vi.fn(),
  createBooking: vi.fn(),
  listBookings: vi.fn(),
  getBooking: vi.fn(),
  updateBookingStatus: vi.fn(),
  listAllBookings: vi.fn(),
  getAnyBooking: vi.fn(),
  updateAnyBookingStatus: vi.fn(),
  expireHoldsNow: vi.fn(),
}));

vi.mock("../../infrastructure/auth/auth", () => ({
  auth: {
    api: { getSession: mocks.getSession },
  },
}));

vi.mock("../../application/booking/service", () => ({
  getSeatAvailability: mocks.getSeatAvailability,
  createHold: mocks.createHold,
  listHolds: mocks.listHolds,
  getHold: mocks.getHold,
  releaseHold: mocks.releaseHold,
  createBooking: mocks.createBooking,
  listBookings: mocks.listBookings,
  getBooking: mocks.getBooking,
  updateBookingStatus: mocks.updateBookingStatus,
  listAllBookings: mocks.listAllBookings,
  getAnyBooking: mocks.getAnyBooking,
  updateAnyBookingStatus: mocks.updateAnyBookingStatus,
  expireHoldsNow: mocks.expireHoldsNow,
}));

import { errorHandler } from "../../api/middleware/error-handler";
import { adminBookingRouter, bookingRouter } from "./routes";

const createTestApp = () => {
  const app = express();

  app.use(express.json());
  app.use("/api/v1/bookings", bookingRouter);
  app.use("/api/v1/admin/bookings", adminBookingRouter);
  app.use(errorHandler);

  return app;
};

const session = (role: string) => ({
  user: {
    id: "user-1",
    name: "Test User",
    email: "test@example.com",
    role,
  },
  session: { id: "session-1" },
});

const booking = {
  id: "booking-1",
  reference: "RTE-ABC123",
  status: "CONFIRMED",
  seatCount: 1,
};

const pagination = { page: 1, limit: 20, total: 0, totalPages: 0 };

beforeEach(() => {
  for (const mock of Object.values(mocks)) {
    mock.mockReset();
  }
});

describe("public seat availability", () => {
  it("does not require a session", async () => {
    mocks.getSeatAvailability.mockResolvedValue({
      scheduleId: "schedule-1",
      capacity: 100,
      bookedSeats: 1,
      heldSeats: 2,
      availableSeats: 97,
      status: "AVAILABLE",
      updatedAt: new Date().toISOString(),
      seats: [],
    });

    const response = await request(createTestApp())
      .get("/api/v1/bookings/availability/schedule-1")
      .expect(200);

    expect(response.body.data.availableSeats).toBe(97);
    expect(mocks.getSeatAvailability).toHaveBeenCalledWith("schedule-1");
    expect(mocks.getSession).not.toHaveBeenCalled();
  });
});

describe("booking authorization", () => {
  it("rejects unauthenticated hold creation", async () => {
    mocks.getSession.mockResolvedValue(null);

    const response = await request(createTestApp())
      .post("/api/v1/bookings/holds")
      .send({ scheduleId: "schedule-1", seatCount: 1 })
      .expect(401);

    expect(response.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("forbids passengers from the admin booking list", async () => {
    mocks.getSession.mockResolvedValue(session("PASSENGER"));

    const response = await request(createTestApp()).get("/api/v1/admin/bookings").expect(403);

    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("allows staff to read the admin booking list", async () => {
    mocks.getSession.mockResolvedValue(session("STAFF"));
    mocks.listAllBookings.mockResolvedValue({ data: [], pagination });

    await request(createTestApp()).get("/api/v1/admin/bookings?page=2&limit=5").expect(200);

    expect(mocks.listAllBookings).toHaveBeenCalledWith({ page: 2, limit: 5 });
  });
});

describe("holds", () => {
  it("creates a hold and passes the idempotency header to the service", async () => {
    mocks.getSession.mockResolvedValue(session("PASSENGER"));
    mocks.createHold.mockResolvedValue({
      hold: { id: "hold-1", status: "ACTIVE" },
      created: true,
    });

    const response = await request(createTestApp())
      .post("/api/v1/bookings/holds")
      .set("Idempotency-Key", "hold-key-1")
      .send({ scheduleId: "schedule-1", seatCount: 2 })
      .expect(201);

    expect(response.body.data.id).toBe("hold-1");
    expect(mocks.createHold).toHaveBeenCalledWith("user-1", {
      scheduleId: "schedule-1",
      seatCount: 2,
      idempotencyKey: "hold-key-1",
    });
  });

  it("returns 200 when an idempotent hold is replayed", async () => {
    mocks.getSession.mockResolvedValue(session("PASSENGER"));
    mocks.createHold.mockResolvedValue({
      hold: { id: "hold-1", status: "ACTIVE" },
      created: false,
    });

    await request(createTestApp())
      .post("/api/v1/bookings/holds")
      .send({ scheduleId: "schedule-1", seatCount: 1 })
      .expect(200);
  });

  it("rejects an invalid idempotency header", async () => {
    mocks.getSession.mockResolvedValue(session("PASSENGER"));
    const response = await request(createTestApp())
      .post("/api/v1/bookings/holds")
      .set("Idempotency-Key", "x".repeat(129))
      .send({ scheduleId: "schedule-1" })
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(mocks.createHold).not.toHaveBeenCalled();
  });

  it("releases a hold", async () => {
    mocks.getSession.mockResolvedValue(session("PASSENGER"));
    mocks.releaseHold.mockResolvedValue(undefined);

    await request(createTestApp()).delete("/api/v1/bookings/holds/hold-1").expect(204);

    expect(mocks.releaseHold).toHaveBeenCalledWith("user-1", "hold-1");
  });
});

describe("bookings", () => {
  it("creates a direct booking from validated input", async () => {
    mocks.getSession.mockResolvedValue(session("PASSENGER"));
    mocks.createBooking.mockResolvedValue({ booking, created: true });

    const response = await request(createTestApp())
      .post("/api/v1/bookings")
      .send({
        scheduleId: "schedule-1",
        seatCount: 1,
        passengerName: " Alice Passenger ",
        passengerEmail: "ALICE@example.com",
      })
      .expect(201);

    expect(response.body.data).toEqual(booking);
    expect(mocks.createBooking).toHaveBeenCalledWith(
      "user-1",
      expect.objectContaining({
        scheduleId: "schedule-1",
        seatCount: 1,
        passengerName: "Alice Passenger",
        passengerEmail: "alice@example.com",
      }),
    );
  });

  it("rejects a booking without contact details", async () => {
    mocks.getSession.mockResolvedValue(session("PASSENGER"));
    const response = await request(createTestApp())
      .post("/api/v1/bookings")
      .send({ scheduleId: "schedule-1" })
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(mocks.createBooking).not.toHaveBeenCalled();
  });

  it("lists the passenger's own bookings with pagination", async () => {
    mocks.getSession.mockResolvedValue(session("PASSENGER"));
    mocks.listBookings.mockResolvedValue({ data: [], pagination });

    await request(createTestApp())
      .get("/api/v1/bookings?status=CONFIRMED&page=2&limit=5")
      .expect(200);

    expect(mocks.listBookings).toHaveBeenCalledWith("user-1", {
      status: "CONFIRMED",
      page: 2,
      limit: 5,
    });
  });

  it("updates a booking status", async () => {
    mocks.getSession.mockResolvedValue(session("PASSENGER"));
    mocks.updateBookingStatus.mockResolvedValue({ ...booking, status: "CANCELLED" });

    const response = await request(createTestApp())
      .patch("/api/v1/bookings/booking-1/status")
      .send({ status: "CANCELLED" })
      .expect(200);

    expect(response.body.data.status).toBe("CANCELLED");
    expect(mocks.updateBookingStatus).toHaveBeenCalledWith("user-1", "booking-1", "CANCELLED");
  });

  it("rejects an unsupported booking status", async () => {
    mocks.getSession.mockResolvedValue(session("PASSENGER"));

    await request(createTestApp())
      .patch("/api/v1/bookings/booking-1/status")
      .send({ status: "REFUNDED" })
      .expect(400);

    expect(mocks.updateBookingStatus).not.toHaveBeenCalled();
  });
});

describe("admin booking operations", () => {
  it("lets an admin update a booking status", async () => {
    mocks.getSession.mockResolvedValue(session("ADMIN"));
    mocks.updateBookingStatus.mockResolvedValue({ ...booking, status: "CANCELLED" });

    await request(createTestApp())
      .patch("/api/v1/admin/bookings/booking-1/status")
      .send({ status: "CANCELLED" })
      .expect(200);

    expect(mocks.updateBookingStatus).toHaveBeenCalledWith("user-1", "booking-1", "CANCELLED", {
      isAdmin: true,
    });
  });

  it("lets an admin release expired holds", async () => {
    mocks.getSession.mockResolvedValue(session("ADMIN"));
    mocks.expireHoldsNow.mockResolvedValue({ expired: 2 });

    const response = await request(createTestApp())
      .post("/api/v1/admin/bookings/expire-holds")
      .expect(200);

    expect(response.body.data.expired).toBe(2);
  });
});
