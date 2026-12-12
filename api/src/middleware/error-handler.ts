import type { NextFunction, Request, Response } from "express";

/**
 * Last-resort error handler so async failures return JSON instead of Express's
 * default HTML page. Route-level validation still returns its own 4xx payload.
 */
export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  console.error(error);

  if (res.headersSent) {
    return;
  }

  res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." },
  });
}
