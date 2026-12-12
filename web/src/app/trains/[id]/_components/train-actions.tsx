"use client";

import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck, Ticket, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

import { useSeatSelection } from "./seat-selection";

const SAVED_TRAINS_KEY = "railway-express:saved-trains";

function readSavedTrains(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_TRAINS_KEY);

    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);

    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
}

export function TrainActions({
  trainId,
  canBook,
  disabledReason,
}: {
  trainId: string;
  canBook: boolean;
  disabledReason?: string;
}) {
  const [isSaved, setIsSaved] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const { selectedSeats, totalPrice, maxSeats, removeSeat, clearSeats } = useSeatSelection();

  useEffect(() => {
    setIsSaved(readSavedTrains().includes(trainId));
    setIsReady(true);
  }, [trainId]);

  const canBookSelection = canBook && selectedSeats.length > 0;

  function handleBook() {
    setMessage(
      `Booking is coming soon. Your selection of ${selectedSeats.length} ${
        selectedSeats.length === 1 ? "seat" : "seats"
      } (${formatCurrency(totalPrice)}) is ready to go.`,
    );
  }

  function handleSave() {
    const saved = readSavedTrains();
    const alreadySaved = saved.includes(trainId);
    const next = alreadySaved ? saved.filter((value) => value !== trainId) : [...saved, trainId];

    try {
      window.localStorage.setItem(SAVED_TRAINS_KEY, JSON.stringify(next));
      setIsSaved(!alreadySaved);
      setMessage(
        alreadySaved
          ? "Train removed from your saved list."
          : "Train saved on this device. Use the bookmark to find it again.",
      );
    } catch {
      setMessage("Could not save this train in your browser.");
    }
  }

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-dashed border-rail-border bg-rail-paper px-3.5 py-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-rail-ink-muted">
            Your seats
          </span>
          <span className="rounded-full bg-rail-cream px-2 py-0.5 text-[10px] font-semibold text-rail-ink-muted">
            {selectedSeats.length} / {maxSeats}
          </span>
        </div>

        {selectedSeats.length === 0 ? (
          <p className="mt-2 text-xs leading-5 text-rail-ink-muted">
            Pick seats from the coach map above to start your booking.
          </p>
        ) : (
          <>
            <ul className="mt-2 space-y-1.5">
              {selectedSeats.map((seat) => (
                <li
                  key={seat.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-rail-border bg-white px-2.5 py-1.5"
                >
                  <span className="min-w-0 text-xs">
                    <span className="font-semibold text-rail-ink">Seat {seat.label}</span>
                    <span className="ml-1.5 text-rail-ink-muted">{seat.categoryName}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 text-xs">
                    <span className="font-semibold text-rail-ink">{formatCurrency(seat.fare)}</span>
                    <button
                      type="button"
                      onClick={() => removeSeat(seat.id)}
                      aria-label={`Remove seat ${seat.label} from ${seat.categoryName}`}
                      className="flex size-5 items-center justify-center rounded text-rail-ink-muted transition-colors hover:bg-rail-red/10 hover:text-rail-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-2 flex items-center justify-between gap-2 border-t border-dashed border-rail-border pt-2 text-xs">
              <button
                type="button"
                onClick={clearSeats}
                className="rounded-sm font-semibold text-rail-blue transition-colors hover:text-rail-blue-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-paper"
              >
                Clear all
              </button>
              <span className="text-rail-ink-muted">
                Total{" "}
                <span className="text-sm font-bold text-rail-ink">
                  {formatCurrency(totalPrice)}
                </span>
              </span>
            </div>
          </>
        )}
      </div>

      <Button
        type="button"
        onClick={handleBook}
        disabled={!canBookSelection}
        className={cn(
          "h-11 w-full rounded-xl bg-rail-blue px-5 text-sm font-semibold text-white",
          "hover:bg-rail-blue-dark focus-visible:ring-rail-blue disabled:bg-rail-ink-muted/40",
        )}
      >
        <Ticket className="size-4" aria-hidden="true" />
        Book Now
      </Button>

      <Button
        type="button"
        variant="outline"
        onClick={handleSave}
        disabled={!isReady}
        aria-pressed={isSaved}
        className="h-11 w-full rounded-xl border-rail-border bg-rail-paper text-sm font-semibold text-rail-ink hover:bg-rail-cream"
      >
        {isSaved ? (
          <BookmarkCheck className="size-4 text-rail-green" aria-hidden="true" />
        ) : (
          <Bookmark className="size-4 text-rail-blue" aria-hidden="true" />
        )}
        {isSaved ? "Saved" : "Save"}
      </Button>

      {!canBook && disabledReason ? (
        <p role="status" className="text-xs leading-5 text-rail-red">
          {disabledReason}
        </p>
      ) : null}

      {canBook && selectedSeats.length === 0 ? (
        <p role="status" className="text-xs leading-5 text-rail-ink-muted">
          Select at least one seat to continue.
        </p>
      ) : null}

      {message ? (
        <p role="status" className="text-xs leading-5 text-rail-ink-muted">
          {message}
        </p>
      ) : null}
    </div>
  );
}
