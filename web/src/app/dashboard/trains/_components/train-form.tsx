"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { CheckCircle2, Info, TrainFront } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const trainTypes = [
  { value: "intercity", label: "Intercity" },
  { value: "mail", label: "Mail" },
  { value: "commuter", label: "Commuter" },
] as const;

const trainStatuses = [
  { value: "active", label: "Active" },
  { value: "cancelled", label: "Cancelled" },
] as const;

type TrainType = (typeof trainTypes)[number]["value"];
type TrainStatus = (typeof trainStatuses)[number]["value"];

type TrainFormValues = {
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

type TrainFormErrors = Partial<Record<keyof TrainFormValues, string>>;

const initialValues: TrainFormValues = {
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

const trainTypeLabels: Record<TrainType, string> = {
  intercity: "Intercity",
  mail: "Mail",
  commuter: "Commuter",
};

const trainStatusLabels: Record<TrainStatus, string> = {
  active: "Active",
  cancelled: "Cancelled",
};

function validate(values: TrainFormValues): TrainFormErrors {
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
  }

  if (!values.arrivalTime) {
    errors.arrivalTime = "Choose the arrival date and time.";
  } else if (values.departureTime) {
    const departure = new Date(values.departureTime).getTime();
    const arrival = new Date(values.arrivalTime).getTime();

    if (Number.isFinite(departure) && Number.isFinite(arrival) && arrival <= departure) {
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

function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor} className="text-rail-ink">
        {label}
      </Label>
      {children}
      {hint && !error ? <p className="text-xs text-rail-ink-muted">{hint}</p> : null}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-xs font-medium text-rail-red">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TrainForm() {
  const [values, setValues] = useState<TrainFormValues>(initialValues);
  const [errors, setErrors] = useState<TrainFormErrors>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  function updateField<Key extends keyof TrainFormValues>(field: Key, value: TrainFormValues[Key]) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!(field in current)) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });
    setFeedback(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validate(values);
    setErrors(nextErrors);
    setFeedback(null);

    const firstInvalidField = Object.keys(nextErrors)[0];

    if (firstInvalidField) {
      document.getElementById(firstInvalidField)?.focus();
      return;
    }

    setFeedback(
      "Train details are valid. Nothing was saved — database submission is not connected yet.",
    );
  }

  function handleReset() {
    setValues(initialValues);
    setErrors({});
    setFeedback(null);
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-rail-blue">
          <TrainFront className="size-3.5" aria-hidden="true" />
          Operator
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-rail-ink sm:text-3xl">Add a train</h1>
        <p className="max-w-2xl text-sm leading-6 text-rail-ink-muted">
          Capture the train, route, schedule, and seat details an operator needs. This form is not
          connected to the database yet, so nothing will be saved.
        </p>
      </header>

      <Card className="gap-5 border border-rail-border bg-rail-paper py-5 ring-0">
        <CardHeader>
          <CardTitle className="text-base text-rail-ink">Train information</CardTitle>
          <CardDescription>
            Fields follow the train record. Required fields are validated before the form can pass.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form id="train-form" onSubmit={handleSubmit} className="space-y-5" noValidate>
            {feedback ? (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-lg border border-rail-green/20 bg-rail-green/5 px-3.5 py-3 text-sm text-rail-green-dark"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p>{feedback}</p>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Train name" htmlFor="trainName" error={errors.trainName}>
                <Input
                  id="trainName"
                  value={values.trainName}
                  onChange={(event) => updateField("trainName", event.target.value)}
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
                  onChange={(event) => updateField("trainNumber", event.target.value)}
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
                  onValueChange={(value) => updateField("trainType", value as TrainType)}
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
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Status" htmlFor="status" error={errors.status}>
                <Select
                  value={values.status}
                  onValueChange={(value) => updateField("status", value as TrainStatus)}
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
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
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
                  onChange={(event) => updateField("from", event.target.value)}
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
                  onChange={(event) => updateField("to", event.target.value)}
                  placeholder="e.g. Chattogram"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.to)}
                  aria-describedby={errors.to ? "to-error" : undefined}
                  className="h-10 border-rail-border bg-white"
                />
              </Field>

              <Field
                label="Departure date and time"
                htmlFor="departureTime"
                error={errors.departureTime}
              >
                <Input
                  id="departureTime"
                  type="datetime-local"
                  value={values.departureTime}
                  onChange={(event) => updateField("departureTime", event.target.value)}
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
                  onChange={(event) => updateField("arrivalTime", event.target.value)}
                  aria-invalid={Boolean(errors.arrivalTime)}
                  aria-describedby={errors.arrivalTime ? "arrivalTime-error" : undefined}
                  className="h-10 border-rail-border bg-white"
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Total seats" htmlFor="totalSeats" error={errors.totalSeats}>
                <Input
                  id="totalSeats"
                  type="number"
                  min="1"
                  step="1"
                  value={values.totalSeats}
                  onChange={(event) => updateField("totalSeats", event.target.value)}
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
                  onChange={(event) => updateField("availableSeats", event.target.value)}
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
                  onChange={(event) => updateField("ticketPrice", event.target.value)}
                  placeholder="e.g. 750"
                  aria-invalid={Boolean(errors.ticketPrice)}
                  aria-describedby={errors.ticketPrice ? "ticketPrice-error" : undefined}
                  className="h-10 border-rail-border bg-white"
                />
              </Field>
            </div>
          </form>
        </CardContent>

        <CardFooter className="flex-col items-stretch gap-3 border-rail-border bg-rail-cream/40 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-1.5 text-xs leading-5 text-rail-ink-muted">
            <Info className="mt-0.5 size-3.5 shrink-0 text-rail-blue" aria-hidden="true" />
            Submission is a local validation only. The database endpoint will be wired later.
          </p>
          <div className="flex gap-2 sm:shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              className="h-10 border-rail-border px-4 text-sm font-semibold text-rail-ink hover:bg-rail-cream"
            >
              Reset
            </Button>
            <Button
              type="submit"
              form="train-form"
              className={cn(
                "h-10 bg-rail-blue px-5 text-sm font-semibold text-white",
                "hover:bg-rail-blue-dark focus-visible:ring-rail-blue",
              )}
            >
              Save train
            </Button>
          </div>
        </CardFooter>
      </Card>
    </section>
  );
}
