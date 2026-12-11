import type { Train } from "./train.model";

const loadAllTrains = async(): Promise<Train[]> =>{
    return fakeTrains;
}

const fakeTrains: Train[] = [
  {
    trainName: "Subarna Express",
    trainNumber: "701",
    trainType: "intercity",
    from: "Dhaka",
    to: "Chattogram",
    departureTime: new Date("2026-12-15T07:00:00.000Z"),
    arrivalTime: new Date("2026-12-15T12:00:00.000Z"),
    totalSeats: 500,
    availableSeats: 450,
    ticketPrice: 500,
    status: "active",
    createdAt: new Date("2026-12-11T12:00:00.000Z"),
    updatedAt: new Date("2026-12-11T12:00:00.000Z"),
  },
  {
    trainName: "Ekota Express",
    trainNumber: "705",
    trainType: "intercity",
    from: "Dhaka",
    to: "Dinajpur",
    departureTime: new Date("2026-12-16T10:00:00.000Z"),
    arrivalTime: new Date("2026-12-16T19:30:00.000Z"),
    totalSeats: 450,
    availableSeats: 380,
    ticketPrice: 650,
    status: "active",
    createdAt: new Date("2026-12-11T12:00:00.000Z"),
    updatedAt: new Date("2026-12-11T12:00:00.000Z"),
  },
  {
    trainName: "Mohanagar Express",
    trainNumber: "721",
    trainType: "intercity",
    from: "Dhaka",
    to: "Chattogram",
    departureTime: new Date("2026-12-17T21:00:00.000Z"),
    arrivalTime: new Date("2026-12-18T04:30:00.000Z"),
    totalSeats: 400,
    availableSeats: 320,
    ticketPrice: 550,
    status: "active",
    createdAt: new Date("2026-12-11T12:00:00.000Z"),
    updatedAt: new Date("2026-12-11T12:00:00.000Z"),
  },
];


export function getAllTrains(): Train[] {
  return fakeTrains;
}
export default  {
    loadAllTrains
}