import { db } from "@/config/db";
import type { ObjectId } from "mongodb";

export const trainTypes = ["intercity", "mail", "commuter"] as const;
export type TrainType = (typeof trainTypes)[number];

export const trainStatuses = ["active", "cancelled"] as const;
export type TrainStatus = (typeof trainStatuses)[number];

export const seatStatuses = ["available", "booked"] as const;
export type SeatStatus = (typeof seatStatuses)[number];

/** A seat type inside a main class, e.g. "AC Chair" inside "Air Conditioned". */
export interface SeatCategory {
  code: string;
  name: string;
  seatCount: number;
  fare: number;
}

/** A main travel class, e.g. "Air Conditioned", "First Class", "Second Class". */
export interface SeatClass {
  code: string;
  name: string;
  categories: SeatCategory[];
}

export interface SeatMapSeat {
  id: string;
  label: string;
  status: SeatStatus;
}

export interface SeatMapCategory {
  code: string;
  name: string;
  fare: number;
  seatCount: number;
  seats: SeatMapSeat[];
}

export interface SeatMapClass {
  code: string;
  name: string;
  categories: SeatMapCategory[];
}

export interface TrainSeatMap {
  trainId: string;
  totalSeats: number;
  availableSeats: number;
  classes: SeatMapClass[];
}

export function isTrainType(value: unknown): value is TrainType {
  return typeof value === "string" && (trainTypes as readonly string[]).includes(value);
}

export function isTrainStatus(value: unknown): value is TrainStatus {
  return typeof value === "string" && (trainStatuses as readonly string[]).includes(value);
}

export interface Train {
  _id?: ObjectId;
  trainName: string;
  trainNumber: string;
  trainType: TrainType;
  from: string;
  to: string;
  departureTime: Date | string;
  arrivalTime: Date | string;
  totalSeats: number;
  availableSeats: number;
  ticketPrice: number;
  seatClasses?: SeatClass[];
  /** Legacy flat categories from before seat classes existed. */
  seatCategories?: SeatCategory[];
  status: TrainStatus;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface TrainDto {
  id: string;
  trainName: string;
  trainNumber: string;
  trainType: TrainType;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime: string;
  totalSeats: number;
  availableSeats: number;
  ticketPrice: number;
  seatClasses: SeatClass[];
  status: TrainStatus;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface TrainInput {
  trainName: string;
  trainNumber: string;
  trainType: TrainType;
  from: string;
  to: string;
  departureTime: Date;
  arrivalTime: Date;
  totalSeats: number;
  availableSeats: number;
  ticketPrice: number;
  seatClasses: SeatClass[];
  status: TrainStatus;
}

export const trainCollection = db.collection<Train>("trains");
