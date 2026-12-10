import type { Request, Response } from "express";

import { AppError, ValidationError } from "../../platform/errors";
import {
  coachConfigurationSchema,
  coachCreateSchema,
  coachUpdateSchema,
  entityIdSchema,
  journeySearchQuerySchema,
  routeCreateSchema,
  routeListQuerySchema,
  routeUpdateSchema,
  scheduleCreateSchema,
  scheduleListQuerySchema,
  scheduleUpdateSchema,
  stationCreateSchema,
  stationListQuerySchema,
  stationUpdateSchema,
  trainCreateSchema,
  trainListQuerySchema,
  trainUpdateSchema,
} from "./schema";
import * as catalogService from "../../application/catalog/service";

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

export async function listStations(req: Request, res: Response) {
  const query = stationListQuerySchema.parse(req.query);
  const result = await catalogService.listStations(query);
  res.json(result);
}

export async function listActiveStations(req: Request, res: Response) {
  const query = stationListQuerySchema.parse(req.query);
  const result = await catalogService.listStations({ ...query, isActive: true });
  res.json(result);
}

export async function getStation(req: Request, res: Response) {
  const station = await catalogService.getStation(getParam(req, "id"));
  res.json({ data: station });
}

export async function createStation(req: Request, res: Response) {
  const input = stationCreateSchema.parse(req.body);
  const station = await catalogService.createStation(input, getActorId(req));
  res.status(201).json({ data: station });
}

export async function updateStation(req: Request, res: Response) {
  const input = stationUpdateSchema.parse(req.body);
  const station = await catalogService.updateStation(getParam(req, "id"), input, getActorId(req));
  res.json({ data: station });
}

export async function deleteStation(req: Request, res: Response) {
  await catalogService.deleteStation(getParam(req, "id"), getActorId(req));
  res.status(204).send();
}

export async function listTrains(req: Request, res: Response) {
  const query = trainListQuerySchema.parse(req.query);
  const result = await catalogService.listTrains(query);
  res.json(result);
}

export async function getTrain(req: Request, res: Response) {
  const train = await catalogService.getTrain(getParam(req, "id"));
  res.json({ data: train });
}

export async function createTrain(req: Request, res: Response) {
  const input = trainCreateSchema.parse(req.body);
  const train = await catalogService.createTrain(input, getActorId(req));
  res.status(201).json({ data: train });
}

export async function updateTrain(req: Request, res: Response) {
  const input = trainUpdateSchema.parse(req.body);
  const train = await catalogService.updateTrain(getParam(req, "id"), input, getActorId(req));
  res.json({ data: train });
}

export async function deleteTrain(req: Request, res: Response) {
  await catalogService.deleteTrain(getParam(req, "id"), getActorId(req));
  res.status(204).send();
}

export async function addCoach(req: Request, res: Response) {
  const input = coachCreateSchema.parse(req.body);
  const coach = await catalogService.addCoach(getParam(req, "trainId"), input, getActorId(req));
  res.status(201).json({ data: coach });
}

export async function updateCoach(req: Request, res: Response) {
  const input = coachUpdateSchema.parse(req.body);
  const coach = await catalogService.updateCoach(
    getParam(req, "trainId"),
    getParam(req, "coachId"),
    input,
    getActorId(req),
  );
  res.json({ data: coach });
}

export async function deleteCoach(req: Request, res: Response) {
  await catalogService.deleteCoach(
    getParam(req, "trainId"),
    getParam(req, "coachId"),
    getActorId(req),
  );
  res.status(204).send();
}

export async function replaceCoaches(req: Request, res: Response) {
  const input = coachConfigurationSchema.parse(req.body);
  const train = await catalogService.replaceCoaches(
    getParam(req, "trainId"),
    input,
    getActorId(req),
  );
  res.json({ data: train });
}

export async function listRoutes(req: Request, res: Response) {
  const query = routeListQuerySchema.parse(req.query);
  const result = await catalogService.listRoutes(query);
  res.json(result);
}

export async function getRoute(req: Request, res: Response) {
  const route = await catalogService.getRoute(getParam(req, "id"));
  res.json({ data: route });
}

export async function createRoute(req: Request, res: Response) {
  const input = routeCreateSchema.parse(req.body);
  const route = await catalogService.createRoute(input, getActorId(req));
  res.status(201).json({ data: route });
}

export async function updateRoute(req: Request, res: Response) {
  const input = routeUpdateSchema.parse(req.body);
  const route = await catalogService.updateRoute(getParam(req, "id"), input, getActorId(req));
  res.json({ data: route });
}

export async function deleteRoute(req: Request, res: Response) {
  await catalogService.deleteRoute(getParam(req, "id"), getActorId(req));
  res.status(204).send();
}

export async function listSchedules(req: Request, res: Response) {
  const query = scheduleListQuerySchema.parse(req.query);
  const result = await catalogService.listSchedules(query);
  res.json(result);
}

export async function getSchedule(req: Request, res: Response) {
  const schedule = await catalogService.getSchedule(getParam(req, "id"));
  res.json({ data: schedule });
}

export async function createSchedule(req: Request, res: Response) {
  const input = scheduleCreateSchema.parse(req.body);
  const schedule = await catalogService.createSchedule(input, getActorId(req));
  res.status(201).json({ data: schedule });
}

export async function updateSchedule(req: Request, res: Response) {
  const input = scheduleUpdateSchema.parse(req.body);
  const schedule = await catalogService.updateSchedule(getParam(req, "id"), input, getActorId(req));
  res.json({ data: schedule });
}

export async function deleteSchedule(req: Request, res: Response) {
  await catalogService.deleteSchedule(getParam(req, "id"), getActorId(req));
  res.status(204).send();
}

export async function searchJourneys(req: Request, res: Response) {
  const query = journeySearchQuerySchema.parse(req.query);
  const result = await catalogService.searchJourneys(query);
  res.json(result);
}
