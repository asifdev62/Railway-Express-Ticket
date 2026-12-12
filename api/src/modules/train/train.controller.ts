import type { Request, Response } from "express";

import {
  isTrainStatus,
  isTrainType,
  type SeatCategory,
  type SeatClass,
  type TrainInput,
} from "./train.model";
import {
  createTrain,
  deleteTrain,
  getTrainById,
  getTrainSeatMap,
  listTrains,
  updateTrain,
} from "./train.service";

const MAX_SEAT_CLASSES = 5;
const MAX_SEAT_TYPES_PER_CLASS = 8;
const MAX_SEATS_PER_CATEGORY = 500;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toCode(name: string, fallbackPrefix: string, index: number) {
  const base = name
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 12);

  return base.length >= 2 ? base : `${fallbackPrefix}${index + 1}`;
}

function parseSeatCategories(
  value: unknown,
  seatClassName: string,
  usedCodes: Set<string>,
): { categories: SeatCategory[] } | { error: string } {
  if (!Array.isArray(value) || value.length === 0) {
    return { error: `Seat class "${seatClassName}" needs at least one seat type.` };
  }

  if (value.length > MAX_SEAT_TYPES_PER_CLASS) {
    return {
      error: `Seat class "${seatClassName}" can have at most ${MAX_SEAT_TYPES_PER_CLASS} seat types.`,
    };
  }

  const categories: SeatCategory[] = [];

  for (const [index, raw] of value.entries()) {
    if (!isRecord(raw)) {
      return { error: `Seat type ${index + 1} in "${seatClassName}" must be an object.` };
    }

    const name = typeof raw.name === "string" ? raw.name.trim() : "";

    if (name.length < 2 || name.length > 40) {
      return {
        error: `Seat type ${index + 1} in "${seatClassName}" needs a name of 2–40 characters.`,
      };
    }

    const explicitCode =
      typeof raw.code === "string" && raw.code.trim() ? raw.code.trim().toUpperCase() : undefined;
    let code = explicitCode ?? toCode(name, "SEAT", index);

    if (!/^[A-Z0-9]{2,12}$/.test(code)) {
      return {
        error: `Seat type "${name}" code must use 2–12 letters or numbers.`,
      };
    }

    let suffix = 2;

    while (usedCodes.has(code)) {
      if (explicitCode) {
        return { error: `Seat type code "${code}" is used more than once.` };
      }

      code = `${toCode(name, "SEAT", index).slice(0, 10)}${suffix}`;
      suffix += 1;
    }

    usedCodes.add(code);

    const seatCount = raw.seatCount;

    if (
      typeof seatCount !== "number" ||
      !Number.isInteger(seatCount) ||
      seatCount < 1 ||
      seatCount > MAX_SEATS_PER_CATEGORY
    ) {
      return {
        error: `Seat type "${name}" needs a whole number of seats between 1 and ${MAX_SEATS_PER_CATEGORY}.`,
      };
    }

    const fare = raw.fare;

    if (typeof fare !== "number" || !Number.isInteger(fare) || fare < 1) {
      return { error: `Seat type "${name}" needs a fare of at least 1 BDT.` };
    }

    categories.push({ code, name, seatCount, fare });
  }

  return { categories };
}

function parseSeatClasses(
  value: unknown,
  totalSeats: number,
  ticketPrice: number,
): { classes: SeatClass[] } | { error: string } {
  if (value === undefined || value === null) {
    return {
      classes: [
        {
          code: "GENERAL",
          name: "General",
          categories: [
            { code: "GENERAL", name: "General", seatCount: totalSeats, fare: ticketPrice },
          ],
        },
      ],
    };
  }

  if (!Array.isArray(value) || value.length === 0) {
    return { error: "Add at least one seat class." };
  }

  if (value.length > MAX_SEAT_CLASSES) {
    return { error: `Use at most ${MAX_SEAT_CLASSES} seat classes.` };
  }

  const classes: SeatClass[] = [];
  const classCodes = new Set<string>();
  const categoryCodes = new Set<string>();

  for (const [classIndex, rawClass] of value.entries()) {
    if (!isRecord(rawClass)) {
      return { error: `Seat class ${classIndex + 1} must be an object.` };
    }

    const name = typeof rawClass.name === "string" ? rawClass.name.trim() : "";

    if (name.length < 2 || name.length > 40) {
      return { error: `Seat class ${classIndex + 1} needs a name of 2–40 characters.` };
    }

    const explicitCode =
      typeof rawClass.code === "string" && rawClass.code.trim()
        ? rawClass.code.trim().toUpperCase()
        : undefined;
    let code = explicitCode ?? toCode(name, "CLASS", classIndex);

    if (!/^[A-Z0-9]{2,12}$/.test(code)) {
      return { error: `Seat class "${name}" code must use 2–12 letters or numbers.` };
    }

    let suffix = 2;

    while (classCodes.has(code)) {
      if (explicitCode) {
        return { error: `Seat class code "${code}" is used more than once.` };
      }

      code = `${toCode(name, "CLASS", classIndex).slice(0, 10)}${suffix}`;
      suffix += 1;
    }

    classCodes.add(code);

    const parsedCategories = parseSeatCategories(rawClass.categories, name, categoryCodes);

    if ("error" in parsedCategories) {
      return { error: parsedCategories.error };
    }

    classes.push({ code, name, categories: parsedCategories.categories });
  }

  const seatsAcrossClasses = classes.reduce(
    (classSum, seatClass) =>
      classSum + seatClass.categories.reduce((sum, category) => sum + category.seatCount, 0),
    0,
  );

  if (seatsAcrossClasses !== totalSeats) {
    return {
      error: `Seat types add up to ${seatsAcrossClasses} seats, but total seats is ${totalSeats}.`,
    };
  }

  return { classes };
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

  const parsedClasses = parseSeatClasses(value.seatClasses, totalSeats, ticketPrice);

  if ("error" in parsedClasses) {
    return { error: parsedClasses.error };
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
      seatClasses: parsedClasses.classes,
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

export async function getTrainSeatMapController(req: Request, res: Response) {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  const seatMap = await getTrainSeatMap(id);

  if (!seatMap) {
    res.status(404).json({
      error: { code: "TRAIN_NOT_FOUND", message: "The requested train does not exist." },
    });
    return;
  }

  res.json({ data: seatMap });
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
