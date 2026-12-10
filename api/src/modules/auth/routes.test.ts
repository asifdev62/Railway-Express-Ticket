import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getSession, listUsers, updateUserRole } = vi.hoisted(() => ({
  getSession: vi.fn(),
  listUsers: vi.fn(),
  updateUserRole: vi.fn(),
}));

vi.mock("../../infrastructure/auth/auth", () => ({
  auth: {
    api: { getSession },
  },
}));

vi.mock("../../infrastructure/repositories/auth.repository", () => ({
  listUsers,
  updateUserRole,
}));

import { errorHandler } from "../../api/middleware/error-handler";
import { authRouter } from "./routes";

function createTestApp() {
  const app = express();

  app.use(express.json());
  app.use("/api/v1", authRouter);
  app.use(errorHandler);

  return app;
}

function session(role: string) {
  return {
    user: {
      id: "user-1",
      name: "Test User",
      email: "test@example.com",
      role,
    },
    session: { id: "session-1" },
  };
}

beforeEach(() => {
  getSession.mockReset();
  listUsers.mockReset();
  updateUserRole.mockReset();
});

describe("GET /api/v1/me", () => {
  it("requires authentication", async () => {
    getSession.mockResolvedValue(null);

    const response = await request(createTestApp()).get("/api/v1/me").expect(401);

    expect(response.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("returns the current user", async () => {
    getSession.mockResolvedValue(session("PASSENGER"));

    const response = await request(createTestApp()).get("/api/v1/me").expect(200);

    expect(response.body.user).toMatchObject({
      id: "user-1",
      email: "test@example.com",
      role: "PASSENGER",
    });
  });
});

describe("admin routes", () => {
  it("rejects passengers", async () => {
    getSession.mockResolvedValue(session("PASSENGER"));

    const response = await request(createTestApp()).get("/api/v1/admin/users").expect(403);

    expect(response.body.error.code).toBe("FORBIDDEN");
    expect(listUsers).not.toHaveBeenCalled();
  });

  it("lists users for admins", async () => {
    getSession.mockResolvedValue(session("ADMIN"));
    listUsers.mockResolvedValue([{ id: "user-2", role: "STAFF" }]);

    const response = await request(createTestApp()).get("/api/v1/admin/users").expect(200);

    expect(response.body.data).toHaveLength(1);
    expect(listUsers).toHaveBeenCalledOnce();
  });

  it("updates a role for admins", async () => {
    getSession.mockResolvedValue(session("ADMIN"));
    updateUserRole.mockResolvedValue({ id: "user-2", role: "STAFF" });

    const response = await request(createTestApp())
      .patch("/api/v1/admin/users/user-2/role")
      .send({ role: "STAFF" })
      .expect(200);

    expect(response.body.data).toEqual({ id: "user-2", role: "STAFF" });
    expect(updateUserRole).toHaveBeenCalledWith("user-2", "STAFF");
  });

  it("rejects an unknown role before touching the database", async () => {
    getSession.mockResolvedValue(session("ADMIN"));

    const response = await request(createTestApp())
      .patch("/api/v1/admin/users/user-2/role")
      .send({ role: "OWNER" })
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(updateUserRole).not.toHaveBeenCalled();
  });
});

describe("staff routes", () => {
  it("allows staff", async () => {
    getSession.mockResolvedValue(session("STAFF"));

    await request(createTestApp()).get("/api/v1/staff/overview").expect(200);
  });

  it("allows admins", async () => {
    getSession.mockResolvedValue(session("ADMIN"));

    await request(createTestApp()).get("/api/v1/staff/overview").expect(200);
  });

  it("rejects passengers", async () => {
    getSession.mockResolvedValue(session("PASSENGER"));

    await request(createTestApp()).get("/api/v1/staff/overview").expect(403);
  });
});
