import { z } from "zod";

export const entityIdSchema = z.string().trim().min(1).max(64);

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const paginationMetaSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

export type PaginationMeta = z.infer<typeof paginationMetaSchema>;

const nameSchema = z.string().trim().min(1, "Name is required").max(120);
const citySchema = z.string().trim().min(1, "City is required").max(100);

const timezoneSchema = z
  .string()
  .trim()
  .min(1, "Timezone is required")
  .max(64)
  .refine((timezone) => {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: timezone });
      return true;
    } catch {
      return false;
    }
  }, "Timezone must be a valid IANA timezone");

const stationCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(2, "Station code must be at least 2 characters")
  .max(8, "Station code must be at most 8 characters")
  .regex(/^[A-Z0-9]+$/u, "Station code must contain only letters and digits");

const trainCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(2, "Train code must be at least 2 characters")
  .max(20, "Train code must be at most 20 characters")
  .regex(/^[A-Z0-9-]+$/u, "Train code must contain only letters, digits, and hyphens");

const routeCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(2, "Route code must be at least 2 characters")
  .max(20, "Route code must be at most 20 characters")
  .regex(/^[A-Z0-9-]+$/u, "Route code must contain only letters, digits, and hyphens");

const coachCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(1, "Coach code is required")
  .max(10, "Coach code must be at most 10 characters")
  .regex(/^[A-Z0-9-]+$/u, "Coach code must contain only letters, digits, and hyphens");

const booleanQuerySchema = z.enum(["true", "false"]).transform((value) => value === "true");

const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/u, "Use the YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
  }, "Date must be a valid calendar date");

const stationBaseSchema = z.object({
  code: stationCodeSchema,
  name: nameSchema,
  city: citySchema,
  timezone: timezoneSchema,
});

export const stationCreateSchema = stationBaseSchema.extend({
  timezone: timezoneSchema.default("UTC"),
  isActive: z.boolean().default(true),
});

export const stationUpdateSchema = stationBaseSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const stationListQuerySchema = paginationQuerySchema.extend({
  query: z.string().trim().max(100).optional(),
  isActive: booleanQuerySchema.optional(),
});

export type StationCreateInput = z.infer<typeof stationCreateSchema>;
export type StationUpdateInput = z.infer<typeof stationUpdateSchema>;
export type StationListQuery = z.infer<typeof stationListQuerySchema>;

const trainBaseSchema = z.object({
  code: trainCodeSchema,
  name: nameSchema,
});

export const trainCreateSchema = trainBaseSchema.extend({
  isActive: z.boolean().default(true),
});

export const trainUpdateSchema = trainBaseSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const trainListQuerySchema = stationListQuerySchema;

export type TrainCreateInput = z.infer<typeof trainCreateSchema>;
export type TrainUpdateInput = z.infer<typeof trainUpdateSchema>;
export type TrainListQuery = z.infer<typeof trainListQuerySchema>;

const coachBaseSchema = z.object({
  code: coachCodeSchema,
  seatCount: z.coerce.number().int().min(1).max(500),
  position: z.coerce.number().int().min(0).max(100).optional(),
});

export const coachCreateSchema = coachBaseSchema;
export const coachUpdateSchema = coachBaseSchema.partial();

const uniqueBy = <T>(values: T[], selector: (value: T) => string | number) =>
  new Set(values.map(selector)).size === values.length;

export const coachConfigurationSchema = z
  .object({
    coaches: z.array(coachBaseSchema).max(50),
  })
  .superRefine(({ coaches }, ctx) => {
    if (!uniqueBy(coaches, (coach) => coach.code)) {
      ctx.addIssue({
        code: "custom",
        message: "Coach codes must be unique within a train",
        path: ["coaches"],
      });
    }

    const positioned = coaches.filter((coach) => coach.position !== undefined);

    if (!uniqueBy(positioned, (coach) => coach.position ?? -1)) {
      ctx.addIssue({
        code: "custom",
        message: "Coach positions must be unique within a train",
        path: ["coaches"],
      });
    }
  });

export type CoachCreateInput = z.infer<typeof coachCreateSchema>;
export type CoachUpdateInput = z.infer<typeof coachUpdateSchema>;
export type CoachConfigurationInput = z.infer<typeof coachConfigurationSchema>;

export const routeStopInputSchema = z.object({
  stationId: entityIdSchema,
  arrivalOffsetMinutes: z.coerce.number().int().min(0).max(10_080),
  departureOffsetMinutes: z.coerce.number().int().min(0).max(10_080),
  distanceKm: z.coerce.number().int().min(0).max(20_000).optional(),
});

export const routeStopsSchema = z
  .array(routeStopInputSchema)
  .min(2, "A route needs at least two stops")
  .max(100, "A route cannot have more than 100 stops")
  .superRefine((stops, ctx) => {
    if (!uniqueBy(stops, (stop) => stop.stationId)) {
      ctx.addIssue({
        code: "custom",
        message: "A route cannot visit the same station twice",
        path: [],
      });
    }

    const first = stops[0];

    if (first && first.arrivalOffsetMinutes !== 0) {
      ctx.addIssue({
        code: "custom",
        message: "The first stop must have arrivalOffsetMinutes set to 0",
        path: [0, "arrivalOffsetMinutes"],
      });
    }

    if (first && first.departureOffsetMinutes !== 0) {
      ctx.addIssue({
        code: "custom",
        message: "The first stop must have departureOffsetMinutes set to 0",
        path: [0, "departureOffsetMinutes"],
      });
    }

    for (const [index, stop] of stops.entries()) {
      if (stop.departureOffsetMinutes < stop.arrivalOffsetMinutes) {
        ctx.addIssue({
          code: "custom",
          message: "Departure offset cannot be earlier than arrival offset",
          path: [index, "departureOffsetMinutes"],
        });
      }

      const previous = stops[index - 1];

      if (previous && stop.arrivalOffsetMinutes < previous.departureOffsetMinutes) {
        ctx.addIssue({
          code: "custom",
          message: "Each stop must be at or after the previous departure",
          path: [index, "arrivalOffsetMinutes"],
        });
      }
    }
  });

const routeBaseSchema = z.object({
  code: routeCodeSchema,
  name: nameSchema,
});

export const routeCreateSchema = routeBaseSchema.extend({
  stops: routeStopsSchema,
  isActive: z.boolean().default(true),
});

export const routeUpdateSchema = routeBaseSchema.partial().extend({
  stops: routeStopsSchema.optional(),
  isActive: z.boolean().optional(),
});

export const routeListQuerySchema = paginationQuerySchema.extend({
  query: z.string().trim().max(100).optional(),
  isActive: booleanQuerySchema.optional(),
});

export type RouteStopInput = z.infer<typeof routeStopInputSchema>;
export type RouteCreateInput = z.infer<typeof routeCreateSchema>;
export type RouteUpdateInput = z.infer<typeof routeUpdateSchema>;
export type RouteListQuery = z.infer<typeof routeListQuerySchema>;

export const scheduleStatusSchema = z.enum(["SCHEDULED", "CANCELLED", "COMPLETED"]);

const departureAtSchema = z.iso.datetime({ offset: true });

export const scheduleCreateSchema = z.object({
  trainId: entityIdSchema,
  routeId: entityIdSchema,
  departureAt: departureAtSchema,
  status: scheduleStatusSchema.default("SCHEDULED"),
});

export const scheduleUpdateSchema = z.object({
  trainId: entityIdSchema.optional(),
  routeId: entityIdSchema.optional(),
  departureAt: departureAtSchema.optional(),
  status: scheduleStatusSchema.optional(),
});

export const scheduleListQuerySchema = paginationQuerySchema.extend({
  trainId: entityIdSchema.optional(),
  routeId: entityIdSchema.optional(),
  date: dateOnlySchema.optional(),
  status: scheduleStatusSchema.optional(),
});

export type ScheduleCreateInput = z.infer<typeof scheduleCreateSchema>;
export type ScheduleUpdateInput = z.infer<typeof scheduleUpdateSchema>;
export type ScheduleListQuery = z.infer<typeof scheduleListQuerySchema>;

export const journeySearchQuerySchema = paginationQuerySchema.extend({
  sourceStationId: entityIdSchema,
  destinationStationId: entityIdSchema,
  date: dateOnlySchema,
});

export type JourneySearchQuery = z.infer<typeof journeySearchQuerySchema>;

export const stationDtoSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  city: z.string(),
  timezone: z.string(),
  isActive: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type StationDto = z.infer<typeof stationDtoSchema>;

export const stationSummarySchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  city: z.string(),
  timezone: z.string(),
});

export type StationSummary = z.infer<typeof stationSummarySchema>;

export const coachDtoSchema = z.object({
  id: z.string(),
  trainId: z.string(),
  code: z.string(),
  seatCount: z.number().int().positive(),
  position: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type CoachDto = z.infer<typeof coachDtoSchema>;

export const trainDtoSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  isActive: z.boolean(),
  coaches: z.array(coachDtoSchema),
  totalSeats: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type TrainDto = z.infer<typeof trainDtoSchema>;

export const routeStopDtoSchema = z.object({
  id: z.string(),
  stationId: z.string(),
  sequence: z.number().int().nonnegative(),
  arrivalOffsetMinutes: z.number().int().nonnegative(),
  departureOffsetMinutes: z.number().int().nonnegative(),
  distanceKm: z.number().int().nonnegative().nullable(),
  station: stationSummarySchema,
});

export type RouteStopDto = z.infer<typeof routeStopDtoSchema>;

export const routeDtoSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  isActive: z.boolean(),
  stops: z.array(routeStopDtoSchema),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type RouteDto = z.infer<typeof routeDtoSchema>;

export const scheduleDtoSchema = z.object({
  id: z.string(),
  trainId: z.string(),
  routeId: z.string(),
  serviceDate: z.iso.date(),
  departureAt: z.iso.datetime(),
  status: scheduleStatusSchema,
  bookedSeats: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type ScheduleDto = z.infer<typeof scheduleDtoSchema>;

export const journeyAvailabilitySchema = z.object({
  capacity: z.number().int().nonnegative(),
  bookedSeats: z.number().int().nonnegative(),
  availableSeats: z.number().int().nonnegative(),
  status: z.enum(["AVAILABLE", "SOLD_OUT"]),
});

export type JourneyAvailability = z.infer<typeof journeyAvailabilitySchema>;

export const journeySearchItemSchema = z.object({
  scheduleId: z.string(),
  train: z.object({
    id: z.string(),
    code: z.string(),
    name: z.string(),
  }),
  route: z.object({
    id: z.string(),
    code: z.string(),
    name: z.string(),
  }),
  serviceDate: z.iso.date(),
  source: z.object({
    station: stationSummarySchema,
    departureAt: z.iso.datetime(),
  }),
  destination: z.object({
    station: stationSummarySchema,
    arrivalAt: z.iso.datetime(),
  }),
  durationMinutes: z.number().int().nonnegative(),
  availability: journeyAvailabilitySchema,
});

export type JourneySearchItem = z.infer<typeof journeySearchItemSchema>;

export const paginatedResponseSchema = <T extends z.ZodType>(itemSchema: T) =>
  z.object({
    data: z.array(itemSchema),
    pagination: paginationMetaSchema,
  });
