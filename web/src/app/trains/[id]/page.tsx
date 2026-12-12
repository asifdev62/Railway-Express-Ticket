import type { Metadata } from "next";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock3,
  MapPin,
  ShieldCheck,
  Ticket,
  TrainFront,
  Users,
} from "lucide-react";

import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { formatCurrency, formatDate, formatDateTime, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { trainTypeLabels, type Train, type TrainSeatMap } from "@/types/train";

import { SeatMap } from "./_components/seat-map";
import { SeatSelectionProvider } from "./_components/seat-selection";
import { TrainActions } from "./_components/train-actions";

const apiInternalUrl = process.env.API_INTERNAL_URL ?? "http://localhost:5000";

const getTrain = cache(async (id: string): Promise<Train | null> => {
  try {
    const response = await fetch(`${apiInternalUrl}/api/v1/trains/${id}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as { data?: Train };

    return payload.data ?? null;
  } catch {
    return null;
  }
});

const getSeatMap = cache(async (id: string): Promise<TrainSeatMap | null> => {
  try {
    const response = await fetch(`${apiInternalUrl}/api/v1/trains/${id}/seats`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as { data?: TrainSeatMap };

    return payload.data ?? null;
  } catch {
    return null;
  }
});

function getDuration(departureTime: string, arrivalTime: string) {
  const departure = new Date(departureTime).getTime();
  const arrival = new Date(arrivalTime).getTime();

  if (!Number.isFinite(departure) || !Number.isFinite(arrival) || arrival <= departure) {
    return "—";
  }

  const totalMinutes = Math.round((arrival - departure) / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes}m`;
  }

  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

function InfoTile({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-rail-border bg-rail-cream/40 px-4 py-3.5">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-rail-ink-muted">
        <Icon className="size-3.5 text-rail-blue" aria-hidden="true" />
        {label}
      </p>
      <p className="mt-1.5 text-sm font-semibold text-rail-ink">{value}</p>
    </div>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const train = await getTrain(id);

  if (!train) {
    return { title: "Train not found | Railway Ticket Express" };
  }

  return {
    title: `${train.trainName} (#${train.trainNumber}) | Railway Ticket Express`,
    description: `${train.from} to ${train.to} — departs ${formatDateTime(train.departureTime)}. View fare, seat availability, and journey details.`,
  };
}

export default async function TrainDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [train, seatMap] = await Promise.all([getTrain(id), getSeatMap(id)]);

  if (!train) {
    notFound();
  }

  const isCancelled = train.status === "cancelled";
  const availableSeats = seatMap?.availableSeats ?? train.availableSeats;
  const isSoldOut = availableSeats <= 0;
  const canBook = !isCancelled && !isSoldOut;
  const seatPercent =
    train.totalSeats > 0
      ? Math.min(100, Math.max(0, Math.round((availableSeats / train.totalSeats) * 100)))
      : 0;
  const seatFares = train.seatClasses.flatMap((seatClass) =>
    seatClass.categories.map((category) => category.fare),
  );
  const seatTypeCount = train.seatClasses.reduce(
    (sum, seatClass) => sum + seatClass.categories.length,
    0,
  );
  const fromFare = seatFares.length > 0 ? Math.min(...seatFares) : train.ticketPrice;

  const seatStatus = isCancelled
    ? {
        label: "Cancelled",
        chipClassName: "bg-rail-red/10 text-rail-red-dark",
        barClassName: "bg-rail-red",
      }
    : isSoldOut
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

  const disabledReason = isCancelled
    ? "This train was cancelled, so booking is unavailable."
    : isSoldOut
      ? "This train is sold out. You can still save it for later."
      : undefined;

  return (
    <div className="flex min-h-screen flex-col bg-rail-cream text-rail-ink antialiased">
      <a
        href="#main-content"
        className="sr-only rounded-lg bg-rail-blue px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60]"
      >
        Skip to content
      </a>
      <Navbar />

      <main id="main-content" className="flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-rail-ink-muted transition-colors hover:text-rail-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Find Trains
          </Link>

          <article className="mt-5 overflow-hidden rounded-[2rem] border border-rail-border bg-rail-paper shadow-[0_30px_80px_-45px_rgba(11,27,43,0.45)]">
            <div aria-hidden="true" className="h-1.5 bg-rail-gold" />

            <header className="relative overflow-hidden bg-rail-blue px-6 py-8 text-white sm:px-10 sm:py-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.13]"
                style={{
                  backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
                  backgroundSize: "18px 18px",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full border border-white/10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-2 -top-6 size-36 rounded-full border border-white/10"
              />

              <div className="relative flex flex-wrap items-start justify-between gap-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white ring-1 ring-white/20">
                      {trainTypeLabels[train.trainType]}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1",
                        train.status === "active"
                          ? "bg-rail-green/20 text-white ring-rail-green-light/30"
                          : "bg-rail-red/20 text-white ring-rail-red/30",
                      )}
                    >
                      {train.status === "active" ? "Active" : "Cancelled"}
                    </span>
                  </div>

                  <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                    {train.trainName}
                  </h1>
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-white/75">
                    <span>Train #{train.trainNumber}</span>
                    <span aria-hidden="true" className="size-1 rounded-full bg-white/40" />
                    <span className="inline-flex items-center gap-1">
                      {train.from}
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                      {train.to}
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-4 backdrop-blur-sm">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">
                    {seatTypeCount > 1 ? "Fare from" : "Fare per seat"}
                  </p>
                  <p className="mt-1 text-3xl font-bold text-rail-gold">
                    {formatCurrency(fromFare)}
                  </p>
                  <p className="mt-1 text-xs text-white/65">{availableSeats} seats available</p>
                </div>
              </div>
            </header>

            <div className="relative h-0 border-t border-dashed border-rail-border">
              <span
                aria-hidden="true"
                className="absolute -left-3 -top-3 size-6 rounded-full bg-rail-cream"
              />
              <span
                aria-hidden="true"
                className="absolute -right-3 -top-3 size-6 rounded-full bg-rail-cream"
              />
            </div>

            <SeatSelectionProvider disabled={!canBook}>
              <div className="grid gap-8 px-6 py-8 sm:px-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
                <div className="min-w-0 space-y-8">
                  {isCancelled ? (
                    <div
                      role="alert"
                      className="rounded-2xl border border-rail-red/20 bg-rail-red/5 px-4 py-3.5 text-sm text-rail-red-dark"
                    >
                      <p className="font-semibold">This train has been cancelled.</p>
                      <p className="mt-1 text-rail-red-dark/80">
                        Booking is disabled, but you can still save this train for reference.
                      </p>
                    </div>
                  ) : null}

                  <section aria-labelledby="journey-heading">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2
                        id="journey-heading"
                        className="text-xs font-semibold uppercase tracking-[0.16em] text-rail-ink-muted"
                      >
                        Journey
                      </h2>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-rail-cream px-2.5 py-1 text-[11px] font-semibold text-rail-ink-muted">
                        <Clock3 className="size-3.5 text-rail-blue" aria-hidden="true" />
                        {getDuration(train.departureTime, train.arrivalTime)}
                      </span>
                    </div>

                    <div className="mt-4 grid gap-5 rounded-2xl border border-rail-border bg-white/60 p-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-6 sm:p-5">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-rail-blue">
                          Departure
                        </p>
                        <p className="mt-1 text-3xl font-bold tracking-tight text-rail-ink sm:text-4xl">
                          {formatTime(train.departureTime)}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-rail-ink">{train.from}</p>
                        <p className="mt-0.5 text-xs text-rail-ink-muted">
                          {formatDate(train.departureTime)}
                        </p>
                      </div>

                      <div className="flex min-w-24 flex-col items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rail-ink-muted">
                          <TrainFront className="size-3.5 text-rail-blue" aria-hidden="true" />
                          Direct
                        </span>
                        <div className="relative h-px w-full bg-rail-border">
                          <span className="absolute left-0 top-1/2 size-2 -translate-y-1/2 rounded-full bg-rail-blue" />
                          <span className="absolute left-1/2 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-rail-blue bg-rail-paper" />
                          <span className="absolute right-0 top-1/2 size-2 -translate-y-1/2 rounded-full bg-rail-blue" />
                        </div>
                        <span className="text-[11px] font-medium text-rail-ink-muted">
                          {getDuration(train.departureTime, train.arrivalTime)}
                        </span>
                      </div>

                      <div className="sm:text-right">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-rail-gold-dark">
                          Arrival
                        </p>
                        <p className="mt-1 text-3xl font-bold tracking-tight text-rail-ink sm:text-4xl">
                          {formatTime(train.arrivalTime)}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-rail-ink">{train.to}</p>
                        <p className="mt-0.5 text-xs text-rail-ink-muted">
                          {formatDate(train.arrivalTime)}
                        </p>
                      </div>
                    </div>
                  </section>

                  <section
                    aria-labelledby="seats-heading"
                    className="rounded-2xl border border-rail-border bg-rail-cream/50 p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <h2 id="seats-heading" className="text-sm font-semibold text-rail-ink">
                          Seat availability
                        </h2>
                        <p className="mt-1 text-xs text-rail-ink-muted">
                          {availableSeats} of {train.totalSeats} seats left
                        </p>
                      </div>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                          seatStatus.chipClassName,
                        )}
                      >
                        {seatStatus.label}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label="Seat availability"
                      aria-valuemin={0}
                      aria-valuemax={train.totalSeats}
                      aria-valuenow={availableSeats}
                      className="mt-3 h-2 overflow-hidden rounded-full bg-rail-border"
                    >
                      <div
                        className={cn("h-full rounded-full", seatStatus.barClassName)}
                        style={{ width: `${seatPercent}%` }}
                      />
                    </div>
                  </section>

                  <section aria-labelledby="seat-picker-heading">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2
                        id="seat-picker-heading"
                        className="text-xs font-semibold uppercase tracking-[0.16em] text-rail-ink-muted"
                      >
                        Choose your seats
                      </h2>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-rail-cream px-2.5 py-1 text-[11px] font-semibold text-rail-ink-muted">
                        <Ticket className="size-3.5 text-rail-blue" aria-hidden="true" />
                        Up to 6 seats per booking
                      </span>
                    </div>
                    <div className="mt-4">
                      {seatMap ? (
                        <SeatMap
                          seatMap={seatMap}
                          disabled={!canBook}
                          disabledReason={disabledReason}
                        />
                      ) : (
                        <div className="rounded-2xl border border-dashed border-rail-border bg-rail-paper px-4 py-8 text-center text-sm text-rail-ink-muted">
                          The seat map is unavailable right now. Refresh the page to try again.
                        </div>
                      )}
                    </div>
                  </section>

                  <section aria-labelledby="details-heading">
                    <h2
                      id="details-heading"
                      className="text-xs font-semibold uppercase tracking-[0.16em] text-rail-ink-muted"
                    >
                      Train details
                    </h2>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <InfoTile
                        icon={TrainFront}
                        label="Train number"
                        value={`#${train.trainNumber}`}
                      />
                      <InfoTile
                        icon={Ticket}
                        label="Train type"
                        value={trainTypeLabels[train.trainType]}
                      />
                      <InfoTile
                        icon={Users}
                        label="Total seats"
                        value={`${train.totalSeats} seats`}
                      />
                      <InfoTile icon={MapPin} label="Route" value={`${train.from} → ${train.to}`} />
                    </div>
                  </section>
                </div>

                <aside className="lg:sticky lg:top-24 lg:self-start">
                  <div className="rounded-3xl border border-rail-border bg-rail-cream/70 p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-rail-blue">
                      Book this journey
                    </p>
                    <p className="mt-2 flex items-baseline gap-1.5 text-2xl font-bold text-rail-ink">
                      {seatTypeCount > 1 ? (
                        <span className="text-xs font-medium uppercase tracking-[0.14em] text-rail-ink-muted">
                          from
                        </span>
                      ) : null}
                      {formatCurrency(fromFare)}
                      <span className="text-sm font-medium text-rail-ink-muted">/ seat</span>
                    </p>

                    <div className="mt-4 space-y-1.5 rounded-xl border border-dashed border-rail-border bg-rail-paper px-3.5 py-3 text-xs text-rail-ink-muted">
                      <p className="flex items-center justify-between gap-3">
                        <span>Route</span>
                        <span className="text-right font-semibold text-rail-ink">
                          {train.from} → {train.to}
                        </span>
                      </p>
                      <p className="flex items-center justify-between gap-3">
                        <span>Departs</span>
                        <span className="text-right font-semibold text-rail-ink">
                          {formatDateTime(train.departureTime)}
                        </span>
                      </p>
                      <p className="flex items-center justify-between gap-3">
                        <span>Arrives</span>
                        <span className="text-right font-semibold text-rail-ink">
                          {formatDateTime(train.arrivalTime)}
                        </span>
                      </p>
                    </div>

                    <div className="mt-4">
                      <TrainActions
                        trainId={train.id}
                        canBook={canBook}
                        disabledReason={disabledReason}
                      />
                    </div>

                    <p className="mt-3 text-center text-[11px] leading-5 text-rail-ink-muted">
                      Booking opens soon — save this train to pick up where you left off.
                    </p>
                  </div>
                </aside>
              </div>
            </SeatSelectionProvider>

            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-rail-border px-6 py-4 text-xs text-rail-ink-muted sm:px-10">
              <p className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-rail-green" aria-hidden="true" />
                All times are shown in Bangladesh time.
              </p>
              <p className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3.5 text-rail-blue" aria-hidden="true" />
                Train #{train.trainNumber} · {train.from} → {train.to}
              </p>
            </footer>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  );
}
