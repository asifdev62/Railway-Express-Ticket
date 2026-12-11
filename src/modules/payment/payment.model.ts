import { db } from "@/config/db";
import type { ObjectId } from "mongodb";

export interface Payment {
  _id?: ObjectId;
  userId: ObjectId;
  bookingId: ObjectId;
  transactionId: string;
  amount: number;
  currency: "BDT";
  paymentMethod: "bkash" | "nagad" | "card" | "online";
  paymentStatus: "pending" | "completed" | "failed" | "refunded";
  paymentDate?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export const paymentCollection = db.collection<Payment>("payment");
