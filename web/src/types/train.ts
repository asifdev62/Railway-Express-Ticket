export const trainTypes = ["intercity", "mail", "commuter"] as const;

export type TrainType = (typeof trainTypes)[number];

export const trainStatuses = ["active", "cancelled"] as const;

export type TrainStatus = (typeof trainStatuses)[number];

export const seatStatuses = ["available", "booked"] as const;

export type SeatStatus = (typeof seatStatuses)[number];

export const trainTypeLabels: Record<TrainType, string> = {
  intercity: "Intercity",
  mail: "Mail",
  commuter: "Commuter",
};

export const trainStatusLabels: Record<TrainStatus, string> = {
  active: "Active",
  cancelled: "Cancelled",
};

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
  seatClasses: SeatClass[];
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
  seatClasses: SeatClass[];
  status: TrainStatus;
}
