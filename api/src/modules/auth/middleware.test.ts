import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }));

vi.mock("../../infrastructure/auth/auth", () => ({
  auth: {
    api: { getSession },
  },
}));

import { errorHandler } from "../../api/middleware/error-handler";
import { requireAuth, requireRole } from "./middleware";

function createTestApp() {
  const app = express();

  app.get("/protected", requireAuth, (req, res) => {
    res.json({ userId: req.user?.id });
  });

  app.get("/admin", requireAuth, requireRole("ADMIN"), (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/staff", requireAuth, requireRole("ADMIN", "STAFF"), (_req, res) => {
    res.json({ ok: true });
  });

  app.use(errorHandler);

  return app;
}

function session(role: string | null, id = "user-1") {
  return {
    user: { id, role },
    session: { id: "session-1" },
  };
}

beforeEach(() => {
  getSession.mockReset();
});

describe("requireAuth", () => {
  it("rejects unauthenticated requests", async () => {
    getSession.mockResolvedValue(null);

    const response = await request(createTestApp()).get("/protected").expect(401);

    expect(response.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("attaches the session user", async () => {
    getSession.mockResolvedValue(session("PASSENGER", "user-42"));

    const response = await request(createTestApp()).get("/protected").expect(200);

    expect(response.body).toEqual({ userId: "user-42" });
  });
});

describe("requireRole", () => {
  it("forbids a passenger from admin routes", async () => {
    getSession.mockResolvedValue(session("PASSENGER"));

    const response = await request(createTestApp()).get("/admin").expect(403);

    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("allows an admin", async () => {
    getSession.mockResolvedValue(session("ADMIN"));

    await request(createTestApp()).get("/admin").expect(200);
  });

  it("allows staff on staff routes", async () => {
    getSession.mockResolvedValue(session("STAFF"));

    await request(createTestApp()).get("/staff").expect(200);
  });

  it("allows admins on staff routes", async () => {
    getSession.mockResolvedValue(session("ADMIN"));

    await request(createTestApp()).get("/staff").expect(200);
  });

  it("treats a missing role as passenger", async () => {
    getSession.mockResolvedValue(session(null));

    await request(createTestApp()).get("/staff").expect(403);
  });
});
