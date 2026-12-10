import { describe, expect, it } from "vitest";

import { canTransitionBookingStatus, resolveSeatSelection } from "./service";

describe("resolveSeatSelection", () => {
  it("uses the number of explicitly selected seats", () => {
    expect(resolveSeatSelection({ seatNumbers: [3, 1, 2] })).toEqual({
      seatNumbers: [1, 2, 3],
      seatCount: 3,
    });
  });

  it("defaults to one seat when no selection is provided", () => {
    expect(resolveSeatSelection({})).toEqual({ seatCount: 1 });
  });

  it("rejects a mismatched count", () => {
    expect(() => resolveSeatSelection({ seatNumbers: [1, 2], seatCount: 3 })).toThrow(/seatCount/);
  });

  it("rejects an empty explicit selection", () => {
    expect(() => resolveSeatSelection({ seatNumbers: [] })).toThrow(/at least one seat/);
  });
});

describe("canTransitionBookingStatus", () => {
  it("lets a passenger cancel a confirmed booking", () => {
    expect(canTransitionBookingStatus("CONFIRMED", "CANCELLED", false)).toBe(true);
  });

  it("does not let a passenger confirm or expire a booking", () => {
    expect(canTransitionBookingStatus("PENDING", "CONFIRMED", false)).toBe(false);
    expect(canTransitionBookingStatus("CONFIRMED", "EXPIRED", false)).toBe(false);
  });

  it("lets an admin manage pending and confirmed bookings", () => {
    expect(canTransitionBookingStatus("PENDING", "CONFIRMED", true)).toBe(true);
    expect(canTransitionBookingStatus("PENDING", "EXPIRED", true)).toBe(true);
    expect(canTransitionBookingStatus("CONFIRMED", "CANCELLED", true)).toBe(true);
  });

  it("treats a repeated status as idempotent", () => {
    expect(canTransitionBookingStatus("CANCELLED", "CANCELLED", false)).toBe(true);
  });

  it("does not resurrect cancelled bookings", () => {
    expect(canTransitionBookingStatus("CANCELLED", "CONFIRMED", true)).toBe(false);
  });
});
