import { ObjectId, type Filter, type WithId } from "mongodb";

import {
  trainCollection,
  type SeatClass,
  type SeatMapSeat,
  type Train,
  type TrainDto,
  type TrainInput,
  type TrainSeatMap,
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

/**
 * Standard Bangladesh Railway-style layout used when a train has no stored seat
 * classes. Counts are scaled to the train's total seats so every legacy train
 * still shows the Business / First / Second split instead of one huge coach.
 */
const STANDARD_SEAT_LAYOUT = [
  {
    code: "BUSINESS",
    name: "Business Class (AC)",
    categories: [
      { code: "BCCABIN", name: "AC Cabin", weight: 80, multiplier: 3.2 },
      { code: "BCCHAIR", name: "AC Chair", weight: 70, multiplier: 2.6 },
    ],
  },
  {
    code: "FIRST",
    name: "First Class (Non-AC)",
    categories: [
      { code: "FCABIN", name: "First Class Cabin", weight: 80, multiplier: 2.2 },
      { code: "FCHAIR", name: "First Class Chair", weight: 70, multiplier: 1.8 },
    ],
  },
  {
    code: "SECOND",
    name: "Second Class (Non-AC)",
    categories: [
      { code: "SCHAIR", name: "Shovan Chair", weight: 50, multiplier: 1.3 },
      { code: "BENCH", name: "Bench", weight: 50, multiplier: 1.15 },
      { code: "NORMAL", name: "Normal Seat", weight: 100, multiplier: 1 },
    ],
  },
] as const;

const STANDARD_LAYOUT_TYPES = STANDARD_SEAT_LAYOUT.reduce(
  (sum, seatClass) => sum + seatClass.categories.length,
  0,
);

/** Splits seats by weight and guarantees the parts add up to `total`. */
function allocateSeatCounts(total: number, weights: readonly number[]): number[] {
  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
  const exact = weights.map((weight) => (total * weight) / weightTotal);
  const counts = exact.map((value) => Math.floor(value));
  let remainder = total - counts.reduce((sum, value) => sum + value, 0);
  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((left, right) => right.fraction - left.fraction);

  for (let index = 0; remainder > 0; index = (index + 1) % order.length) {
    const target = order[index];

    if (target) {
      counts[target.index] = (counts[target.index] ?? 0) + 1;
    }

    remainder -= 1;
  }

  return counts;
}

/** Rounds a derived fare to a tidy 10 BDT and never goes below 1. */
function deriveFare(baseFare: number, multiplier: number) {
  return Math.max(1, Math.round((baseFare * multiplier) / 10) * 10);
}

export function normalizeSeatClasses(train: WithId<Train>): SeatClass[] {
  if (Array.isArray(train.seatClasses) && train.seatClasses.length > 0) {
    return train.seatClasses;
  }

  if (Array.isArray(train.seatCategories) && train.seatCategories.length > 0) {
    return [{ code: "GENERAL", name: "General", categories: train.seatCategories }];
  }

  if (train.totalSeats >= STANDARD_LAYOUT_TYPES) {
    const counts = allocateSeatCounts(
      train.totalSeats,
      STANDARD_SEAT_LAYOUT.flatMap((seatClass) =>
        seatClass.categories.map((category) => category.weight),
      ),
    );
    let cursor = 0;

    return STANDARD_SEAT_LAYOUT.map((seatClass) => ({
      code: seatClass.code,
      name: seatClass.name,
      categories: seatClass.categories.map((category) => {
        const seatCount = counts[cursor] ?? 0;
        cursor += 1;

        return {
          code: category.code,
          name: category.name,
          seatCount,
          fare: deriveFare(train.ticketPrice, category.multiplier),
        };
      }),
    }));
  }

  return [
    {
      code: "GENERAL",
      name: "General",
      categories: [
        {
          code: "GENERAL",
          name: "General",
          seatCount: train.totalSeats,
          fare: train.ticketPrice,
        },
      ],
    },
  ];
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
    seatClasses: normalizeSeatClasses(train),
    status: train.status,
    createdAt: toIsoString(train.createdAt),
    updatedAt: toIsoString(train.updatedAt),
  };
}

function hashString(value: string) {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

function createSeededRandom(seed: number) {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Seat statuses are derived until bookings are persisted per seat: the same
 * train always books the same seats, and exactly `total - available` seats are
 * marked booked. This will be replaced by real allocations when booking lands.
 *
 * Seat numbers run continuously inside each class: Business 1–150, First
 * 1–150, Second 1–200. Each seat type takes the next block of numbers, so
 * Cabin gets 1–80 and Chair gets 81–150.
 */
function buildSeatStatuses(
  trainId: string,
  classes: SeatClass[],
  availableSeats: number,
): SeatMapSeat[][] {
  const categorySeats: SeatMapSeat[][] = [];

  for (const seatClass of classes) {
    let seatNumber = 0;

    for (const category of seatClass.categories) {
      const seats: SeatMapSeat[] = [];

      for (let index = 0; index < category.seatCount; index += 1) {
        seatNumber += 1;
        seats.push({
          id: `${category.code}-${seatNumber}`,
          label: String(seatNumber),
          status: "available",
        });
      }

      categorySeats.push(seats);
    }
  }

  const seats = categorySeats.flat();

  if (seats.length === 0) {
    return categorySeats;
  }

  const available = Math.max(0, Math.min(availableSeats, seats.length));
  const bookedCount = seats.length - available;
  const order = seats.map((_, index) => index);
  const random = createSeededRandom(hashString(trainId));

  for (let index = order.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = order[index] as number;
    const swap = order[swapIndex] as number;
    order[index] = swap;
    order[swapIndex] = current;
  }

  const booked = new Set(order.slice(0, bookedCount));
  let cursor = 0;

  return categorySeats.map((category) =>
    category.map((seat) => {
      const isBooked = booked.has(cursor);
      cursor += 1;

      return isBooked ? { ...seat, status: "booked" as const } : seat;
    }),
  );
}

export async function getTrainSeatMap(id: string): Promise<TrainSeatMap | null> {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  const train = await trainCollection.findOne({ _id: new ObjectId(id) });

  if (!train) {
    return null;
  }

  const trainId = train._id.toHexString();
  const seatClasses = normalizeSeatClasses(train);
  const statusRows = buildSeatStatuses(trainId, seatClasses, train.availableSeats);
  let categoryIndex = 0;

  const mappedClasses = seatClasses.map((seatClass) => ({
    code: seatClass.code,
    name: seatClass.name,
    categories: seatClass.categories.map((category) => {
      const seats = statusRows[categoryIndex] ?? [];
      categoryIndex += 1;

      return {
        code: category.code,
        name: category.name,
        fare: category.fare,
        seatCount: seats.length,
        seats,
      };
    }),
  }));

  const totalSeats = mappedClasses.reduce(
    (sum, seatClass) =>
      sum + seatClass.categories.reduce((classSum, category) => classSum + category.seatCount, 0),
    0,
  );
  const available = mappedClasses.reduce(
    (sum, seatClass) =>
      sum +
      seatClass.categories.reduce(
        (classSum, category) =>
          classSum + category.seats.filter((seat) => seat.status === "available").length,
        0,
      ),
    0,
  );

  return {
    trainId,
    totalSeats,
    availableSeats: available,
    classes: mappedClasses,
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
