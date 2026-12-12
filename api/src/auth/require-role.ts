import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";

import { isUserRole, type UserRole } from "@/modules/user/user.model";

import { auth } from "./auth";

export function requireRole(...allowedRoles: UserRole[]) {
  return async function roleGuard(req: Request, res: Response, next: NextFunction): Promise<void> {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      res.status(401).json({
        error: { code: "UNAUTHENTICATED", message: "Sign in to continue." },
      });
      return;
    }

    const role = session.user.role;

    if (!isUserRole(role) || !allowedRoles.includes(role)) {
      res.status(403).json({
        error: { code: "FORBIDDEN", message: "You do not have access to this resource." },
      });
      return;
    }

    res.locals.session = session;
    next();
  };
}
