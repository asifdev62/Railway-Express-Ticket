import { describe, expect, it } from "vitest";

import { loginSchema, registerSchema, roleSchema, updateRoleSchema } from "./auth";

describe("registerSchema", () => {
  it("trims and normalizes a valid payload", () => {
    const parsed = registerSchema.parse({
      name: "  Asha Rao  ",
      email: "  Asha@Example.COM  ",
      password: "password123",
    });

    expect(parsed.name).toBe("Asha Rao");
    expect(parsed.email).toBe("asha@example.com");
  });

  it("rejects a short password", () => {
    const result = registerSchema.safeParse({
      name: "Asha",
      email: "asha@example.com",
      password: "short",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = registerSchema.safeParse({
      name: "Asha",
      email: "not-an-email",
      password: "password123",
    });

    expect(result.success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("normalizes the email", () => {
    const parsed = loginSchema.parse({
      email: "ASHA@EXAMPLE.COM",
      password: "password123",
    });

    expect(parsed.email).toBe("asha@example.com");
  });

  it("requires a password", () => {
    const result = loginSchema.safeParse({
      email: "asha@example.com",
      password: "",
    });

    expect(result.success).toBe(false);
  });
});

describe("roleSchema", () => {
  it("accepts the three application roles", () => {
    expect(roleSchema.options).toEqual(["PASSENGER", "ADMIN", "STAFF"]);
  });

  it("rejects an unknown role", () => {
    expect(roleSchema.safeParse("ROOT").success).toBe(false);
  });
});

describe("updateRoleSchema", () => {
  it("accepts a known role", () => {
    expect(updateRoleSchema.parse({ role: "STAFF" })).toEqual({ role: "STAFF" });
  });

  it("rejects a client-supplied unknown role", () => {
    expect(updateRoleSchema.safeParse({ role: "OWNER" }).success).toBe(false);
  });
});
