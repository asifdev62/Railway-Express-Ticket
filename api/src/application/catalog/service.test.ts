import { describe, expect, it } from "vitest";

import { buildJourneySearchItem } from "./service";

type ScheduleRecord = Parameters<typeof buildJourneySearchItem>[0];

const station = (id: string, code: string, name: string) => ({
  id,
  code,
  name,
  city: name,
  timezone: "Asia/Kolkata",
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
});

const schedule = (bookedSeats: number): ScheduleRecord =>
  ({
    id: "schedule-1",
    trainId: "train-1",
    routeId: "route-1",
    serviceDate: new Date("2026-12-10T00:00:00.000Z"),
    departureAt: new Date("2026-12-10T06:00:00.000Z"),
    status: "SCHEDULED",
    bookedSeats,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    train: {
      id: "train-1",
      code: "EXP-1",
      name: "Express One",
      isActive: true,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      coaches: [
        {
          id: "coach-1",
          trainId: "train-1",
          code: "A1",
          seatCount: 100,
          position: 0,
          createdAt: new Date("2026-01-01T00:00:00.000Z"),
          updatedAt: new Date("2026-01-01T00:00:00.000Z"),
        },
      ],
    },
    route: {
      id: "route-1",
      code: "NDL-BCT",
      name: "Delhi to Mumbai",
      isActive: true,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      stops: [
        {
          id: "stop-1",
          routeId: "route-1",
          stationId: "station-1",
          sequence: 0,
          arrivalOffsetMinutes: 0,
          departureOffsetMinutes: 0,
          distanceKm: null,
          station: station("station-1", "NDL", "New Delhi"),
        },
        {
          id: "stop-2",
          routeId: "route-1",
          stationId: "station-2",
          sequence: 1,
          arrivalOffsetMinutes: 360,
          departureOffsetMinutes: 370,
          distanceKm: 500,
          station: station("station-2", "BCT", "Mumbai"),
        },
      ],
    },
  }) as unknown as ScheduleRecord;

describe("buildJourneySearchItem", () => {
  it("computes departure, arrival, duration, and availability", () => {
    const item = buildJourneySearchItem(schedule(10), "station-1", "station-2");

    expect(item).not.toBeNull();
    expect(item?.train).toMatchObject({ code: "EXP-1" });
    expect(item?.source.departureAt).toBe("2026-12-10T06:00:00.000Z");
    expect(item?.destination.arrivalAt).toBe("2026-12-10T12:00:00.000Z");
    expect(item?.durationMinutes).toBe(360);
    expect(item?.availability).toEqual({
      capacity: 100,
      bookedSeats: 10,
      availableSeats: 90,
      status: "AVAILABLE",
    });
  });

  it("reports a sold-out journey", () => {
    const item = buildJourneySearchItem(schedule(100), "station-1", "station-2");

    expect(item?.availability).toMatchObject({
      availableSeats: 0,
      status: "SOLD_OUT",
    });
  });

  it("rejects a reversed direction", () => {
    expect(buildJourneySearchItem(schedule(0), "station-2", "station-1")).toBeNull();
  });
});
