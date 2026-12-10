import { describe, expect, it } from "vitest";

import {
  coachConfigurationSchema,
  journeySearchQuerySchema,
  paginationQuerySchema,
  routeCreateSchema,
  scheduleCreateSchema,
  stationCreateSchema,
} from "./catalog";

describe("paginationQuerySchema", () => {
  it("applies safe defaults", () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
  });

  it("caps the page size", () => {
    expect(paginationQuerySchema.safeParse({ limit: 101 }).success).toBe(false);
  });
});

describe("stationCreateSchema", () => {
  it("normalizes the station code and applies the UTC timezone", () => {
    const station = stationCreateSchema.parse({
      code: " ndl ",
      name: "New Delhi",
      city: "Delhi",
    });

    expect(station).toEqual({
      code: "NDL",
      name: "New Delhi",
      city: "Delhi",
      timezone: "UTC",
      isActive: true,
    });
  });

  it("rejects an invalid IANA timezone", () => {
    const result = stationCreateSchema.safeParse({
      code: "NDL",
      name: "New Delhi",
      city: "Delhi",
      timezone: "Mars/Olympus",
    });

    expect(result.success).toBe(false);
  });
});

describe("routeCreateSchema", () => {
  const validRoute = {
    code: "ndl-bct",
    name: "Delhi to Mumbai",
    stops: [
      { stationId: "station-1", arrivalOffsetMinutes: 0, departureOffsetMinutes: 0 },
      { stationId: "station-2", arrivalOffsetMinutes: 360, departureOffsetMinutes: 370 },
      { stationId: "station-3", arrivalOffsetMinutes: 720, departureOffsetMinutes: 720 },
    ],
  };

  it("accepts an ordered route and normalizes its code", () => {
    const route = routeCreateSchema.parse(validRoute);

    expect(route.code).toBe("NDL-BCT");
    expect(route.stops).toHaveLength(3);
  });

  it("rejects duplicate stations", () => {
    const route = {
      ...validRoute,
      stops: [
        { stationId: "station-1", arrivalOffsetMinutes: 0, departureOffsetMinutes: 0 },
        { stationId: "station-1", arrivalOffsetMinutes: 60, departureOffsetMinutes: 60 },
      ],
    };

    expect(routeCreateSchema.safeParse(route).success).toBe(false);
  });

  it("requires the first stop to start at zero", () => {
    const route = {
      ...validRoute,
      stops: [
        { stationId: "station-1", arrivalOffsetMinutes: 5, departureOffsetMinutes: 10 },
        { stationId: "station-2", arrivalOffsetMinutes: 60, departureOffsetMinutes: 60 },
      ],
    };

    expect(routeCreateSchema.safeParse(route).success).toBe(false);
  });

  it("rejects stops that go backwards in time", () => {
    const route = {
      ...validRoute,
      stops: [
        { stationId: "station-1", arrivalOffsetMinutes: 0, departureOffsetMinutes: 100 },
        { stationId: "station-2", arrivalOffsetMinutes: 50, departureOffsetMinutes: 60 },
      ],
    };

    expect(routeCreateSchema.safeParse(route).success).toBe(false);
  });
});

describe("coachConfigurationSchema", () => {
  it("accepts a unique coach configuration", () => {
    const result = coachConfigurationSchema.parse({
      coaches: [
        { code: "A1", seatCount: 50, position: 0 },
        { code: "A2", seatCount: 50, position: 1 },
      ],
    });

    expect(result.coaches).toHaveLength(2);
  });

  it("rejects duplicate coach codes and positions", () => {
    expect(
      coachConfigurationSchema.safeParse({
        coaches: [
          { code: "A1", seatCount: 50, position: 0 },
          { code: "A1", seatCount: 50, position: 0 },
        ],
      }).success,
    ).toBe(false);
  });
});

describe("scheduleCreateSchema", () => {
  it("accepts an offset timestamp and defaults the status", () => {
    const schedule = scheduleCreateSchema.parse({
      trainId: "train-1",
      routeId: "route-1",
      departureAt: "2026-12-10T08:30:00+05:30",
    });

    expect(schedule.status).toBe("SCHEDULED");
  });

  it("rejects a timestamp without a timezone", () => {
    expect(
      scheduleCreateSchema.safeParse({
        trainId: "train-1",
        routeId: "route-1",
        departureAt: "2026-12-10T08:30:00",
      }).success,
    ).toBe(false);
  });
});

describe("journeySearchQuerySchema", () => {
  it("parses a valid search", () => {
    const query = journeySearchQuerySchema.parse({
      sourceStationId: "station-1",
      destinationStationId: "station-2",
      date: "2026-12-10",
      page: "2",
      limit: "10",
    });

    expect(query).toMatchObject({ page: 2, limit: 10, date: "2026-12-10" });
  });

  it("rejects an impossible calendar date", () => {
    expect(
      journeySearchQuerySchema.safeParse({
        sourceStationId: "station-1",
        destinationStationId: "station-2",
        date: "2026-02-31",
      }).success,
    ).toBe(false);
  });
});
