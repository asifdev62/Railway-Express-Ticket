import { describe, expect, it } from "vitest";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const hasDatabase = Boolean(testDatabaseUrl);

describe.skipIf(!hasDatabase)("Better Auth with PostgreSQL", () => {
  it("registers and signs in a user", async () => {
    if (!testDatabaseUrl) {
      throw new Error("TEST_DATABASE_URL is required");
    }

    process.env.DATABASE_URL = testDatabaseUrl;

    const { auth } = await import("../src/infrastructure/auth/auth");
    const email = `auth-test-${Date.now()}@example.com`;

    const signUpResponse = await auth.api.signUpEmail({
      body: {
        name: "Auth Test",
        email,
        password: "password123",
      },
      asResponse: true,
    });

    expect(signUpResponse.status).toBe(200);

    const signInResponse = await auth.api.signInEmail({
      body: {
        email,
        password: "password123",
      },
      asResponse: true,
    });

    expect(signInResponse.status).toBe(200);

    const cookies = signInResponse.headers.getSetCookie();
    expect(cookies.some((cookie) => cookie.startsWith("better-auth"))).toBe(true);
  });
});
