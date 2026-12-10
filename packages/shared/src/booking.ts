import { z } from "zod";

import { entityIdSchema, paginationQuerySchema } from "./catalog";

export const seatStatusSchema = z.enum(["AVAILABLE", "HELD", "BOOKED"]);
export const holdStatusSchema = z.enum(["ACTIVE", "CONVERTED", "EXPIRED", "RELEASED"]);
export const bookingStatusSchema = z.enum(["PENDING", "CONFIRMED", "CANCELLED", "EXPIRED"]);

export type SeatStatus = z.infer<typeof seatStatusSchema>;
export type HoldStatus = z.infer<typeof holdStatusSchema>;
export type BookingStatus = z.infer<typeof bookingStatusSchema>;

export const idempotencyKeySchema = z.string().trim().min(1).max(128);

const seatNumberSchema = z.coerce.number().int().min(1).max(500);

export const seatNumbersSchema = z
  .array(seatNumberSchema)
  .min(1, "Select at least one seat")
  .max(100, "Select at most 100 seats")
  .refine((seatNumbers) => new Set(seatNumbers).size === seatNumbers.length, {
    message: "Seat numbers must be unique",
  });

export const passengerContactSchema = z.object({
  name: z.string().trim().min(2, "Passenger name is required").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(254),
  phone: z
    .string()
    .trim()
    .min(6, "Phone number is too short")
    .max(20, "Phone number is too long")
    .regex(/^[0-9+\-()\s]+$/u, "Phone number can only contain digits, spaces, and + - ( )")
    .optional(),
});

export type PassengerContact = z.infer<typeof passengerContactSchema>;

const seatSelectionShape = {
  seatNumbers: seatNumbersSchema.optional(),
  seatCount: z.coerce.number().int().min(1).max(100).optional(),
};

const validateSeatSelection = (
  value: { seatNumbers?: number[]; seatCount?: number },
  ctx: z.RefinementCtx,
) => {
  if (
    value.seatNumbers &&
    value.seatCount !== undefined &&
    value.seatCount !== value.seatNumbers.length
  ) {
    ctx.addIssue({
      code: "custom",
      message: "seatCount must match the number of selected seats",
      path: ["seatCount"],
    });
  }
};

export const holdCreateSchema = z
  .object({
    scheduleId: entityIdSchema,
    ...seatSelectionShape,
    idempotencyKey: idempotencyKeySchema.optional(),
  })
  .superRefine(validateSeatSelection);

export type HoldCreateInput = z.infer<typeof holdCreateSchema>;

export const bookingCreateSchema = z
  .object({
    holdId: entityIdSchema.optional(),
    scheduleId: entityIdSchema.optional(),
    ...seatSelectionShape,
    contact: passengerContactSchema.optional(),
    passengerName: z.string().trim().min(2).max(120).optional(),
    passengerEmail: z.string().trim().toLowerCase().email().max(254).optional(),
    passengerPhone: z.string().trim().min(6).max(20).optional(),
    idempotencyKey: idempotencyKeySchema.optional(),
  })
  .superRefine((value, ctx) => {
    validateSeatSelection(value, ctx);

    if (!value.holdId && !value.scheduleId) {
      ctx.addIssue({
        code: "custom",
        message: "Provide a holdId or a scheduleId",
        path: ["holdId"],
      });
    }

    const hasContact = Boolean(value.contact || (value.passengerName && value.passengerEmail));

    if (!hasContact) {
      ctx.addIssue({
        code: "custom",
        message: "Passenger contact details are required",
        path: ["contact"],
      });
    }
  });

export type BookingCreateInput = z.infer<typeof bookingCreateSchema>;

export const bookingStatusUpdateSchema = z.object({
  status: bookingStatusSchema,
});

export type BookingStatusUpdateInput = z.infer<typeof bookingStatusUpdateSchema>;

export const bookingListQuerySchema = paginationQuerySchema.extend({
  status: bookingStatusSchema.optional(),
  scheduleId: entityIdSchema.optional(),
  passengerId: entityIdSchema.optional(),
  reference: z.string().trim().min(1).max(40).optional(),
});

export type BookingListQuery = z.infer<typeof bookingListQuerySchema>;

export const holdListQuerySchema = paginationQuerySchema.extend({
  status: holdStatusSchema.optional(),
  scheduleId: entityIdSchema.optional(),
});

export type HoldListQuery = z.infer<typeof holdListQuerySchema>;

export const seatDtoSchema = z.object({
  id: z.string(),
  seatNumber: z.number().int().positive(),
  coachCode: z.string(),
  seatInCoach: z.number().int().positive(),
  status: seatStatusSchema,
  heldUntil: z.iso.datetime().nullable(),
});

export type SeatDto = z.infer<typeof seatDtoSchema>;

export const seatAvailabilitySchema = z.object({
  scheduleId: z.string(),
  capacity: z.number().int().nonnegative(),
  bookedSeats: z.number().int().nonnegative(),
  heldSeats: z.number().int().nonnegative(),
  availableSeats: z.number().int().nonnegative(),
  status: z.enum(["AVAILABLE", "SOLD_OUT"]),
  updatedAt: z.iso.datetime(),
  seats: z.array(seatDtoSchema),
});

export type SeatAvailability = z.infer<typeof seatAvailabilitySchema>;

export const holdDtoSchema = z.object({
  id: z.string(),
  scheduleId: z.string(),
  passengerId: z.string(),
  status: holdStatusSchema,
  seatCount: z.number().int().positive(),
  expiresAt: z.iso.datetime(),
  convertedAt: z.iso.datetime().nullable(),
  seats: z.array(seatDtoSchema),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type HoldDto = z.infer<typeof holdDtoSchema>;

export const bookingDtoSchema = z.object({
  id: z.string(),
  reference: z.string(),
  scheduleId: z.string(),
  passengerId: z.string(),
  holdId: z.string().nullable(),
  status: bookingStatusSchema,
  seatCount: z.number().int().positive(),
  totalAmount: z.number().int().nonnegative(),
  currency: z.string(),
  contact: passengerContactSchema,
  seats: z.array(seatDtoSchema),
  confirmedAt: z.iso.datetime().nullable(),
  cancelledAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type BookingDto = z.infer<typeof bookingDtoSchema>;
