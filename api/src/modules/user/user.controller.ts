import type { Request, Response } from "express";

import { isUserRole } from "./user.model";
import { listUsers, updateUserRole } from "./user.service";

function readPositiveInt(value: unknown, fallback: number): number {
  if (typeof value !== "string") {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export async function getUsers(req: Request, res: Response) {
  const page = readPositiveInt(req.query.page, 1);
  const limit = readPositiveInt(req.query.limit, 20);
  const query = typeof req.query.query === "string" ? req.query.query.trim() : "";

  const result = await listUsers({ page, limit, query: query || undefined });

  res.json(result);
}

export async function setUserRole(req: Request, res: Response) {
  const body = req.body as { role?: unknown } | undefined;
  const role = body?.role;

  if (!isUserRole(role)) {
    res.status(400).json({
      error: {
        code: "INVALID_ROLE",
        message: "Role must be one of: passenger, operator, admin.",
      },
    });
    return;
  }

  const userId = typeof req.params.id === "string" ? req.params.id : "";
  const user = await updateUserRole(userId, role);

  if (!user) {
    res.status(404).json({
      error: { code: "USER_NOT_FOUND", message: "The requested user does not exist." },
    });
    return;
  }

  res.json({ data: user });
}
