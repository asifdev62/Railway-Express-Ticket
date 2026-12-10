import { z } from "zod";

export * from "./auth";
export * from "./booking";
export * from "./catalog";

export const APP_NAME = "Railway Ticket Express";
export const API_VERSION = "v1";

export const healthCheckSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  service: z.string(),
  timestamp: z.string(),
  uptimeSeconds: z.number().nonnegative(),
  checks: z.object({
    database: z.enum(["up", "down"]),
  }),
  latencyMs: z.number().nonnegative(),
});

export type HealthCheck = z.infer<typeof healthCheckSchema>;
