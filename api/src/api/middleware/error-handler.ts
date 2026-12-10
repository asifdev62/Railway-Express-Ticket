import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

import { AppError } from "../../platform/errors";
import { logger } from "../../platform/logger";

const getHttpErrorType = (error: unknown) => {
  if (typeof error !== "object" || error === null || !("type" in error)) {
    return undefined;
  }

  const { type } = error as { type?: unknown };

  return typeof type === "string" ? type : undefined;
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (res.headersSent) {
    return;
  }

  const httpErrorType = getHttpErrorType(error);

  if (httpErrorType === "entity.parse.failed" || error instanceof SyntaxError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Malformed JSON body",
      },
    });
    return;
  }

  if (httpErrorType === "entity.too.large") {
    res.status(413).json({
      error: {
        code: "PAYLOAD_TOO_LARGE",
        message: "Request body is too large",
      },
    });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request",
        details: error.issues,
      },
    });
    return;
  }

  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
      },
    });
    return;
  }

  logger.error({ err: error }, "Unhandled error");

  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "Internal server error",
    },
  });
};
