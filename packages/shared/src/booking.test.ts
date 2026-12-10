import { describe, expect, it } from "vitest";

import {
  bookingCreateSchema,
  bookingListQuerySchema,
  bookingStatusUpdateSchema,
  holdCreateSchema,
  passengerContactSchema,
} from "./booking";

describe("holdCreateSchema", () => {
  it("accepts a count-based hold", () => {
    expect(holdCreateSchema.parse({ scheduleId: "schedule-1", seatCount: 2 })).toMatchObject({
      scheduleId: "schedule-1",
      seatCount: 2,
    });
  });

  it("accepts explicit unique seat numbers", () => {
    expect(
      holdCreateSchema.parse({
        scheduleId: "schedule-1",
        seatNumbers: [3, 1, 2],
      }).seatNumbers,
    ).toEqual([3, 1, 2]);
  });

  it("rejects duplicate or empty seat selections", () => {
    expect(
      holdCreateSchema.safeParse({
        scheduleId: "schedule-1",
        seatNumbers: [1, 1],
      }).success,
    ).toBe(false);

    expect(holdCreateSchema.safeParse({ scheduleId: "schedule-1", seatNumbers: [] }).success).toBe(
      false,
    );
  });

  it("rejects a mismatched seat count", () => {
    expect(
      holdCreateSchema.safeParse({
        scheduleId: "schedule-1",
        seatCount: 3,
        seatNumbers: [1, 2],
      }).success,
    ).toBe(false);
  });
});

describe("bookingCreateSchema", () => {
  const contact = { name: "Alice Passenger", email: "alice@example.com" };

  it("accepts a hold-based booking with a contact object", () => {
    expect(
      bookingCreateSchema.parse({
        holdId: "hold-1",
        contact,
      }),
    ).toMatchObject({ holdId: "hold-1", contact });
  });

  it("accepts a direct booking with flat passenger fields", () => {
    const result = bookingCreateSchema.parse({
      scheduleId: "schedule-1",
      seatCount: 2,
      passengerName: "Alice Passenger",
      passengerEmail: "ALICE@example.com",
    });

    expect(result.passengerEmail).toBe("alice@example.com");
  });

  it("requires either a hold or a schedule", () => {
    expect(bookingCreateSchema.safeParse({ contact }).success).toBe(false);
  });

  it("requires passenger contact details", () => {
    expect(bookingCreateSchema.safeParse({ scheduleId: "schedule-1" }).success).toBe(false);
  });

  it("rejects a malformed phone number", () => {
    expect(
      passengerContactSchema.safeParse({
        name: "Alice",
        email: "alice@example.com",
        phone: "call-me",
      }).success,
    ).toBe(false);
  });
});

describe("booking status and list contracts", () => {
  it("accepts the supported booking statuses", () => {
    expect(bookingStatusUpdateSchema.parse({ status: "CANCELLED" }).status).toBe("CANCELLED");
    expect(bookingStatusUpdateSchema.safeParse({ status: "REFUNDED" }).success).toBe(false);
  });

  it("applies pagination defaults and parses filters", () => {
    expect(bookingListQuerySchema.parse({ status: "CONFIRMED" })).toMatchObject({
      page: 1,
      limit: 20,
      status: "CONFIRMED",
    });
  });
});
