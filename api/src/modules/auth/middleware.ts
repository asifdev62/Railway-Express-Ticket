import { roleSchema, type Role } from "@repo/shared";
import { fromNodeHeaders } from "better-auth/node";
import type { RequestHandler } from "express";

import { AppError } from "../../platform/errors";
import { auth } from "../../infrastructure/auth/auth";

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!session) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
  }

  req.user = session.user;
  req.session = session.session;

  next();
};

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) {
      throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
    }

    const parsedRole = roleSchema.safeParse(req.user.role ?? "PASSENGER");

    if (!parsedRole.success || !roles.includes(parsedRole.data)) {
      throw new AppError(403, "FORBIDDEN", "You do not have access to this resource");
    }

    next();
  };
