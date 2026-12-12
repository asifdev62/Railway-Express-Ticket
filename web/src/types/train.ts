export const trainTypes = ["intercity", "mail", "commuter"] as const;

export type TrainType = (typeof trainTypes)[number];

export const trainStatuses = ["active", "cancelled"] as const;

export type TrainStatus = (typeof trainStatuses)[number];

export const trainTypeLabels: Record<TrainType, string> = {
  intercity: "Intercity",
  mail: "Mail",
  commuter: "Commuter",
};

export const trainStatusLabels: Record<TrainStatus, string> = {
  active: "Active",
  cancelled: "Cancelled",
};

export interface Train {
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

export interface TrainPayload {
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
}
