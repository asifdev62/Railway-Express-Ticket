import "dotenv/config";

function readRequired(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function readPort(value: string | undefined): number {
  const port = Number.parseInt(value ?? "5000", 10);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT value: ${value ?? "(empty)"}`);
  }

  return port;
}

function readEmailList(name: string): readonly string[] {
  const value = process.env[name]?.trim();

  if (!value) {
    return [];
  }

  return Array.from(
    new Set(
      value
        .split(",")
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean),
    ),
  );
}

const betterAuthSecret = readRequired("BETTER_AUTH_SECRET");

if (betterAuthSecret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must be at least 32 characters long.");
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: readPort(process.env.PORT),
  mongodbUrl: readRequired("MONGODB_URL"),
  mongodbDbName: process.env.MONGODB_DB_NAME?.trim() || "Railway-Express-Ticket",
  mongodbTransactions: process.env.MONGODB_TRANSACTIONS === "true",
  betterAuthSecret,
  betterAuthUrl: process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3000",
  corsOrigin: process.env.CORS_ORIGIN?.trim() || "http://localhost:3000",
  adminEmails: readEmailList("ADMIN_EMAILS"),
} as const;
