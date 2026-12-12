import type { Request, Response } from "express";

import { isTrainStatus, isTrainType, type TrainInput } from "./train.model";
import { createTrain, deleteTrain, getTrainById, listTrains, updateTrain } from "./train.service";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function parseTrainInput(value: unknown): { input: TrainInput } | { error: string } {
  if (!isRecord(value)) {
    return { error: "Send a JSON object with the train details." };
  }

  const trainName = typeof value.trainName === "string" ? value.trainName.trim() : "";
  const trainNumber = typeof value.trainNumber === "string" ? value.trainNumber.trim() : "";
  const from = typeof value.from === "string" ? value.from.trim() : "";
  const to = typeof value.to === "string" ? value.to.trim() : "";
  const departureTime = parseDate(value.departureTime);
  const arrivalTime = parseDate(value.arrivalTime);
  const totalSeats = value.totalSeats;
  const availableSeats = value.availableSeats;
  const ticketPrice = value.ticketPrice;
  const status = value.status === undefined ? "active" : value.status;

  if (!trainName) {
    return { error: "Train name is required." };
  }

  if (!trainNumber) {
    return { error: "Train number is required." };
  }

  if (!/^[A-Za-z0-9-]{2,20}$/.test(trainNumber)) {
    return { error: "Train number must be 2–20 letters, numbers, or dashes." };
  }

  if (!isTrainType(value.trainType)) {
    return { error: "Train type must be intercity, mail, or commuter." };
  }

  if (!from) {
    return { error: "Departure station is required." };
  }

  if (!to) {
    return { error: "Arrival station is required." };
  }

  if (from.toLowerCase() === to.toLowerCase()) {
    return { error: "Arrival station must be different from departure station." };
  }

  if (!departureTime) {
    return { error: "A valid departure date and time is required." };
  }

  if (!arrivalTime) {
    return { error: "A valid arrival date and time is required." };
  }

  if (arrivalTime.getTime() <= departureTime.getTime()) {
    return { error: "Arrival must be after departure." };
  }

  if (typeof totalSeats !== "number" || !Number.isInteger(totalSeats) || totalSeats < 1) {
    return { error: "Total seats must be a whole number greater than 0." };
  }

  if (
    typeof availableSeats !== "number" ||
    !Number.isInteger(availableSeats) ||
    availableSeats < 0 ||
    availableSeats > totalSeats
  ) {
    return { error: "Available seats must be between 0 and total seats." };
  }

  if (typeof ticketPrice !== "number" || !Number.isFinite(ticketPrice) || ticketPrice <= 0) {
    return { error: "Ticket price must be greater than 0." };
  }

  if (!isTrainStatus(status)) {
    return { error: "Status must be active or cancelled." };
  }

  return {
    input: {
      trainName,
      trainNumber,
      trainType: value.trainType,
      from,
      to,
      departureTime,
      arrivalTime,
      totalSeats,
      availableSeats,
      ticketPrice,
      status,
    },
  };
}

function readQueryString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function getTrains(req: Request, res: Response) {
  const status = readQueryString(req.query.status);
  const date = readQueryString(req.query.date);

  if (status && !isTrainStatus(status)) {
    res.status(400).json({
      error: { code: "INVALID_STATUS", message: "Status must be active or cancelled." },
    });
    return;
  }

  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    res.status(400).json({
      error: { code: "INVALID_DATE", message: "Date must use YYYY-MM-DD." },
    });
    return;
  }

  const trains = await listTrains({
    from: readQueryString(req.query.from) || undefined,
    to: readQueryString(req.query.to) || undefined,
    date: date || undefined,
    status: isTrainStatus(status) ? status : undefined,
  });

  res.json({ data: trains });
}

export async function getTrainByIdController(req: Request, res: Response) {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  const train = await getTrainById(id);

  if (!train) {
    res.status(404).json({
      error: { code: "TRAIN_NOT_FOUND", message: "The requested train does not exist." },
    });
    return;
  }

  res.json({ data: train });
}

export async function createTrainController(req: Request, res: Response) {
  const parsed = parseTrainInput(req.body);

  if ("error" in parsed) {
    res.status(400).json({ error: { code: "INVALID_TRAIN", message: parsed.error } });
    return;
  }

  const train = await createTrain(parsed.input);

  res.status(201).json({ data: train });
}

export async function updateTrainController(req: Request, res: Response) {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  const parsed = parseTrainInput(req.body);

  if ("error" in parsed) {
    res.status(400).json({ error: { code: "INVALID_TRAIN", message: parsed.error } });
    return;
  }

  const train = await updateTrain(id, parsed.input);

  if (!train) {
    res.status(404).json({
      error: { code: "TRAIN_NOT_FOUND", message: "The requested train does not exist." },
    });
    return;
  }

  res.json({ data: train });
}

export async function deleteTrainController(req: Request, res: Response) {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  const deleted = await deleteTrain(id);

  if (!deleted) {
    res.status(404).json({
      error: { code: "TRAIN_NOT_FOUND", message: "The requested train does not exist." },
    });
    return;
  }

  res.status(204).send();
}
