"use client";

import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck, Ticket } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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

  useEffect(() => {
    setIsSaved(readSavedTrains().includes(trainId));
    setIsReady(true);
  }, [trainId]);

  function handleBook() {
    setMessage("Booking is coming soon. Save this train to find it again quickly.");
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
      <Button
        type="button"
        onClick={handleBook}
        disabled={!canBook}
        className={cn(
          "h-11 w-full rounded-xl bg-rail-blue px-5 text-sm font-semibold text-white",
          "hover:bg-rail-blue-dark focus-visible:ring-rail-blue disabled:bg-rail-ink-muted/40",
        )}
      >
        <Ticket className="size-4" aria-hidden="true" />
        Book ticket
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

      {message ? (
        <p role="status" className="text-xs leading-5 text-rail-ink-muted">
          {message}
        </p>
      ) : null}
    </div>
  );
}
