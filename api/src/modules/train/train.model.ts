import { db } from "@/config/db";
import type { ObjectId } from "mongodb";

export interface Train {
  _id?: ObjectId;
  trainName: string;
  trainNumber: string;
  trainType: "intercity" | "mail" | "commuter";
  from: string;
  to: string;
  departureTime: Date;
  arrivalTime: Date;
  totalSeats: number;
  availableSeats: number;
  ticketPrice: number;
  status: "active" | "cancelled";
  createdAt: Date;
  updatedAt: Date;
}

export const trainCollection = db.collection<Train>('trains')