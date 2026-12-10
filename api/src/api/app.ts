import { toNodeHandler } from "better-auth/node";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import { logger } from "../platform/logger";
import { errorHandler } from "./middleware/error-handler";
import { notFoundHandler } from "./middleware/not-found";
import { auth } from "../infrastructure/auth/auth";
import { authRouter } from "../modules/auth/routes";
import { adminBookingRouter, bookingRouter } from "../modules/booking/routes";
import { adminCatalogRouter, catalogRouter } from "../modules/catalog/routes";
import { healthRouter } from "./routes/health";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(pinoHttp({ logger }));

  // Better Auth must receive the raw request stream, before the JSON body parser.
  app.all("/api/auth/*splat", toNodeHandler(auth));

  app.use(express.json({ limit: "100kb" }));

  app.use("/api/v1", authRouter);
  app.use("/api/v1/catalog", catalogRouter);
  app.use("/api/v1/admin/catalog", adminCatalogRouter);
  app.use("/api/v1/bookings", bookingRouter);
  app.use("/api/v1/admin/bookings", adminBookingRouter);
  app.use(healthRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
