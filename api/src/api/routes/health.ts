import { prisma } from "@repo/db";
import type { HealthCheck } from "@repo/shared";
import { Router } from "express";

export const healthRouter = Router();

healthRouter.get("/health", async (_req, res) => {
  const startedAt = Date.now();
  let database: HealthCheck["checks"]["database"] = "up";

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    database = "down";
  }

  const healthy = database === "up";
  const payload: HealthCheck = {
    status: healthy ? "ok" : "degraded",
    service: "railway-ticket-api",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    checks: { database },
    latencyMs: Date.now() - startedAt,
  };

  res.status(healthy ? 200 : 503).json(payload);
});
