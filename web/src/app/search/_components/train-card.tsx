import Link from "next/link";
import { CalendarDays, Clock3, Ticket, TrainFront, Users } from "lucide-react";

import { formatCurrency, formatDate, formatDuration, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { trainTypeLabels, type Train } from "@/types/train";

export function TrainCard({ train }: { train: Train }) {
  const isSoldOut = train.availableSeats <= 0;
  const seatPercent =
    train.totalSeats > 0
      ? Math.min(100, Math.max(0, Math.round((train.availableSeats / train.totalSeats) * 100)))
      : 0;
  const seatState = isSoldOut
    ? {
        label: "Sold out",
        chipClassName: "bg-rail-red/10 text-rail-red-dark",
        barClassName: "bg-rail-red",
      }
    : seatPercent <= 20
      ? {
          label: "Filling fast",
          chipClassName: "bg-rail-gold/20 text-rail-gold-dark",
          barClassName: "bg-rail-gold",
        }
      : {
          label: "Available",
          chipClassName: "bg-rail-green/10 text-rail-green-dark",
          barClassName: "bg-rail-green",
        };

  const seatFares = train.seatClasses.flatMap((seatClass) =>
    seatClass.categories.map((category) => category.fare),
  );
  const fromFare = seatFares.length > 0 ? Math.min(...seatFares) : train.ticketPrice;
  const showFromFare = seatFares.length > 1;

  return (
    <Link
      href={`/trains/${train.id}`}
      className="group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream"
    >
      <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-rail-border bg-rail-paper shadow-[0_2px_8px_-4px_rgba(11,27,43,0.18)] transition-all duration-200 group-hover:-translate-y-1 group-hover:border-rail-blue/40 group-hover:shadow-[0_28px_55px_-35px_rgba(11,27,43,0.55)]">
        <div className="flex flex-1 flex-col gap-4 p-5">
          <header className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-rail-ink">{train.trainName}</h3>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-rail-ink-muted">
                <TrainFront className="size-3.5 text-rail-blue" aria-hidden="true" />
                Train #{train.trainNumber}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-rail-blue/10 px-2.5 py-1 text-[11px] font-semibold text-rail-blue">
              {trainTypeLabels[train.trainType]}
            </span>
          </header>

          <div className="rounded-xl border border-rail-border bg-rail-cream/60 p-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3">
              <div>
                <p className="text-xl font-bold tracking-tight text-rail-ink sm:text-2xl">
                  {formatTime(train.departureTime)}
                </p>
                <p className="mt-1 truncate text-xs font-semibold text-rail-ink">{train.from}</p>
              </div>

              <div className="flex min-w-16 flex-col items-center gap-1.5">
                <span className="inline-flex items-center gap-1 whitespace-nowrap text-[10px] font-medium text-rail-ink-muted">
                  <Clock3 className="size-3 text-rail-blue" aria-hidden="true" />
                  {formatDuration(train.departureTime, train.arrivalTime)}
                </span>
                <span className="relative block h-px w-full bg-rail-border">
                  <span className="absolute left-0 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-rail-blue" />
                  <span className="absolute left-1/2 top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-rail-blue bg-rail-paper" />
                  <span className="absolute right-0 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-rail-blue" />
                </span>
                <span className="text-[10px] font-medium text-rail-ink-muted">Direct</span>
              </div>

              <div className="text-right">
                <p className="text-xl font-bold tracking-tight text-rail-ink sm:text-2xl">
                  {formatTime(train.arrivalTime)}
                </p>
                <p className="mt-1 truncate text-xs font-semibold text-rail-ink">{train.to}</p>
              </div>
            </div>

            <p className="mt-3 flex items-center gap-1.5 border-t border-dashed border-rail-border pt-2.5 text-[11px] text-rail-ink-muted">
              <CalendarDays className="size-3.5 text-rail-blue/70" aria-hidden="true" />
              Departs {formatDate(train.departureTime)}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rail-ink-muted">
                <Users className="size-3.5 text-rail-blue/70" aria-hidden="true" />
                {train.availableSeats} of {train.totalSeats} seats left
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                  seatState.chipClassName,
                )}
              >
                {seatState.label}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={`Seat availability on ${train.trainName}`}
              aria-valuemin={0}
              aria-valuemax={train.totalSeats}
              aria-valuenow={train.availableSeats}
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-rail-border"
            >
              <div
                className={cn("h-full rounded-full", seatState.barClassName)}
                style={{ width: `${seatPercent}%` }}
              />
            </div>
          </div>

          <div className="mt-auto flex items-end justify-between gap-3 border-t border-rail-border pt-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-rail-ink-muted">
                {showFromFare ? "Fare from" : "Fare per seat"}
              </p>
              <p className="mt-0.5 text-lg font-bold text-rail-blue">{formatCurrency(fromFare)}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-rail-blue px-3.5 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-rail-blue-dark">
              <Ticket className="size-3.5" aria-hidden="true" />
              View seats
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
