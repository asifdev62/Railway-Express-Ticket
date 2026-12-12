"use client";

import type { ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fromDhakaDateTimeInput, toDateTimeLocalValue } from "@/lib/format";
import {
  trainStatusLabels,
  trainStatuses,
  trainTypeLabels,
  trainTypes,
  type Train,
  type TrainPayload,
  type TrainStatus,
  type TrainType,
} from "@/types/train";

export type TrainFormValues = {
  trainName: string;
  trainNumber: string;
  trainType: TrainType;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime: string;
  totalSeats: string;
  availableSeats: string;
  ticketPrice: string;
  status: TrainStatus;
};

export type TrainFormErrors = Partial<Record<keyof TrainFormValues, string>>;

export type TrainTextField = Exclude<keyof TrainFormValues, "trainType" | "status">;

export const initialTrainFormValues: TrainFormValues = {
  trainName: "",
  trainNumber: "",
  trainType: "intercity",
  from: "",
  to: "",
  departureTime: "",
  arrivalTime: "",
  totalSeats: "",
  availableSeats: "",
  ticketPrice: "",
  status: "active",
};

export function validateTrainForm(values: TrainFormValues): TrainFormErrors {
  const errors: TrainFormErrors = {};
  const trainName = values.trainName.trim();
  const trainNumber = values.trainNumber.trim();
  const from = values.from.trim();
  const to = values.to.trim();
  const totalSeats = Number(values.totalSeats);
  const availableSeats = Number(values.availableSeats);
  const ticketPrice = Number(values.ticketPrice);

  if (!trainName) {
    errors.trainName = "Enter the train name.";
  } else if (trainName.length < 2) {
    errors.trainName = "The train name must be at least 2 characters.";
  }

  if (!trainNumber) {
    errors.trainNumber = "Enter the train number.";
  } else if (!/^[A-Za-z0-9-]{2,20}$/.test(trainNumber)) {
    errors.trainNumber = "Use 2–20 letters, numbers, or dashes.";
  }

  if (!from) {
    errors.from = "Enter the departure station.";
  }

  if (!to) {
    errors.to = "Enter the arrival station.";
  } else if (from && from.toLowerCase() === to.toLowerCase()) {
    errors.to = "Arrival station must be different from departure station.";
  }

  if (!values.departureTime) {
    errors.departureTime = "Choose the departure date and time.";
  } else if (!fromDhakaDateTimeInput(values.departureTime)) {
    errors.departureTime = "Choose a valid departure date and time.";
  }

  if (!values.arrivalTime) {
    errors.arrivalTime = "Choose the arrival date and time.";
  } else if (!fromDhakaDateTimeInput(values.arrivalTime)) {
    errors.arrivalTime = "Choose a valid arrival date and time.";
  } else {
    const departure = fromDhakaDateTimeInput(values.departureTime);
    const arrival = fromDhakaDateTimeInput(values.arrivalTime);

    if (departure && arrival && new Date(arrival).getTime() <= new Date(departure).getTime()) {
      errors.arrivalTime = "Arrival must be after departure.";
    }
  }

  if (!values.totalSeats.trim()) {
    errors.totalSeats = "Enter the total number of seats.";
  } else if (!Number.isInteger(totalSeats) || totalSeats < 1) {
    errors.totalSeats = "Total seats must be a whole number greater than 0.";
  }

  if (!values.availableSeats.trim()) {
    errors.availableSeats = "Enter the available seat count.";
  } else if (!Number.isInteger(availableSeats) || availableSeats < 0) {
    errors.availableSeats = "Available seats must be 0 or more.";
  } else if (Number.isInteger(totalSeats) && totalSeats > 0 && availableSeats > totalSeats) {
    errors.availableSeats = "Available seats cannot exceed total seats.";
  }

  if (!values.ticketPrice.trim()) {
    errors.ticketPrice = "Enter the ticket price.";
  } else if (!Number.isFinite(ticketPrice) || ticketPrice <= 0) {
    errors.ticketPrice = "Ticket price must be greater than 0.";
  }

  return errors;
}

export function toTrainFormValues(train: Train): TrainFormValues {
  return {
    trainName: train.trainName,
    trainNumber: train.trainNumber,
    trainType: train.trainType,
    from: train.from,
    to: train.to,
    departureTime: toDateTimeLocalValue(train.departureTime),
    arrivalTime: toDateTimeLocalValue(train.arrivalTime),
    totalSeats: String(train.totalSeats),
    availableSeats: String(train.availableSeats),
    ticketPrice: String(train.ticketPrice),
    status: train.status,
  };
}

export function toTrainPayload(values: TrainFormValues): TrainPayload {
  const departureTime = fromDhakaDateTimeInput(values.departureTime);
  const arrivalTime = fromDhakaDateTimeInput(values.arrivalTime);

  if (!departureTime || !arrivalTime) {
    throw new Error("Train times must be valid before saving.");
  }

  return {
    trainName: values.trainName.trim(),
    trainNumber: values.trainNumber.trim(),
    trainType: values.trainType,
    from: values.from.trim(),
    to: values.to.trim(),
    departureTime,
    arrivalTime,
    totalSeats: Number(values.totalSeats),
    availableSeats: Number(values.availableSeats),
    ticketPrice: Number(values.ticketPrice),
    status: values.status,
  };
}

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor} className="text-rail-ink">
        {label}
      </Label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-xs font-medium text-rail-red">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TrainFields({
  values,
  errors,
  onTextChange,
  onTrainTypeChange,
  onStatusChange,
}: {
  values: TrainFormValues;
  errors: TrainFormErrors;
  onTextChange: (field: TrainTextField, value: string) => void;
  onTrainTypeChange: (value: TrainType) => void;
  onStatusChange: (value: TrainStatus) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Train name" htmlFor="trainName" error={errors.trainName}>
          <Input
            id="trainName"
            value={values.trainName}
            onChange={(event) => onTextChange("trainName", event.target.value)}
            placeholder="e.g. Subarna Express"
            autoComplete="off"
            aria-invalid={Boolean(errors.trainName)}
            aria-describedby={errors.trainName ? "trainName-error" : undefined}
            className="h-10 border-rail-border bg-white"
          />
        </Field>

        <Field label="Train number" htmlFor="trainNumber" error={errors.trainNumber}>
          <Input
            id="trainNumber"
            value={values.trainNumber}
            onChange={(event) => onTextChange("trainNumber", event.target.value)}
            placeholder="e.g. 701"
            autoComplete="off"
            aria-invalid={Boolean(errors.trainNumber)}
            aria-describedby={errors.trainNumber ? "trainNumber-error" : undefined}
            className="h-10 border-rail-border bg-white"
          />
        </Field>

        <Field label="Train type" htmlFor="trainType" error={errors.trainType}>
          <Select
            value={values.trainType}
            onValueChange={(value) => onTrainTypeChange(value as TrainType)}
          >
            <SelectTrigger
              id="trainType"
              aria-invalid={Boolean(errors.trainType)}
              className="h-10 w-full border-rail-border bg-white"
            >
              <SelectValue>
                {(value) => trainTypeLabels[value as TrainType] ?? "Select train type"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {trainTypes.map((type) => (
                <SelectItem key={type} value={type}>
                  {trainTypeLabels[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Status" htmlFor="status" error={errors.status}>
          <Select
            value={values.status}
            onValueChange={(value) => onStatusChange(value as TrainStatus)}
          >
            <SelectTrigger
              id="status"
              aria-invalid={Boolean(errors.status)}
              className="h-10 w-full border-rail-border bg-white"
            >
              <SelectValue>
                {(value) => trainStatusLabels[value as TrainStatus] ?? "Select status"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {trainStatuses.map((status) => (
                <SelectItem key={status} value={status}>
                  {trainStatusLabels[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="From station" htmlFor="from" error={errors.from}>
          <Input
            id="from"
            value={values.from}
            onChange={(event) => onTextChange("from", event.target.value)}
            placeholder="e.g. Dhaka"
            autoComplete="off"
            aria-invalid={Boolean(errors.from)}
            aria-describedby={errors.from ? "from-error" : undefined}
            className="h-10 border-rail-border bg-white"
          />
        </Field>

        <Field label="To station" htmlFor="to" error={errors.to}>
          <Input
            id="to"
            value={values.to}
            onChange={(event) => onTextChange("to", event.target.value)}
            placeholder="e.g. Chattogram"
            autoComplete="off"
            aria-invalid={Boolean(errors.to)}
            aria-describedby={errors.to ? "to-error" : undefined}
            className="h-10 border-rail-border bg-white"
          />
        </Field>

        <Field label="Departure date and time" htmlFor="departureTime" error={errors.departureTime}>
          <Input
            id="departureTime"
            type="datetime-local"
            value={values.departureTime}
            onChange={(event) => onTextChange("departureTime", event.target.value)}
            aria-invalid={Boolean(errors.departureTime)}
            aria-describedby={errors.departureTime ? "departureTime-error" : undefined}
            className="h-10 border-rail-border bg-white"
          />
        </Field>

        <Field label="Arrival date and time" htmlFor="arrivalTime" error={errors.arrivalTime}>
          <Input
            id="arrivalTime"
            type="datetime-local"
            value={values.arrivalTime}
            onChange={(event) => onTextChange("arrivalTime", event.target.value)}
            aria-invalid={Boolean(errors.arrivalTime)}
            aria-describedby={errors.arrivalTime ? "arrivalTime-error" : undefined}
            className="h-10 border-rail-border bg-white"
          />
        </Field>
      </div>

      <p className="text-xs text-rail-ink-muted">
        Departure and arrival times are in Bangladesh time (UTC+6).
      </p>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Total seats" htmlFor="totalSeats" error={errors.totalSeats}>
          <Input
            id="totalSeats"
            type="number"
            min="1"
            step="1"
            value={values.totalSeats}
            onChange={(event) => onTextChange("totalSeats", event.target.value)}
            placeholder="e.g. 500"
            aria-invalid={Boolean(errors.totalSeats)}
            aria-describedby={errors.totalSeats ? "totalSeats-error" : undefined}
            className="h-10 border-rail-border bg-white"
          />
        </Field>

        <Field label="Available seats" htmlFor="availableSeats" error={errors.availableSeats}>
          <Input
            id="availableSeats"
            type="number"
            min="0"
            step="1"
            value={values.availableSeats}
            onChange={(event) => onTextChange("availableSeats", event.target.value)}
            placeholder="e.g. 500"
            aria-invalid={Boolean(errors.availableSeats)}
            aria-describedby={errors.availableSeats ? "availableSeats-error" : undefined}
            className="h-10 border-rail-border bg-white"
          />
        </Field>

        <Field label="Ticket price (BDT)" htmlFor="ticketPrice" error={errors.ticketPrice}>
          <Input
            id="ticketPrice"
            type="number"
            min="1"
            step="1"
            value={values.ticketPrice}
            onChange={(event) => onTextChange("ticketPrice", event.target.value)}
            placeholder="e.g. 750"
            aria-invalid={Boolean(errors.ticketPrice)}
            aria-describedby={errors.ticketPrice ? "ticketPrice-error" : undefined}
            className="h-10 border-rail-border bg-white"
          />
        </Field>
      </div>
    </div>
  );
}
