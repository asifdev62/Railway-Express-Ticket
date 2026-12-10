import { Router } from "express";

import { rateLimit } from "../../api/middleware/rate-limit";
import { requireAuth, requireRole } from "../auth/middleware";
import * as controller from "./controller";

export const bookingRouter = Router();

// Availability is public so passengers can see seat counts before signing in.
bookingRouter.get("/availability/:scheduleId", controller.getAvailability);

bookingRouter.use(requireAuth);

const bookingWriteRateLimit = rateLimit({
  windowMs: 60_000,
  max: 60,
  keyPrefix: "booking-write",
});

bookingRouter.post("/holds", bookingWriteRateLimit, controller.createHold);
bookingRouter.get("/holds", controller.listHolds);
bookingRouter.get("/holds/:id", controller.getHold);
bookingRouter.delete("/holds/:id", controller.releaseHold);

bookingRouter.post("/", bookingWriteRateLimit, controller.createBooking);
bookingRouter.get("/", controller.listBookings);
bookingRouter.get("/:id", controller.getBooking);
bookingRouter.patch("/:id/status", controller.updateBookingStatus);

export const adminBookingRouter = Router();

adminBookingRouter.use(requireAuth);

adminBookingRouter.get("/", requireRole("ADMIN", "STAFF"), controller.listAllBookings);
adminBookingRouter.get("/:id", requireRole("ADMIN", "STAFF"), controller.getAnyBooking);
adminBookingRouter.patch("/:id/status", requireRole("ADMIN"), controller.updateAnyBookingStatus);
adminBookingRouter.post("/expire-holds", requireRole("ADMIN"), controller.expireHolds);
