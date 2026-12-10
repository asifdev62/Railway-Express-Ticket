import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  listStations: vi.fn(),
  createStation: vi.fn(),
  createRoute: vi.fn(),
  searchJourneys: vi.fn(),
}));

vi.mock("../../infrastructure/auth/auth", () => ({
  auth: {
    api: { getSession: mocks.getSession },
  },
}));

vi.mock("../../application/catalog/service", () => ({
  listStations: mocks.listStations,
  createStation: mocks.createStation,
  createRoute: mocks.createRoute,
  searchJourneys: mocks.searchJourneys,
}));

import { errorHandler } from "../../api/middleware/error-handler";
import { adminCatalogRouter, catalogRouter } from "./routes";

const createTestApp = () => {
  const app = express();

  app.use(express.json());
  app.use("/api/v1/catalog", catalogRouter);
  app.use("/api/v1/admin/catalog", adminCatalogRouter);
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

beforeEach(() => {
  mocks.getSession.mockReset();
  mocks.listStations.mockReset();
  mocks.createStation.mockReset();
  mocks.createRoute.mockReset();
  mocks.searchJourneys.mockReset();
});

describe("public catalog routes", () => {
  it("returns a paginated station list", async () => {
    mocks.listStations.mockResolvedValue({
      data: [],
      pagination: { page: 2, limit: 5, total: 0, totalPages: 0 },
    });

    const response = await request(createTestApp())
      .get("/api/v1/catalog/stations?page=2&limit=5")
      .expect(200);

    expect(response.body.pagination).toEqual({
      page: 2,
      limit: 5,
      total: 0,
      totalPages: 0,
    });
    expect(mocks.listStations).toHaveBeenCalledWith({ page: 2, limit: 5, isActive: true });
  });

  it("passes a validated journey search to the service", async () => {
    mocks.searchJourneys.mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });

    await request(createTestApp())
      .get(
        "/api/v1/catalog/journeys/search?sourceStationId=station-1&destinationStationId=station-2&date=2026-12-10&page=2&limit=5",
      )
      .expect(200);

    expect(mocks.searchJourneys).toHaveBeenCalledWith({
      sourceStationId: "station-1",
      destinationStationId: "station-2",
      date: "2026-12-10",
      page: 2,
      limit: 5,
    });
  });

  it("rejects a malformed search date", async () => {
    await request(createTestApp())
      .get(
        "/api/v1/catalog/journeys/search?sourceStationId=station-1&destinationStationId=station-2&date=10-12-2026",
      )
      .expect(400);

    expect(mocks.searchJourneys).not.toHaveBeenCalled();
  });
});

describe("admin catalog authorization", () => {
  it("rejects unauthenticated requests", async () => {
    mocks.getSession.mockResolvedValue(null);

    const response = await request(createTestApp())
      .post("/api/v1/admin/catalog/stations")
      .send({ code: "NDL", name: "New Delhi", city: "Delhi" })
      .expect(401);

    expect(response.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("rejects passenger requests", async () => {
    mocks.getSession.mockResolvedValue(session("PASSENGER"));

    const response = await request(createTestApp()).get("/api/v1/admin/catalog/trains").expect(403);

    expect(response.body.error.code).toBe("FORBIDDEN");
  });
});

describe("admin station mutations", () => {
  it("creates a station with validated and normalized input", async () => {
    mocks.getSession.mockResolvedValue(session("ADMIN"));
    mocks.createStation.mockResolvedValue({ id: "station-1", code: "NDL" });

    const response = await request(createTestApp())
      .post("/api/v1/admin/catalog/stations")
      .send({ code: "ndl", name: " New Delhi ", city: "Delhi" })
      .expect(201);

    expect(response.body.data).toEqual({ id: "station-1", code: "NDL" });
    expect(mocks.createStation).toHaveBeenCalledWith(
      {
        code: "NDL",
        name: "New Delhi",
        city: "Delhi",
        timezone: "UTC",
        isActive: true,
      },
      "user-1",
    );
  });

  it("rejects invalid input before calling the service", async () => {
    mocks.getSession.mockResolvedValue(session("ADMIN"));

    const response = await request(createTestApp())
      .post("/api/v1/admin/catalog/stations")
      .send({ code: "N", name: "", city: "" })
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(mocks.createStation).not.toHaveBeenCalled();
  });

  it("rejects an out-of-order route before calling the service", async () => {
    mocks.getSession.mockResolvedValue(session("ADMIN"));

    await request(createTestApp())
      .post("/api/v1/admin/catalog/routes")
      .send({
        code: "NDL-BCT",
        name: "Delhi to Mumbai",
        stops: [
          { stationId: "station-1", arrivalOffsetMinutes: 5, departureOffsetMinutes: 10 },
          { stationId: "station-2", arrivalOffsetMinutes: 60, departureOffsetMinutes: 60 },
        ],
      })
      .expect(400);

    expect(mocks.createRoute).not.toHaveBeenCalled();
  });
});
