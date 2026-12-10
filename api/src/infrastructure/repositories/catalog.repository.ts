import type { Prisma } from "@prisma/client";
import { prisma } from "@repo/db";
import type {
  CoachConfigurationInput,
  CoachCreateInput,
  CoachUpdateInput,
  RouteStopInput,
} from "@repo/shared";

export const trainWithCoaches = {
  coaches: {
    orderBy: { position: "asc" },
  },
} satisfies Prisma.TrainInclude;

export const routeWithStops = {
  stops: {
    orderBy: { sequence: "asc" },
    include: { station: true },
  },
} satisfies Prisma.RouteInclude;

export const scheduleWithRelations = {
  train: { include: trainWithCoaches },
  route: { include: routeWithStops },
} satisfies Prisma.ScheduleInclude;

export function listStations(params: {
  skip: number;
  take: number;
  query?: string;
  isActive?: boolean;
}) {
  const where: Prisma.StationWhereInput = {
    ...(params.isActive === undefined ? {} : { isActive: params.isActive }),
    ...(params.query
      ? {
          OR: [
            { code: { contains: params.query, mode: "insensitive" } },
            { name: { contains: params.query, mode: "insensitive" } },
            { city: { contains: params.query, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  return Promise.all([
    prisma.station.findMany({
      where,
      orderBy: { code: "asc" },
      skip: params.skip,
      take: params.take,
    }),
    prisma.station.count({ where }),
  ]);
}

export function findStationById(id: string) {
  return prisma.station.findUnique({ where: { id } });
}

export function findStationByCode(code: string) {
  return prisma.station.findUnique({ where: { code } });
}

export function findStationsByIds(ids: string[]) {
  return prisma.station.findMany({
    where: { id: { in: ids } },
    select: { id: true },
  });
}

export function createStation(data: Prisma.StationCreateInput) {
  return prisma.station.create({ data });
}

export function updateStation(id: string, data: Prisma.StationUpdateInput) {
  return prisma.station.update({ where: { id }, data });
}

export function deleteStation(id: string) {
  return prisma.station.delete({ where: { id } });
}

export function listTrains(params: {
  skip: number;
  take: number;
  query?: string;
  isActive?: boolean;
}) {
  const where: Prisma.TrainWhereInput = {
    ...(params.isActive === undefined ? {} : { isActive: params.isActive }),
    ...(params.query
      ? {
          OR: [
            { code: { contains: params.query, mode: "insensitive" } },
            { name: { contains: params.query, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  return Promise.all([
    prisma.train.findMany({
      where,
      include: trainWithCoaches,
      orderBy: { code: "asc" },
      skip: params.skip,
      take: params.take,
    }),
    prisma.train.count({ where }),
  ]);
}

export function findTrainById(id: string) {
  return prisma.train.findUnique({
    where: { id },
    include: trainWithCoaches,
  });
}

export function findTrainByCode(code: string) {
  return prisma.train.findUnique({ where: { code } });
}

export function createTrain(data: Prisma.TrainCreateInput) {
  return prisma.train.create({
    data,
    include: trainWithCoaches,
  });
}

export function updateTrain(id: string, data: Prisma.TrainUpdateInput) {
  return prisma.train.update({
    where: { id },
    data,
    include: trainWithCoaches,
  });
}

export function deleteTrain(id: string) {
  return prisma.train.delete({ where: { id } });
}

export function createCoach(trainId: string, data: CoachCreateInput, position: number) {
  return prisma.coach.create({
    data: {
      trainId,
      code: data.code,
      seatCount: data.seatCount,
      position,
    },
  });
}

export function findCoachById(trainId: string, id: string) {
  return prisma.coach.findFirst({
    where: { id, trainId },
  });
}

export function updateCoach(trainId: string, id: string, data: CoachUpdateInput) {
  return prisma.coach.updateMany({
    where: { id, trainId },
    data,
  });
}

export function deleteCoach(trainId: string, id: string) {
  return prisma.coach.deleteMany({
    where: { id, trainId },
  });
}

export function replaceCoaches(trainId: string, input: CoachConfigurationInput) {
  return prisma.$transaction(async (tx) => {
    await tx.coach.deleteMany({ where: { trainId } });

    if (input.coaches.length > 0) {
      await tx.coach.createMany({
        data: input.coaches.map((coach, index) => ({
          trainId,
          code: coach.code,
          seatCount: coach.seatCount,
          position: coach.position ?? index,
        })),
      });
    }

    return tx.train.findUniqueOrThrow({
      where: { id: trainId },
      include: trainWithCoaches,
    });
  });
}

export function listRoutes(params: {
  skip: number;
  take: number;
  query?: string;
  isActive?: boolean;
}) {
  const where: Prisma.RouteWhereInput = {
    ...(params.isActive === undefined ? {} : { isActive: params.isActive }),
    ...(params.query
      ? {
          OR: [
            { code: { contains: params.query, mode: "insensitive" } },
            { name: { contains: params.query, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  return Promise.all([
    prisma.route.findMany({
      where,
      include: routeWithStops,
      orderBy: { code: "asc" },
      skip: params.skip,
      take: params.take,
    }),
    prisma.route.count({ where }),
  ]);
}

export function findRouteById(id: string) {
  return prisma.route.findUnique({
    where: { id },
    include: routeWithStops,
  });
}

export function findRouteByCode(code: string) {
  return prisma.route.findUnique({ where: { code } });
}

export function createRoute(data: {
  code: string;
  name: string;
  isActive: boolean;
  stops: RouteStopInput[];
}) {
  return prisma.route.create({
    data: {
      code: data.code,
      name: data.name,
      isActive: data.isActive,
      stops: {
        create: data.stops.map((stop, sequence) => ({
          stationId: stop.stationId,
          sequence,
          arrivalOffsetMinutes: stop.arrivalOffsetMinutes,
          departureOffsetMinutes: stop.departureOffsetMinutes,
          distanceKm: stop.distanceKm,
        })),
      },
    },
    include: routeWithStops,
  });
}

export function updateRoute(
  id: string,
  data: {
    code?: string;
    name?: string;
    isActive?: boolean;
    stops?: RouteStopInput[];
  },
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.route.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return null;
    }

    await tx.route.update({
      where: { id },
      data: {
        code: data.code,
        name: data.name,
        isActive: data.isActive,
      },
    });

    if (data.stops !== undefined) {
      await tx.routeStop.deleteMany({ where: { routeId: id } });

      if (data.stops.length > 0) {
        await tx.routeStop.createMany({
          data: data.stops.map((stop, sequence) => ({
            routeId: id,
            stationId: stop.stationId,
            sequence,
            arrivalOffsetMinutes: stop.arrivalOffsetMinutes,
            departureOffsetMinutes: stop.departureOffsetMinutes,
            distanceKm: stop.distanceKm,
          })),
        });
      }
    }

    return tx.route.findUnique({
      where: { id },
      include: routeWithStops,
    });
  });
}

export function deleteRoute(id: string) {
  return prisma.route.delete({ where: { id } });
}

export function findRoutesBetween(sourceStationId: string, destinationStationId: string) {
  return prisma.route.findMany({
    where: {
      isActive: true,
      AND: [
        { stops: { some: { stationId: sourceStationId } } },
        { stops: { some: { stationId: destinationStationId } } },
      ],
    },
    include: routeWithStops,
  });
}

export function listSchedules(params: {
  skip: number;
  take: number;
  trainId?: string;
  routeId?: string;
  serviceDate?: Date;
  status?: "SCHEDULED" | "CANCELLED" | "COMPLETED";
}) {
  const where: Prisma.ScheduleWhereInput = {
    ...(params.trainId ? { trainId: params.trainId } : {}),
    ...(params.routeId ? { routeId: params.routeId } : {}),
    ...(params.serviceDate ? { serviceDate: params.serviceDate } : {}),
    ...(params.status ? { status: params.status } : {}),
  };

  return Promise.all([
    prisma.schedule.findMany({
      where,
      include: scheduleWithRelations,
      orderBy: { departureAt: "asc" },
      skip: params.skip,
      take: params.take,
    }),
    prisma.schedule.count({ where }),
  ]);
}

export function findSchedulesForSearch(params: {
  routeIds: string[];
  serviceDate: Date;
  skip: number;
  take: number;
}) {
  const where: Prisma.ScheduleWhereInput = {
    routeId: { in: params.routeIds },
    serviceDate: params.serviceDate,
    status: "SCHEDULED",
    train: { isActive: true },
  };

  return Promise.all([
    prisma.schedule.findMany({
      where,
      include: scheduleWithRelations,
      orderBy: { departureAt: "asc" },
      skip: params.skip,
      take: params.take,
    }),
    prisma.schedule.count({ where }),
  ]);
}

export function findScheduleById(id: string) {
  return prisma.schedule.findUnique({
    where: { id },
    include: scheduleWithRelations,
  });
}

export function createSchedule(data: Prisma.ScheduleUncheckedCreateInput) {
  return prisma.schedule.create({
    data,
    include: scheduleWithRelations,
  });
}

export function updateSchedule(id: string, data: Prisma.ScheduleUncheckedUpdateInput) {
  return prisma.schedule.update({
    where: { id },
    data,
    include: scheduleWithRelations,
  });
}

export function deleteSchedule(id: string) {
  return prisma.schedule.delete({ where: { id } });
}

export function createAuditLog(data: Prisma.AuditLogCreateInput) {
  return prisma.auditLog.create({ data });
}
