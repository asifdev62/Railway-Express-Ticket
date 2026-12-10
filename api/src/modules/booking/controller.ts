import type { Request, Response } from "express";

import { AppError, ValidationError } from "../../platform/errors";
import {
  bookingCreateSchema,
  bookingListQuerySchema,
  bookingStatusUpdateSchema,
  entityIdSchema,
  holdCreateSchema,
  holdListQuerySchema,
  idempotencyKeySchema,
} from "./schema";
import * as bookingService from "../../application/booking/service";

const getActorId = (req: Request) => {
  if (!req.user) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
  }

  return req.user.id;
};

const getParam = (req: Request, name: string) => {
  const result = entityIdSchema.safeParse(req.params[name]);

  if (!result.success) {
    throw new ValidationError(`Invalid ${name}`);
  }

  return result.data;
};

const withIdempotencyKey = <T extends { idempotencyKey?: string }>(req: Request, input: T): T => {
  const header = req.header("idempotency-key");

  if (!header) {
    return input;
  }

  const parsed = idempotencyKeySchema.safeParse(header);

  if (!parsed.success) {
    throw new ValidationError("Invalid Idempotency-Key header");
  }

  if (input.idempotencyKey && input.idempotencyKey !== parsed.data) {
    throw new ValidationError("Idempotency-Key header and body key must match");
  }

  return { ...input, idempotencyKey: parsed.data };
};

export async function getAvailability(req: Request, res: Response) {
  const availability = await bookingService.getSeatAvailability(getParam(req, "scheduleId"));
  res.json({ data: availability });
}

export async function createHold(req: Request, res: Response) {
  const input = withIdempotencyKey(req, holdCreateSchema.parse(req.body));
  const result = await bookingService.createHold(getActorId(req), input);
  res.status(result.created ? 201 : 200).json({ data: result.hold });
}

export async function listHolds(req: Request, res: Response) {
  const query = holdListQuerySchema.parse(req.query);
  const result = await bookingService.listHolds(getActorId(req), query);
  res.json(result);
}

export async function getHold(req: Request, res: Response) {
  const hold = await bookingService.getHold(getActorId(req), getParam(req, "id"));
  res.json({ data: hold });
}

export async function releaseHold(req: Request, res: Response) {
  await bookingService.releaseHold(getActorId(req), getParam(req, "id"));
  res.status(204).send();
}

export async function createBooking(req: Request, res: Response) {
  const input = withIdempotencyKey(req, bookingCreateSchema.parse(req.body));
  const result = await bookingService.createBooking(getActorId(req), input);
  res.status(result.created ? 201 : 200).json({ data: result.booking });
}

export async function listBookings(req: Request, res: Response) {
  const query = bookingListQuerySchema.parse(req.query);
  const result = await bookingService.listBookings(getActorId(req), query);
  res.json(result);
}

export async function getBooking(req: Request, res: Response) {
  const booking = await bookingService.getBooking(getActorId(req), getParam(req, "id"));
  res.json({ data: booking });
}

export async function updateBookingStatus(req: Request, res: Response) {
  const input = bookingStatusUpdateSchema.parse(req.body);
  const booking = await bookingService.updateBookingStatus(
    getActorId(req),
    getParam(req, "id"),
    input.status,
  );
  res.json({ data: booking });
}

export async function listAllBookings(req: Request, res: Response) {
  const query = bookingListQuerySchema.parse(req.query);
  const result = await bookingService.listAllBookings(query);
  res.json(result);
}

export async function getAnyBooking(req: Request, res: Response) {
  const booking = await bookingService.getAnyBooking(getParam(req, "id"));
  res.json({ data: booking });
}

export async function updateAnyBookingStatus(req: Request, res: Response) {
  const input = bookingStatusUpdateSchema.parse(req.body);
  const booking = await bookingService.updateBookingStatus(
    getActorId(req),
    getParam(req, "id"),
    input.status,
    { isAdmin: true },
  );
  res.json({ data: booking });
}

export async function expireHolds(_req: Request, res: Response) {
  const result = await bookingService.expireHoldsNow();
  res.json({ data: result });
}
