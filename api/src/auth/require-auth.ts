import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";

import { auth } from "./auth";

/**
 * Requires a signed-in user. Use `requireRole` when the route also needs a
 * specific role.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!session) {
    res.status(401).json({
      error: { code: "UNAUTHENTICATED", message: "Sign in to continue." },
    });
    return;
  }

  res.locals.session = session;
  next();
}
