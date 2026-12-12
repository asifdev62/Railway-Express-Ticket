"use client";

import type { ReactNode } from "react";
import { Layers, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, fromDhakaDateTimeInput, toDateTimeLocalValue } from "@/lib/format";
import {
  trainStatusLabels,
  trainStatuses,
  trainTypeLabels,
  trainTypes,
  type SeatClass,
  type Train,
  type TrainPayload,
  type TrainStatus,
  type TrainType,
} from "@/types/train";

export const MAX_SEAT_CLASSES = 5;
export const MAX_SEAT_TYPES_PER_CLASS = 8;
export const MAX_SEATS_PER_CATEGORY = 500;

export type SeatTypeFormValue = {
  code: string;
  name: string;
  seatCount: string;
  fare: string;
};

export type SeatClassFormValue = {
  code: string;
  name: string;
  seatTypes: SeatTypeFormValue[];
};

export type TrainFormValues = {
  trainName: string;
  trainNumber: string;
  trainType: TrainType;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime: string;
  availableSeats: string;
  seatClasses: SeatClassFormValue[];
  status: TrainStatus;
};

export type SeatTypeErrors = Partial<Record<"name" | "seatCount" | "fare", string>>;

export type SeatClassErrors = {
  name?: string;
  seatTypes?: Record<number, SeatTypeErrors>;
  summary?: string;
};

export type TrainFormErrors = Partial<Record<keyof TrainFormValues, string>> & {
  seatClassErrors?: Record<number, SeatClassErrors>;
};

export type TrainTextField = Exclude<keyof TrainFormValues, "trainType" | "status" | "seatClasses">;

export const initialTrainFormValues: TrainFormValues = {
  trainName: "",
  trainNumber: "",
  trainType: "intercity",
  from: "",
  to: "",
  departureTime: "",
  arrivalTime: "",
  availableSeats: "",
  seatClasses: [
    {
      code: "BUSINESS",
      name: "Business Class (AC)",
      seatTypes: [
        { code: "BCCABIN", name: "AC Cabin", seatCount: "80", fare: "1800" },
        { code: "BCCHAIR", name: "AC Chair", seatCount: "70", fare: "1200" },
      ],
    },
    {
      code: "FIRST",
      name: "First Class (Non-AC)",
      seatTypes: [
        { code: "FCABIN", name: "First Class Cabin", seatCount: "80", fare: "1100" },
        { code: "FCHAIR", name: "First Class Chair", seatCount: "70", fare: "800" },
      ],
    },
    {
      code: "SECOND",
      name: "Second Class (Non-AC)",
      seatTypes: [
        { code: "SCHAIR", name: "Shovan Chair", seatCount: "50", fare: "450" },
        { code: "BENCH", name: "Bench", seatCount: "50", fare: "350" },
        { code: "NORMAL", name: "Normal Seat", seatCount: "100", fare: "250" },
      ],
    },
  ],
  status: "active",
};

function sumSeats(classes: SeatClassFormValue[]) {
  return classes.reduce(
    (classSum, seatClass) =>
      classSum +
      seatClass.seatTypes.reduce((sum, seatType) => {
        const seatCount = Number(seatType.seatCount.trim());

        return Number.isInteger(seatCount) && seatCount > 0 ? sum + seatCount : sum;
      }, 0),
    0,
  );
}

function allFares(classes: SeatClassFormValue[]) {
  return classes.flatMap((seatClass) =>
    seatClass.seatTypes
      .map((seatType) => Number(seatType.fare.trim()))
      .filter((fare) => Number.isInteger(fare) && fare > 0),
  );
}

export function validateTrainForm(values: TrainFormValues): TrainFormErrors {
  const errors: TrainFormErrors = {};
  const trainName = values.trainName.trim();
  const trainNumber = values.trainNumber.trim();
  const from = values.from.trim();
  const to = values.to.trim();
  const availableSeats = Number(values.availableSeats);
  const totalSeats = sumSeats(values.seatClasses);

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

  if (values.seatClasses.length === 0) {
    errors.seatClasses = "Add at least one seat class.";
  }

  const seatClassErrors: Record<number, SeatClassErrors> = {};

  values.seatClasses.forEach((seatClass, classIndex) => {
    const classErrors: SeatClassErrors = {};
    const className = seatClass.name.trim();

    if (!className) {
      classErrors.name = "Enter a class name.";
    } else if (className.length < 2 || className.length > 40) {
      classErrors.name = "Use 2–40 characters.";
    }

    if (seatClass.seatTypes.length === 0) {
      classErrors.summary = "Add at least one seat type.";
    }

    const seatTypes: Record<number, SeatTypeErrors> = {};

    seatClass.seatTypes.forEach((seatType, seatTypeIndex) => {
      const row: SeatTypeErrors = {};
      const name = seatType.name.trim();
      const seatCount = Number(seatType.seatCount.trim());
      const fare = Number(seatType.fare.trim());

      if (!name) {
        row.name = "Enter a seat type name.";
      } else if (name.length < 2 || name.length > 40) {
        row.name = "Use 2–40 characters.";
      }

      if (!seatType.seatCount.trim()) {
        row.seatCount = "Enter the seat count.";
      } else if (
        !Number.isInteger(seatCount) ||
        seatCount < 1 ||
        seatCount > MAX_SEATS_PER_CATEGORY
      ) {
        row.seatCount = `Use 1–${MAX_SEATS_PER_CATEGORY} seats.`;
      }

      if (!seatType.fare.trim()) {
        row.fare = "Enter the fare.";
      } else if (!Number.isInteger(fare) || fare < 1) {
        row.fare = "Fare must be at least 1 BDT.";
      }

      if (Object.keys(row).length > 0) {
        seatTypes[seatTypeIndex] = row;
      }
    });

    if (Object.keys(seatTypes).length > 0) {
      classErrors.seatTypes = seatTypes;
    }

    if (Object.keys(classErrors).length > 0) {
      seatClassErrors[classIndex] = classErrors;
    }
  });

  if (Object.keys(seatClassErrors).length > 0) {
    errors.seatClassErrors = seatClassErrors;
    errors.seatClasses = "Fix the highlighted seat class and seat type fields.";
  }

  if (!values.availableSeats.trim()) {
    errors.availableSeats = "Enter the available seat count.";
  } else if (!Number.isInteger(availableSeats) || availableSeats < 0) {
    errors.availableSeats = "Available seats must be 0 or more.";
  } else if (totalSeats > 0 && availableSeats > totalSeats) {
    errors.availableSeats = "Available seats cannot exceed the seats defined by the seat classes.";
  }

  return errors;
}

function toSeatClassFormValues(train: Train): SeatClassFormValue[] {
  const classes: SeatClass[] =
    Array.isArray(train.seatClasses) && train.seatClasses.length > 0
      ? train.seatClasses
      : [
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

  return classes.map((seatClass) => ({
    code: seatClass.code,
    name: seatClass.name,
    seatTypes: seatClass.categories.map((category) => ({
      code: category.code,
      name: category.name,
      seatCount: String(category.seatCount),
      fare: String(category.fare),
    })),
  }));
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
    availableSeats: String(train.availableSeats),
    seatClasses: toSeatClassFormValues(train),
    status: train.status,
  };
}

export function toTrainPayload(values: TrainFormValues): TrainPayload {
  const departureTime = fromDhakaDateTimeInput(values.departureTime);
  const arrivalTime = fromDhakaDateTimeInput(values.arrivalTime);

  if (!departureTime || !arrivalTime) {
    throw new Error("Train times must be valid before saving.");
  }

  const seatClasses: SeatClass[] = values.seatClasses.map((seatClass) => ({
    code: seatClass.code,
    name: seatClass.name.trim(),
    categories: seatClass.seatTypes.map((seatType) => ({
      code: seatType.code,
      name: seatType.name.trim(),
      seatCount: Number(seatType.seatCount),
      fare: Number(seatType.fare),
    })),
  }));
  const totalSeats = seatClasses.reduce(
    (classSum, seatClass) =>
      classSum + seatClass.categories.reduce((sum, category) => sum + category.seatCount, 0),
    0,
  );
  const fares = seatClasses.flatMap((seatClass) =>
    seatClass.categories.map((category) => category.fare),
  );
  const ticketPrice = fares.length > 0 ? Math.min(...fares) : 0;

  return {
    trainName: values.trainName.trim(),
    trainNumber: values.trainNumber.trim(),
    trainType: values.trainType,
    from: values.from.trim(),
    to: values.to.trim(),
    departureTime,
    arrivalTime,
    totalSeats,
    availableSeats: Number(values.availableSeats),
    ticketPrice,
    seatClasses,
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
  onSeatClassesChange,
}: {
  values: TrainFormValues;
  errors: TrainFormErrors;
  onTextChange: (field: TrainTextField, value: string) => void;
  onTrainTypeChange: (value: TrainType) => void;
  onStatusChange: (value: TrainStatus) => void;
  onSeatClassesChange: (seatClasses: SeatClassFormValue[]) => void;
}) {
  const totalSeats = sumSeats(values.seatClasses);
  const fares = allFares(values.seatClasses);
  const minFare = fares.length > 0 ? Math.min(...fares) : null;
  const seatTypeCount = values.seatClasses.reduce(
    (sum, seatClass) => sum + seatClass.seatTypes.length,
    0,
  );

  function updateSeatClass(index: number, patch: Partial<SeatClassFormValue>) {
    onSeatClassesChange(
      values.seatClasses.map((seatClass, currentIndex) =>
        currentIndex === index ? { ...seatClass, ...patch } : seatClass,
      ),
    );
  }

  function updateSeatType(
    classIndex: number,
    typeIndex: number,
    patch: Partial<SeatTypeFormValue>,
  ) {
    onSeatClassesChange(
      values.seatClasses.map((seatClass, currentIndex) =>
        currentIndex === classIndex
          ? {
              ...seatClass,
              seatTypes: seatClass.seatTypes.map((seatType, currentTypeIndex) =>
                currentTypeIndex === typeIndex ? { ...seatType, ...patch } : seatType,
              ),
            }
          : seatClass,
      ),
    );
  }

  function addSeatClass() {
    const usedCodes = new Set(values.seatClasses.map((seatClass) => seatClass.code));
    let counter = values.seatClasses.length + 1;
    let code = `CLASS${counter}`;

    while (usedCodes.has(code)) {
      counter += 1;
      code = `CLASS${counter}`;
    }

    onSeatClassesChange([
      ...values.seatClasses,
      {
        code,
        name: "",
        seatTypes: [{ code: `${code}SEAT`, name: "", seatCount: "", fare: "" }],
      },
    ]);
  }

  function removeSeatClass(index: number) {
    onSeatClassesChange(values.seatClasses.filter((_, currentIndex) => currentIndex !== index));
  }

  function addSeatType(classIndex: number) {
    const usedCodes = new Set(
      values.seatClasses.flatMap((seatClass) =>
        seatClass.seatTypes.map((seatType) => seatType.code),
      ),
    );
    let counter = values.seatClasses[classIndex]?.seatTypes.length ?? 0;
    counter += 1;
    let code = `SEAT${counter}`;

    while (usedCodes.has(code)) {
      counter += 1;
      code = `SEAT${counter}`;
    }

    onSeatClassesChange(
      values.seatClasses.map((seatClass, currentIndex) =>
        currentIndex === classIndex
          ? {
              ...seatClass,
              seatTypes: [...seatClass.seatTypes, { code, name: "", seatCount: "", fare: "" }],
            }
          : seatClass,
      ),
    );
  }

  function removeSeatType(classIndex: number, typeIndex: number) {
    onSeatClassesChange(
      values.seatClasses.map((seatClass, currentIndex) =>
        currentIndex === classIndex
          ? {
              ...seatClass,
              seatTypes: seatClass.seatTypes.filter(
                (_, currentTypeIndex) => currentTypeIndex !== typeIndex,
              ),
            }
          : seatClass,
      ),
    );
  }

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

      <div className="space-y-4 rounded-2xl border border-rail-border bg-rail-cream/50 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-rail-ink">
              <Layers className="size-4 text-rail-blue" aria-hidden="true" />
              Seat classes &amp; seat types
            </p>
            <p className="mt-1 text-xs leading-5 text-rail-ink-muted">
              Each class becomes a tab on the seat map, and each seat type becomes a coach inside
              it. Total seats and the starting fare are calculated from this list. Fares should rise
              from Normal → Bench → Chair → Cabin.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addSeatClass}
            disabled={values.seatClasses.length >= MAX_SEAT_CLASSES}
            className="border-rail-border bg-white text-rail-ink hover:bg-rail-cream"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Add class
          </Button>
        </div>

        {errors.seatClasses ? (
          <p role="alert" className="text-xs font-medium text-rail-red">
            {errors.seatClasses}
          </p>
        ) : null}

        <div className="space-y-4">
          {values.seatClasses.map((seatClass, classIndex) => {
            const classErrors = errors.seatClassErrors?.[classIndex];

            return (
              <div
                key={seatClass.code}
                className="rounded-xl border border-rail-border bg-white p-3 sm:p-4"
              >
                <div className="flex flex-wrap items-end gap-3">
                  <div className="min-w-0 flex-1">
                    <Field
                      label={`Class ${classIndex + 1} name`}
                      htmlFor={`seatClasses-${classIndex}-name`}
                      error={classErrors?.name}
                    >
                      <Input
                        id={`seatClasses-${classIndex}-name`}
                        value={seatClass.name}
                        onChange={(event) =>
                          updateSeatClass(classIndex, { name: event.target.value })
                        }
                        placeholder="e.g. Air Conditioned"
                        autoComplete="off"
                        aria-invalid={Boolean(classErrors?.name)}
                        aria-describedby={
                          classErrors?.name ? `seatClasses-${classIndex}-name-error` : undefined
                        }
                        className="h-10 border-rail-border bg-white"
                      />
                    </Field>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 pb-0.5">
                    <span className="rounded-full bg-rail-cream px-2.5 py-1 text-[11px] font-semibold text-rail-ink-muted">
                      {seatClass.seatTypes.length}{" "}
                      {seatClass.seatTypes.length === 1 ? "seat type" : "seat types"}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeSeatClass(classIndex)}
                      disabled={values.seatClasses.length <= 1}
                      aria-label={`Remove ${seatClass.name.trim() || `class ${classIndex + 1}`}`}
                      className="text-rail-red hover:bg-rail-red/10 hover:text-rail-red-dark"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {classErrors?.summary ? (
                  <p role="alert" className="mt-2 text-xs font-medium text-rail-red">
                    {classErrors.summary}
                  </p>
                ) : null}

                <div className="mt-3 space-y-2">
                  {seatClass.seatTypes.map((seatType, typeIndex) => {
                    const rowErrors = classErrors?.seatTypes?.[typeIndex];

                    return (
                      <div
                        key={seatType.code}
                        className="rounded-lg border border-rail-border/80 bg-rail-cream/40 p-2.5"
                      >
                        <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_6.5rem_7.5rem_auto] sm:items-end">
                          <Field
                            label="Seat type"
                            htmlFor={`seatClasses-${classIndex}-types-${typeIndex}-name`}
                            error={rowErrors?.name}
                          >
                            <Input
                              id={`seatClasses-${classIndex}-types-${typeIndex}-name`}
                              value={seatType.name}
                              onChange={(event) =>
                                updateSeatType(classIndex, typeIndex, {
                                  name: event.target.value,
                                })
                              }
                              placeholder="e.g. AC Chair"
                              autoComplete="off"
                              aria-invalid={Boolean(rowErrors?.name)}
                              aria-describedby={
                                rowErrors?.name
                                  ? `seatClasses-${classIndex}-types-${typeIndex}-name-error`
                                  : undefined
                              }
                              className="h-10 border-rail-border bg-white"
                            />
                          </Field>

                          <Field
                            label="Seats"
                            htmlFor={`seatClasses-${classIndex}-types-${typeIndex}-seats`}
                            error={rowErrors?.seatCount}
                          >
                            <Input
                              id={`seatClasses-${classIndex}-types-${typeIndex}-seats`}
                              type="number"
                              min="1"
                              max={MAX_SEATS_PER_CATEGORY}
                              step="1"
                              value={seatType.seatCount}
                              onChange={(event) =>
                                updateSeatType(classIndex, typeIndex, {
                                  seatCount: event.target.value,
                                })
                              }
                              placeholder="e.g. 50"
                              aria-invalid={Boolean(rowErrors?.seatCount)}
                              aria-describedby={
                                rowErrors?.seatCount
                                  ? `seatClasses-${classIndex}-types-${typeIndex}-seats-error`
                                  : undefined
                              }
                              className="h-10 border-rail-border bg-white"
                            />
                          </Field>

                          <Field
                            label="Fare (BDT)"
                            htmlFor={`seatClasses-${classIndex}-types-${typeIndex}-fare`}
                            error={rowErrors?.fare}
                          >
                            <Input
                              id={`seatClasses-${classIndex}-types-${typeIndex}-fare`}
                              type="number"
                              min="1"
                              step="1"
                              value={seatType.fare}
                              onChange={(event) =>
                                updateSeatType(classIndex, typeIndex, {
                                  fare: event.target.value,
                                })
                              }
                              placeholder="e.g. 450"
                              aria-invalid={Boolean(rowErrors?.fare)}
                              aria-describedby={
                                rowErrors?.fare
                                  ? `seatClasses-${classIndex}-types-${typeIndex}-fare-error`
                                  : undefined
                              }
                              className="h-10 border-rail-border bg-white"
                            />
                          </Field>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeSeatType(classIndex, typeIndex)}
                            disabled={seatClass.seatTypes.length <= 1}
                            aria-label={`Remove ${seatType.name.trim() || "seat type"}`}
                            className="text-rail-red hover:bg-rail-red/10 hover:text-rail-red-dark"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => addSeatType(classIndex)}
                  disabled={seatClass.seatTypes.length >= MAX_SEAT_TYPES_PER_CLASS}
                  className="mt-2.5 border-rail-border bg-white text-rail-ink hover:bg-rail-cream"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  Add seat type
                </Button>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-rail-border bg-white px-3.5 py-2.5 text-xs text-rail-ink-muted">
          <span>
            Classes{" "}
            <strong className="text-sm font-bold text-rail-ink">{values.seatClasses.length}</strong>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            Seat types <strong className="text-sm font-bold text-rail-ink">{seatTypeCount}</strong>
          </span>
          <span>
            Total seats <strong className="text-sm font-bold text-rail-ink">{totalSeats}</strong>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            From{" "}
            <strong className="text-sm font-bold text-rail-ink">
              {minFare === null ? "—" : formatCurrency(minFare)}
            </strong>
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Available seats" htmlFor="availableSeats" error={errors.availableSeats}>
          <Input
            id="availableSeats"
            type="number"
            min="0"
            step="1"
            value={values.availableSeats}
            onChange={(event) => onTextChange("availableSeats", event.target.value)}
            placeholder={totalSeats > 0 ? `e.g. ${totalSeats}` : "e.g. 120"}
            aria-invalid={Boolean(errors.availableSeats)}
            aria-describedby={errors.availableSeats ? "availableSeats-error" : undefined}
            className="h-10 border-rail-border bg-white"
          />
        </Field>
      </div>
    </div>
  );
}
