import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:4000"),
  TRUSTED_ORIGINS: z.string().default("http://localhost:3000,http://localhost:4000"),
  ADMIN_EMAILS: z.string().default(""),
  STAFF_EMAILS: z.string().default(""),
  SEAT_HOLD_TTL_SECONDS: z.coerce.number().int().min(30).max(86_400).default(600),
  TICKET_FARE_MINOR: z.coerce.number().int().min(0).default(50_000),
  TICKET_CURRENCY: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/u, "TICKET_CURRENCY must be an ISO 4217 code")
    .default("INR"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration: ${details}`);
}

export const env = parsed.data;
export type Env = typeof env;
