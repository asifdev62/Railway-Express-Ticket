import { ObjectId, type Filter, type WithId } from "mongodb";

import {
  trainCollection,
  type Train,
  type TrainDto,
  type TrainInput,
  type TrainStatus,
} from "./train.model";

export interface ListTrainsFilters {
  from?: string;
  to?: string;
  date?: string;
  status?: TrainStatus;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toIsoString(value: Date | string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function toTrainDto(train: WithId<Train>): TrainDto {
  return {
    id: train._id.toHexString(),
    trainName: train.trainName,
    trainNumber: train.trainNumber,
    trainType: train.trainType,
    from: train.from,
    to: train.to,
    departureTime: toIsoString(train.departureTime) ?? "",
    arrivalTime: toIsoString(train.arrivalTime) ?? "",
    totalSeats: train.totalSeats,
    availableSeats: train.availableSeats,
    ticketPrice: train.ticketPrice,
    status: train.status,
    createdAt: toIsoString(train.createdAt),
    updatedAt: toIsoString(train.updatedAt),
  };
}

function departureTimestamp(value: string) {
  const time = new Date(value).getTime();

  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
}

export async function listTrains(filters: ListTrainsFilters): Promise<TrainDto[]> {
  const filter: Filter<Train> = {};

  if (filters.from) {
    filter.from = { $regex: escapeRegExp(filters.from), $options: "i" };
  }

  if (filters.to) {
    filter.to = { $regex: escapeRegExp(filters.to), $options: "i" };
  }

  if (filters.status) {
    filter.status = filters.status;
  }

  if (filters.date) {
    // Train schedules are displayed in Bangladesh time (UTC+6, no DST).
    const start = new Date(`${filters.date}T00:00:00.000+06:00`);

    if (!Number.isNaN(start.getTime())) {
      const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

      // Older records may store ISO date strings instead of BSON dates.
      filter.$or = [
        { departureTime: { $gte: start, $lt: end } },
        { departureTime: { $gte: start.toISOString(), $lt: end.toISOString() } },
      ];
    }
  }

  const trains = await trainCollection.find(filter).toArray();

  // Sort in application code so legacy ISO-string records and BSON dates
  // interleave chronologically.
  return trains
    .map(toTrainDto)
    .sort(
      (left, right) =>
        departureTimestamp(left.departureTime) - departureTimestamp(right.departureTime),
    );
}

export async function getTrainById(id: string): Promise<TrainDto | null> {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  const train = await trainCollection.findOne({ _id: new ObjectId(id) });

  return train ? toTrainDto(train) : null;
}

export async function createTrain(input: TrainInput): Promise<TrainDto> {
  const now = new Date();
  const document: Train = { ...input, createdAt: now, updatedAt: now };
  const result = await trainCollection.insertOne(document);

  return toTrainDto({ ...document, _id: result.insertedId });
}

export async function updateTrain(id: string, input: TrainInput): Promise<TrainDto | null> {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  const updated = await trainCollection.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...input, updatedAt: new Date() } },
    { returnDocument: "after" },
  );

  return updated ? toTrainDto(updated) : null;
}

export async function deleteTrain(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) {
    return false;
  }

  const result = await trainCollection.deleteOne({ _id: new ObjectId(id) });

  return result.deletedCount > 0;
}
