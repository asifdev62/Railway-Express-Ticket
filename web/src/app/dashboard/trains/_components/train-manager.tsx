"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Info,
  Loader2,
  Pencil,
  RefreshCw,
  TrainFront,
  Trash2,
} from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { trainTypeLabels, type Train, type TrainStatus, type TrainType } from "@/types/train";

import {
  TrainFields,
  initialTrainFormValues,
  toTrainFormValues,
  toTrainPayload,
  validateTrainForm,
  type SeatClassFormValue,
  type TrainFormErrors,
  type TrainFormValues,
  type TrainTextField,
} from "./train-form-fields";

type Feedback = { tone: "success" | "error"; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function readApiError(response: Response) {
  try {
    const payload: unknown = await response.json();

    if (isRecord(payload) && isRecord(payload.error) && typeof payload.error.message === "string") {
      return payload.error.message;
    }
  } catch {
    // Fall through to the generic message.
  }

  return "Something went wrong. Please try again.";
}

function sortTrains(trains: Train[]) {
  return [...trains].sort(
    (left, right) =>
      new Date(left.departureTime).getTime() - new Date(right.departureTime).getTime(),
  );
}

export function TrainManager() {
  const [values, setValues] = useState<TrainFormValues>(initialTrainFormValues);
  const [errors, setErrors] = useState<TrainFormErrors>({});
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [trains, setTrains] = useState<Train[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Train | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  const loadTrains = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      const response = await fetch("/api/v1/trains", { cache: "no-store" });

      if (!response.ok) {
        setLoadError(await readApiError(response));
        return;
      }

      const payload = (await response.json()) as { data?: Train[] };

      setTrains(Array.isArray(payload.data) ? sortTrains(payload.data) : []);
    } catch {
      setLoadError("Could not load trains. Check that the API is running and try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTrains();
  }, [loadTrains]);

  function clearError(field: keyof TrainFormValues) {
    setErrors((current) => {
      if (!(field in current)) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function updateText(field: TrainTextField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    clearError(field);
    setFeedback(null);
  }

  function updateTrainType(value: TrainType) {
    setValues((current) => ({ ...current, trainType: value }));
    setFeedback(null);
  }

  function updateStatus(value: TrainStatus) {
    setValues((current) => ({ ...current, status: value }));
    setFeedback(null);
  }

  function updateSeatClasses(seatClasses: SeatClassFormValue[]) {
    setValues((current) => ({ ...current, seatClasses }));
    setErrors((current) => {
      if (!current.seatClasses && !current.seatClassErrors) {
        return current;
      }

      const next = { ...current };
      delete next.seatClasses;
      delete next.seatClassErrors;
      return next;
    });
    setFeedback(null);
  }

  function resetForm() {
    setValues(initialTrainFormValues);
    setErrors({});
    setEditingId(null);
    setFeedback(null);
  }

  function beginEdit(train: Train) {
    setEditingId(train.id);
    setValues(toTrainFormValues(train));
    setErrors({});
    setFeedback(null);

    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validateTrainForm(values);
    setErrors(nextErrors);
    setFeedback(null);

    const firstInvalidField = Object.keys(nextErrors)[0];

    if (firstInvalidField) {
      document.getElementById(firstInvalidField)?.focus();
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(editingId ? `/api/v1/trains/${editingId}` : "/api/v1/trains", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toTrainPayload(values)),
      });

      if (!response.ok) {
        setFeedback({ tone: "error", message: await readApiError(response) });
        return;
      }

      const payload = (await response.json()) as { data?: Train };

      if (!payload.data) {
        setFeedback({ tone: "error", message: "The API returned an unexpected response." });
        return;
      }

      const saved = payload.data;

      setTrains((current) =>
        sortTrains(
          editingId
            ? current.map((train) => (train.id === saved.id ? saved : train))
            : [...current, saved],
        ),
      );
      setFeedback({
        tone: "success",
        message: editingId
          ? `Train ${saved.trainNumber} updated. Find Trains now shows the new details.`
          : `Train ${saved.trainNumber} saved to MongoDB and published to Find Trains.`,
      });
      setValues(initialTrainFormValues);
      setErrors({});
      setEditingId(null);
    } catch {
      setFeedback({
        tone: "error",
        message: "Could not reach the API. Check the server and try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function requestDelete(train: Train) {
    setDeleteTarget(train);
    setDeleteError(null);
  }

  async function handleDelete() {
    const target = deleteTarget;

    if (!target) {
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);

    try {
      const response = await fetch(`/api/v1/trains/${target.id}`, { method: "DELETE" });

      if (!response.ok) {
        setDeleteError(await readApiError(response));
        return;
      }

      setTrains((current) => current.filter((train) => train.id !== target.id));

      if (editingId === target.id) {
        setValues(initialTrainFormValues);
        setErrors({});
        setEditingId(null);
      }

      setFeedback({
        tone: "success",
        message: `Train ${target.trainNumber} deleted and removed from Find Trains.`,
      });
      setDeleteTarget(null);
    } catch {
      setDeleteError("Could not delete the train. Check the API and try again.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-rail-blue">
          <TrainFront className="size-3.5" aria-hidden="true" />
          Operator
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-rail-ink sm:text-3xl">
          Manage trains
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-rail-ink-muted">
          Add a train, edit its schedule or seats, and remove trains that should no longer be
          bookable. Every saved train is stored in MongoDB and appears on Find Trains.
        </p>
      </header>

      {feedback ? (
        <div
          role="status"
          className={cn(
            "flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm",
            feedback.tone === "success"
              ? "border-rail-green/20 bg-rail-green/5 text-rail-green-dark"
              : "border-rail-red/20 bg-rail-red/5 text-rail-red-dark",
          )}
        >
          {feedback.tone === "success" ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          )}
          <p>{feedback.message}</p>
        </div>
      ) : null}

      <div ref={formRef} className="scroll-mt-24">
        <Card className="gap-5 border border-rail-border bg-rail-paper py-5 ring-0">
          <CardHeader>
            <CardTitle className="text-base text-rail-ink">
              {editingId ? "Edit train" : "Add a train"}
            </CardTitle>
            <CardDescription>
              {editingId
                ? "Update the fields below and save to apply the changes."
                : "Fields are validated before the record is sent to the API."}{" "}
              Times use Bangladesh time.
            </CardDescription>
            {editingId ? (
              <CardAction>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={resetForm}
                  disabled={isSubmitting}
                  className="border-rail-border text-rail-ink hover:bg-rail-cream"
                >
                  Cancel edit
                </Button>
              </CardAction>
            ) : null}
          </CardHeader>

          <CardContent>
            <form id="train-form" onSubmit={handleSubmit} className="space-y-5" noValidate>
              <TrainFields
                values={values}
                errors={errors}
                onTextChange={updateText}
                onTrainTypeChange={updateTrainType}
                onStatusChange={updateStatus}
                onSeatClassesChange={updateSeatClasses}
              />
            </form>
          </CardContent>

          <CardFooter className="flex-col items-stretch gap-3 border-rail-border bg-rail-cream/40 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-1.5 text-xs leading-5 text-rail-ink-muted">
              <Info className="mt-0.5 size-3.5 shrink-0 text-rail-blue" aria-hidden="true" />
              Records are persisted to the trains collection and shown on Find Trains.
            </p>
            <div className="flex gap-2 sm:shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={resetForm}
                disabled={isSubmitting}
                className="h-10 border-rail-border px-4 text-sm font-semibold text-rail-ink hover:bg-rail-cream"
              >
                {editingId ? "Cancel" : "Reset"}
              </Button>
              <Button
                type="submit"
                form="train-form"
                disabled={isSubmitting}
                className={cn(
                  "h-10 bg-rail-blue px-5 text-sm font-semibold text-white",
                  "hover:bg-rail-blue-dark focus-visible:ring-rail-blue",
                )}
              >
                {isSubmitting ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : null}
                {editingId ? "Update train" : "Save train"}
              </Button>
            </div>
          </CardFooter>
        </Card>
      </div>

      <Card className="gap-5 border border-rail-border bg-rail-paper py-5 ring-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-rail-ink">
            Trains
            <span className="rounded-full bg-rail-cream px-2 py-0.5 text-xs font-semibold text-rail-ink-muted">
              {trains.length}
            </span>
          </CardTitle>
          <CardDescription>
            Edit or remove a train. Changes are reflected on Find Trains immediately.
          </CardDescription>
          <CardAction>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadTrains()}
              disabled={isLoading}
              className="border-rail-border text-rail-ink hover:bg-rail-cream"
            >
              <RefreshCw
                className={cn("size-3.5", isLoading && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-rail-border px-4 py-10 text-sm text-rail-ink-muted">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Loading trains…
            </div>
          ) : loadError ? (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-lg border border-rail-red/20 bg-rail-red/5 px-3.5 py-3 text-sm text-rail-red-dark sm:flex-row sm:items-center sm:justify-between"
            >
              <p>{loadError}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadTrains()}
                className="border-rail-red/30 text-rail-red-dark hover:bg-rail-red/10"
              >
                Try again
              </Button>
            </div>
          ) : trains.length === 0 ? (
            <div className="rounded-lg border border-dashed border-rail-border px-4 py-10 text-center">
              <p className="text-sm font-medium text-rail-ink">No trains yet</p>
              <p className="mt-1 text-sm text-rail-ink-muted">
                Add the first train above and it will show up here and on Find Trains.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-rail-border">
                  <TableHead className="text-rail-ink-muted">Train</TableHead>
                  <TableHead className="text-rail-ink-muted">Route</TableHead>
                  <TableHead className="text-rail-ink-muted">Schedule</TableHead>
                  <TableHead className="text-rail-ink-muted">Seats</TableHead>
                  <TableHead className="text-rail-ink-muted">Price</TableHead>
                  <TableHead className="text-rail-ink-muted">Status</TableHead>
                  <TableHead className="text-right text-rail-ink-muted">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trains.map((train) => (
                  <TableRow key={train.id} className="border-rail-border">
                    <TableCell>
                      <div className="font-medium text-rail-ink">{train.trainName}</div>
                      <div className="mt-0.5 text-xs text-rail-ink-muted">
                        #{train.trainNumber} · {trainTypeLabels[train.trainType]}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-sm text-rail-ink">
                        <span>{train.from}</span>
                        <ArrowRight className="size-3.5 text-rail-ink-muted" aria-hidden="true" />
                        <span>{train.to}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-rail-ink">
                        {formatDateTime(train.departureTime)}
                      </div>
                      <div className="mt-0.5 text-xs text-rail-ink-muted">
                        Arrives {formatDateTime(train.arrivalTime)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-rail-ink">
                        {train.availableSeats} / {train.totalSeats}
                      </div>
                      <div className="mt-0.5 text-xs text-rail-ink-muted">available / total</div>
                    </TableCell>
                    <TableCell className="text-sm text-rail-ink">
                      {formatCurrency(train.ticketPrice)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={train.status === "active" ? "secondary" : "destructive"}
                        className={cn(
                          train.status === "active" &&
                            "bg-rail-green/10 text-rail-green-dark hover:bg-rail-green/10",
                        )}
                      >
                        {train.status === "active" ? "Active" : "Cancelled"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1.5">
                        <Link
                          href={`/trains/${train.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[0.8rem] font-medium text-rail-ink-muted transition-colors hover:bg-rail-cream hover:text-rail-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-1 focus-visible:ring-offset-rail-paper"
                        >
                          <ArrowUpRight className="size-3.5" aria-hidden="true" />
                          View
                        </Link>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => beginEdit(train)}
                          className="text-rail-blue hover:bg-rail-blue/10 hover:text-rail-blue-dark"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => requestDelete(train)}
                          className="text-rail-red hover:bg-rail-red/10 hover:text-rail-red-dark"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this train?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `${deleteTarget.trainName} (#${deleteTarget.trainNumber}) will be removed from the trains collection and Find Trains. This cannot be undone.`
                : "This train will be removed permanently."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {deleteError ? (
            <p role="alert" className="text-sm font-medium text-rail-red">
              {deleteError}
            </p>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleDelete()}
              disabled={isDeleting}
              className="bg-rail-red text-white hover:bg-rail-red-dark"
            >
              {isDeleting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              Delete train
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
