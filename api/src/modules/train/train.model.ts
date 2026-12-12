import { db } from "@/config/db";
import type { ObjectId } from "mongodb";

export const trainTypes = ["intercity", "mail", "commuter"] as const;
export type TrainType = (typeof trainTypes)[number];

export const trainStatuses = ["active", "cancelled"] as const;
export type TrainStatus = (typeof trainStatuses)[number];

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
  status: TrainStatus;
}

export const trainCollection = db.collection<Train>("trains");
