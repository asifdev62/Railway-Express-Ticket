import { Prisma } from "@prisma/client";
import type {
  CoachConfigurationInput,
  CoachCreateInput,
  CoachDto,
  CoachUpdateInput,
  JourneySearchItem,
  JourneySearchQuery,
  PaginationMeta,
  RouteCreateInput,
  RouteDto,
  RouteListQuery,
  RouteUpdateInput,
  ScheduleCreateInput,
  ScheduleDto,
  ScheduleListQuery,
  ScheduleUpdateInput,
  StationCreateInput,
  StationDto,
  StationListQuery,
  StationUpdateInput,
  TrainCreateInput,
  TrainDto,
  TrainListQuery,
  TrainUpdateInput,
} from "@repo/shared";

import { ConflictError, NotFoundError, ValidationError } from "../../platform/errors";
import * as repository from "../../infrastructure/repositories/catalog.repository";

type StationRecord = Prisma.StationGetPayload<Record<string, never>>;
type TrainRecord = Prisma.TrainGetPayload<{ include: { coaches: true } }>;
type CoachRecord = Prisma.CoachGetPayload<Record<string, never>>;
type RouteRecord = Prisma.RouteGetPayload<{
  include: { stops: { include: { station: true } } };
}>;
type RouteStopRecord = RouteRecord["stops"][number];
type ScheduleRecord = Prisma.ScheduleGetPayload<{
  include: {
    train: { include: { coaches: true } };
    route: { include: { stops: { include: { station: true } } } };
  };
}>;

const toIso = (date: Date) => date.toISOString();
const toDateOnly = (date: Date) => date.toISOString().slice(0, 10);

const pagination = (page: number, limit: number, total: number): PaginationMeta => ({
  page,
  limit,
  total,
  totalPages: total === 0 ? 0 : Math.ceil(total / limit),
});

const handlePrismaError = (error: unknown, conflictMessage: string): never => {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      throw new ConflictError(conflictMessage);
    }

    if (error.code === "P2003") {
      throw new ConflictError("Resource is still referenced by another record");
    }

    if (error.code === "P2025") {
      throw new NotFoundError();
    }
  }

  throw error;
};

const toStationDto = (station: StationRecord): StationDto => ({
  id: station.id,
  code: station.code,
  name: station.name,
  city: station.city,
  timezone: station.timezone,
  isActive: station.isActive,
  createdAt: toIso(station.createdAt),
  updatedAt: toIso(station.updatedAt),
});

const toStationSummary = (station: StationRecord) => ({
  id: station.id,
  code: station.code,
  name: station.name,
  city: station.city,
  timezone: station.timezone,
});

const toCoachDto = (coach: CoachRecord): CoachDto => ({
  id: coach.id,
  trainId: coach.trainId,
  code: coach.code,
  seatCount: coach.seatCount,
  position: coach.position,
  createdAt: toIso(coach.createdAt),
  updatedAt: toIso(coach.updatedAt),
});

const toTrainDto = (train: TrainRecord): TrainDto => ({
  id: train.id,
  code: train.code,
  name: train.name,
  isActive: train.isActive,
  coaches: train.coaches.map(toCoachDto),
  totalSeats: train.coaches.reduce((total, coach) => total + coach.seatCount, 0),
  createdAt: toIso(train.createdAt),
  updatedAt: toIso(train.updatedAt),
});

const toRouteStopDto = (stop: RouteStopRecord) => ({
  id: stop.id,
  stationId: stop.stationId,
  sequence: stop.sequence,
  arrivalOffsetMinutes: stop.arrivalOffsetMinutes,
  departureOffsetMinutes: stop.departureOffsetMinutes,
  distanceKm: stop.distanceKm,
  station: toStationSummary(stop.station),
});

const toRouteDto = (route: RouteRecord): RouteDto => ({
  id: route.id,
  code: route.code,
  name: route.name,
  isActive: route.isActive,
  stops: route.stops.map(toRouteStopDto),
  createdAt: toIso(route.createdAt),
  updatedAt: toIso(route.updatedAt),
});

const toScheduleDto = (schedule: ScheduleRecord): ScheduleDto => ({
  id: schedule.id,
  trainId: schedule.trainId,
  routeId: schedule.routeId,
  serviceDate: toDateOnly(schedule.serviceDate),
  departureAt: toIso(schedule.departureAt),
  status: schedule.status,
  bookedSeats: schedule.bookedSeats,
  createdAt: toIso(schedule.createdAt),
  updatedAt: toIso(schedule.updatedAt),
});

const serviceDateFor = (departureAt: Date) =>
  new Date(
    Date.UTC(departureAt.getUTCFullYear(), departureAt.getUTCMonth(), departureAt.getUTCDate()),
  );

const dateOnlyToUtcDate = (date: string) => new Date(`${date}T00:00:00.000Z`);

const assertStationsExist = async (stationIds: string[]) => {
  const stations = await repository.findStationsByIds([...new Set(stationIds)]);
  const found = new Set(stations.map((station) => station.id));
  const missing = stationIds.filter((id) => !found.has(id));

  if (missing.length > 0) {
    throw new ValidationError("One or more stations do not exist", { stationIds: missing });
  }
};

const assertTrainExists = async (trainId: string) => {
  const train = await repository.findTrainById(trainId);

  if (!train) {
    throw new NotFoundError("Train not found");
  }

  return train;
};

const assertRouteExists = async (routeId: string) => {
  const route = await repository.findRouteById(routeId);

  if (!route) {
    throw new NotFoundError("Route not found");
  }

  return route;
};

const audit = async (
  actorId: string,
  action: string,
  entityType: string,
  entityId: string,
  metadata?: Record<string, unknown>,
) => {
  await repository.createAuditLog({
    actorId,
    action,
    entityType,
    entityId,
    ...(metadata ? { metadata: metadata as Prisma.InputJsonValue } : {}),
  });
};

const normalizeCoachPositions = (input: CoachConfigurationInput) => {
  const used = new Set(
    input.coaches.flatMap((coach) => (coach.position === undefined ? [] : [coach.position])),
  );
  let nextPosition = 0;

  return input.coaches.map((coach) => {
    if (coach.position !== undefined) {
      return { ...coach, position: coach.position };
    }

    while (used.has(nextPosition)) {
      nextPosition += 1;
    }

    const position = nextPosition;
    used.add(position);
    nextPosition += 1;

    return { ...coach, position };
  });
};

export async function listStations(query: StationListQuery) {
  const [stations, total] = await repository.listStations({
    skip: (query.page - 1) * query.limit,
    take: query.limit,
    query: query.query,
    isActive: query.isActive,
  });

  return {
    data: stations.map(toStationDto),
    pagination: pagination(query.page, query.limit, total),
  };
}

export async function getStation(id: string) {
  const station = await repository.findStationById(id);

  if (!station) {
    throw new NotFoundError("Station not found");
  }

  return toStationDto(station);
}

export async function createStation(input: StationCreateInput, actorId: string) {
  const existing = await repository.findStationByCode(input.code);

  if (existing) {
    throw new ConflictError("Station code already exists");
  }

  try {
    const station = await repository.createStation(input);
    await audit(actorId, "station.create", "Station", station.id, { code: station.code });
    return toStationDto(station);
  } catch (error) {
    return handlePrismaError(error, "Station code already exists");
  }
}

export async function updateStation(id: string, input: StationUpdateInput, actorId: string) {
  const existing = await repository.findStationById(id);

  if (!existing) {
    throw new NotFoundError("Station not found");
  }

  if (input.code && input.code !== existing.code) {
    const duplicate = await repository.findStationByCode(input.code);

    if (duplicate) {
      throw new ConflictError("Station code already exists");
    }
  }

  try {
    const station = await repository.updateStation(id, input);
    await audit(actorId, "station.update", "Station", station.id, { fields: Object.keys(input) });
    return toStationDto(station);
  } catch (error) {
    return handlePrismaError(error, "Station code already exists");
  }
}

export async function deleteStation(id: string, actorId: string) {
  const existing = await repository.findStationById(id);

  if (!existing) {
    throw new NotFoundError("Station not found");
  }

  try {
    await repository.deleteStation(id);
    await audit(actorId, "station.delete", "Station", id, { code: existing.code });
  } catch (error) {
    handlePrismaError(error, "Station is used by a route and cannot be deleted");
  }
}

export async function listTrains(query: TrainListQuery) {
  const [trains, total] = await repository.listTrains({
    skip: (query.page - 1) * query.limit,
    take: query.limit,
    query: query.query,
    isActive: query.isActive,
  });

  return {
    data: trains.map(toTrainDto),
    pagination: pagination(query.page, query.limit, total),
  };
}

export async function getTrain(id: string) {
  const train = await repository.findTrainById(id);

  if (!train) {
    throw new NotFoundError("Train not found");
  }

  return toTrainDto(train);
}

export async function createTrain(input: TrainCreateInput, actorId: string) {
  const existing = await repository.findTrainByCode(input.code);

  if (existing) {
    throw new ConflictError("Train code already exists");
  }

  try {
    const train = await repository.createTrain(input);
    await audit(actorId, "train.create", "Train", train.id, { code: train.code });
    return toTrainDto(train);
  } catch (error) {
    return handlePrismaError(error, "Train code already exists");
  }
}

export async function updateTrain(id: string, input: TrainUpdateInput, actorId: string) {
  const existing = await repository.findTrainById(id);

  if (!existing) {
    throw new NotFoundError("Train not found");
  }

  if (input.code && input.code !== existing.code) {
    const duplicate = await repository.findTrainByCode(input.code);

    if (duplicate) {
      throw new ConflictError("Train code already exists");
    }
  }

  try {
    const train = await repository.updateTrain(id, input);
    await audit(actorId, "train.update", "Train", train.id, { fields: Object.keys(input) });
    return toTrainDto(train);
  } catch (error) {
    return handlePrismaError(error, "Train code already exists");
  }
}

export async function deleteTrain(id: string, actorId: string) {
  const existing = await repository.findTrainById(id);

  if (!existing) {
    throw new NotFoundError("Train not found");
  }

  try {
    await repository.deleteTrain(id);
    await audit(actorId, "train.delete", "Train", id, { code: existing.code });
  } catch (error) {
    handlePrismaError(error, "Train has schedules and cannot be deleted");
  }
}

export async function addCoach(trainId: string, input: CoachCreateInput, actorId: string) {
  const train = await assertTrainExists(trainId);

  if (
    input.position !== undefined &&
    train.coaches.some((coach) => coach.position === input.position)
  ) {
    throw new ConflictError("Coach position is already in use");
  }

  const position =
    input.position ??
    train.coaches.reduce((highest, coach) => Math.max(highest, coach.position), -1) + 1;

  try {
    const coach = await repository.createCoach(trainId, input, position);
    await audit(actorId, "coach.create", "Coach", coach.id, {
      trainId,
      code: coach.code,
      seatCount: coach.seatCount,
      position: coach.position,
    });
    return toCoachDto(coach);
  } catch (error) {
    return handlePrismaError(error, "Coach code or position already exists");
  }
}

export async function updateCoach(
  trainId: string,
  coachId: string,
  input: CoachUpdateInput,
  actorId: string,
) {
  await assertTrainExists(trainId);
  const existing = await repository.findCoachById(trainId, coachId);

  if (!existing) {
    throw new NotFoundError("Coach not found");
  }

  try {
    await repository.updateCoach(trainId, coachId, input);
    const coach = await repository.findCoachById(trainId, coachId);

    if (!coach) {
      throw new NotFoundError("Coach not found");
    }

    await audit(actorId, "coach.update", "Coach", coach.id, {
      trainId,
      fields: Object.keys(input),
    });
    return toCoachDto(coach);
  } catch (error) {
    return handlePrismaError(error, "Coach code or position already exists");
  }
}

export async function deleteCoach(trainId: string, coachId: string, actorId: string) {
  await assertTrainExists(trainId);
  const existing = await repository.findCoachById(trainId, coachId);

  if (!existing) {
    throw new NotFoundError("Coach not found");
  }

  await repository.deleteCoach(trainId, coachId);
  await audit(actorId, "coach.delete", "Coach", coachId, {
    trainId,
    code: existing.code,
  });
}

export async function replaceCoaches(
  trainId: string,
  input: CoachConfigurationInput,
  actorId: string,
) {
  await assertTrainExists(trainId);

  try {
    const normalized = normalizeCoachPositions(input);
    const train = await repository.replaceCoaches(trainId, { coaches: normalized });
    await audit(actorId, "train.coaches.replace", "Train", trainId, {
      coachCount: normalized.length,
    });
    return toTrainDto(train);
  } catch (error) {
    return handlePrismaError(error, "Coach codes and positions must be unique");
  }
}

export async function listRoutes(query: RouteListQuery) {
  const [routes, total] = await repository.listRoutes({
    skip: (query.page - 1) * query.limit,
    take: query.limit,
    query: query.query,
    isActive: query.isActive,
  });

  return {
    data: routes.map(toRouteDto),
    pagination: pagination(query.page, query.limit, total),
  };
}

export async function getRoute(id: string) {
  const route = await repository.findRouteById(id);

  if (!route) {
    throw new NotFoundError("Route not found");
  }

  return toRouteDto(route);
}

export async function createRoute(input: RouteCreateInput, actorId: string) {
  const existing = await repository.findRouteByCode(input.code);

  if (existing) {
    throw new ConflictError("Route code already exists");
  }

  await assertStationsExist(input.stops.map((stop) => stop.stationId));

  try {
    const route = await repository.createRoute({
      code: input.code,
      name: input.name,
      isActive: input.isActive,
      stops: input.stops,
    });
    await audit(actorId, "route.create", "Route", route.id, { code: route.code });
    return toRouteDto(route);
  } catch (error) {
    return handlePrismaError(error, "Route code already exists");
  }
}

export async function updateRoute(id: string, input: RouteUpdateInput, actorId: string) {
  const existing = await repository.findRouteById(id);

  if (!existing) {
    throw new NotFoundError("Route not found");
  }

  if (input.code && input.code !== existing.code) {
    const duplicate = await repository.findRouteByCode(input.code);

    if (duplicate) {
      throw new ConflictError("Route code already exists");
    }
  }

  if (input.stops) {
    await assertStationsExist(input.stops.map((stop) => stop.stationId));
  }

  try {
    const route = await repository.updateRoute(id, {
      code: input.code,
      name: input.name,
      isActive: input.isActive,
      stops: input.stops,
    });

    if (!route) {
      throw new NotFoundError("Route not found");
    }

    await audit(actorId, "route.update", "Route", route.id, {
      fields: Object.keys(input),
      stopsReplaced: input.stops !== undefined,
    });
    return toRouteDto(route);
  } catch (error) {
    return handlePrismaError(error, "Route code already exists");
  }
}

export async function deleteRoute(id: string, actorId: string) {
  const existing = await repository.findRouteById(id);

  if (!existing) {
    throw new NotFoundError("Route not found");
  }

  try {
    await repository.deleteRoute(id);
    await audit(actorId, "route.delete", "Route", id, { code: existing.code });
  } catch (error) {
    handlePrismaError(error, "Route has schedules and cannot be deleted");
  }
}

export async function listSchedules(query: ScheduleListQuery) {
  const [schedules, total] = await repository.listSchedules({
    skip: (query.page - 1) * query.limit,
    take: query.limit,
    trainId: query.trainId,
    routeId: query.routeId,
    serviceDate: query.date ? dateOnlyToUtcDate(query.date) : undefined,
    status: query.status,
  });

  return {
    data: schedules.map(toScheduleDto),
    pagination: pagination(query.page, query.limit, total),
  };
}

export async function getSchedule(id: string) {
  const schedule = await repository.findScheduleById(id);

  if (!schedule) {
    throw new NotFoundError("Schedule not found");
  }

  return toScheduleDto(schedule);
}

export type ScheduleBookingContext = {
  id: string;
  status: ScheduleRecord["status"];
  serviceDate: Date;
  departureAt: Date;
  train: {
    id: string;
    code: string;
    name: string;
    isActive: boolean;
  };
  route: {
    id: string;
    code: string;
    name: string;
    isActive: boolean;
  };
  coaches: Array<{
    id: string;
    code: string;
    seatCount: number;
    position: number;
  }>;
  capacity: number;
};

/**
 * Returns the booking-relevant view of a schedule without exposing Prisma types
 * to other modules. Booking services use this instead of querying catalog tables.
 */
export async function getScheduleForBooking(id: string): Promise<ScheduleBookingContext> {
  const schedule = await repository.findScheduleById(id);

  if (!schedule) {
    throw new NotFoundError("Schedule not found");
  }

  return {
    id: schedule.id,
    status: schedule.status,
    serviceDate: schedule.serviceDate,
    departureAt: schedule.departureAt,
    train: {
      id: schedule.train.id,
      code: schedule.train.code,
      name: schedule.train.name,
      isActive: schedule.train.isActive,
    },
    route: {
      id: schedule.route.id,
      code: schedule.route.code,
      name: schedule.route.name,
      isActive: schedule.route.isActive,
    },
    coaches: schedule.train.coaches.map((coach) => ({
      id: coach.id,
      code: coach.code,
      seatCount: coach.seatCount,
      position: coach.position,
    })),
    capacity: schedule.train.coaches.reduce((total, coach) => total + coach.seatCount, 0),
  };
}

export async function createSchedule(input: ScheduleCreateInput, actorId: string) {
  await assertTrainExists(input.trainId);
  await assertRouteExists(input.routeId);

  const departureAt = new Date(input.departureAt);

  try {
    const schedule = await repository.createSchedule({
      trainId: input.trainId,
      routeId: input.routeId,
      departureAt,
      serviceDate: serviceDateFor(departureAt),
      status: input.status,
    });
    await audit(actorId, "schedule.create", "Schedule", schedule.id, {
      trainId: schedule.trainId,
      routeId: schedule.routeId,
      departureAt: schedule.departureAt.toISOString(),
    });
    return toScheduleDto(schedule);
  } catch (error) {
    return handlePrismaError(error, "A schedule already exists for this train and departure time");
  }
}

export async function updateSchedule(id: string, input: ScheduleUpdateInput, actorId: string) {
  const existing = await repository.findScheduleById(id);

  if (!existing) {
    throw new NotFoundError("Schedule not found");
  }

  if (input.trainId) {
    await assertTrainExists(input.trainId);
  }

  if (input.routeId) {
    await assertRouteExists(input.routeId);
  }

  const departureAt = input.departureAt ? new Date(input.departureAt) : undefined;

  try {
    const schedule = await repository.updateSchedule(id, {
      trainId: input.trainId,
      routeId: input.routeId,
      departureAt,
      serviceDate: departureAt ? serviceDateFor(departureAt) : undefined,
      status: input.status,
    });
    await audit(actorId, "schedule.update", "Schedule", schedule.id, {
      fields: Object.keys(input),
    });
    return toScheduleDto(schedule);
  } catch (error) {
    return handlePrismaError(error, "A schedule already exists for this train and departure time");
  }
}

export async function deleteSchedule(id: string, actorId: string) {
  const existing = await repository.findScheduleById(id);

  if (!existing) {
    throw new NotFoundError("Schedule not found");
  }

  try {
    await repository.deleteSchedule(id);
    await audit(actorId, "schedule.delete", "Schedule", id, {
      trainId: existing.trainId,
      routeId: existing.routeId,
    });
  } catch (error) {
    handlePrismaError(error, "Schedule cannot be deleted");
  }
}

export const buildJourneySearchItem = (
  schedule: ScheduleRecord,
  sourceStationId: string,
  destinationStationId: string,
): JourneySearchItem | null => {
  const sourceStop = schedule.route.stops.find((stop) => stop.stationId === sourceStationId);
  const destinationStop = schedule.route.stops.find(
    (stop) => stop.stationId === destinationStationId,
  );

  if (!sourceStop || !destinationStop || sourceStop.sequence >= destinationStop.sequence) {
    return null;
  }

  const capacity = schedule.train.coaches.reduce((total, coach) => total + coach.seatCount, 0);
  const availableSeats = Math.max(capacity - schedule.bookedSeats, 0);
  const departureAt = new Date(
    schedule.departureAt.getTime() + sourceStop.departureOffsetMinutes * 60_000,
  );
  const arrivalAt = new Date(
    schedule.departureAt.getTime() + destinationStop.arrivalOffsetMinutes * 60_000,
  );

  return {
    scheduleId: schedule.id,
    train: {
      id: schedule.train.id,
      code: schedule.train.code,
      name: schedule.train.name,
    },
    route: {
      id: schedule.route.id,
      code: schedule.route.code,
      name: schedule.route.name,
    },
    serviceDate: toDateOnly(schedule.serviceDate),
    source: {
      station: toStationSummary(sourceStop.station),
      departureAt: toIso(departureAt),
    },
    destination: {
      station: toStationSummary(destinationStop.station),
      arrivalAt: toIso(arrivalAt),
    },
    durationMinutes: destinationStop.arrivalOffsetMinutes - sourceStop.departureOffsetMinutes,
    availability: {
      capacity,
      bookedSeats: schedule.bookedSeats,
      availableSeats,
      status: availableSeats > 0 ? "AVAILABLE" : "SOLD_OUT",
    },
  };
};

export async function searchJourneys(query: JourneySearchQuery) {
  if (query.sourceStationId === query.destinationStationId) {
    throw new ValidationError("Source and destination stations must be different");
  }

  const [source, destination] = await Promise.all([
    repository.findStationById(query.sourceStationId),
    repository.findStationById(query.destinationStationId),
  ]);

  if (!source || !destination) {
    throw new NotFoundError("Source or destination station not found");
  }

  const routes = await repository.findRoutesBetween(
    query.sourceStationId,
    query.destinationStationId,
  );

  const validRoutes = routes.filter((route) => {
    const sourceStop = route.stops.find((stop) => stop.stationId === query.sourceStationId);
    const destinationStop = route.stops.find(
      (stop) => stop.stationId === query.destinationStationId,
    );

    return Boolean(sourceStop && destinationStop && sourceStop.sequence < destinationStop.sequence);
  });

  if (validRoutes.length === 0) {
    return {
      data: [],
      pagination: pagination(query.page, query.limit, 0),
    };
  }

  const [schedules, total] = await repository.findSchedulesForSearch({
    routeIds: validRoutes.map((route) => route.id),
    serviceDate: dateOnlyToUtcDate(query.date),
    skip: (query.page - 1) * query.limit,
    take: query.limit,
  });

  const data = schedules
    .map((schedule) =>
      buildJourneySearchItem(schedule, query.sourceStationId, query.destinationStationId),
    )
    .filter((item): item is JourneySearchItem => item !== null);

  return {
    data,
    pagination: pagination(query.page, query.limit, total),
  };
}
