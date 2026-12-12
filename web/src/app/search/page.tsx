import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin, Search, Ticket, TrainFront, Users } from "lucide-react";

import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { trainTypeLabels, type Train } from "@/types/train";

const apiInternalUrl = process.env.API_INTERNAL_URL ?? "http://localhost:5000";

export const metadata: Metadata = {
  title: "Find Trains | Railway Ticket Express",
  description: "Search active trains by route and journey date.",
};

interface SearchFilters {
  from: string;
  to: string;
  date: string;
}

interface SearchResult {
  trains: Train[];
  error: string | null;
}

function readParam(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

async function findTrains({ from, to, date }: SearchFilters): Promise<SearchResult> {
  const params = new URLSearchParams({ status: "active" });

  if (from) {
    params.set("from", from);
  }

  if (to) {
    params.set("to", to);
  }

  if (date) {
    params.set("date", date);
  }

  try {
    const response = await fetch(`${apiInternalUrl}/api/v1/trains?${params.toString()}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        trains: [],
        error: "Could not load trains right now. Please try again in a moment.",
      };
    }

    const payload = (await response.json()) as { data?: Train[] };

    return {
      trains: Array.isArray(payload.data) ? payload.data : [],
      error: null,
    };
  } catch {
    return {
      trains: [],
      error: "Could not reach the train service. Check that the API is running and try again.",
    };
  }
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const from = readParam(params.from);
  const to = readParam(params.to);
  const rawDate = readParam(params.date);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : "";
  const hasFilters = Boolean(from || to || date);
  const { trains, error } = await findTrains({ from, to, date });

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
        <section className="border-b border-rail-border bg-rail-paper">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-rail-blue">
              <Search className="size-3.5" aria-hidden="true" />
              Find trains
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-rail-ink sm:text-3xl">
              Search the Railway Express timetable
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-rail-ink-muted">
              Enter a route and date to see active trains. Leave the filters empty to browse every
              published train. All departure and arrival times are shown in Bangladesh time.
            </p>

            <form
              action="/search"
              method="get"
              aria-label="Search trains"
              className="mt-6 grid gap-4 rounded-2xl border border-rail-border bg-rail-cream/60 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end"
            >
              <div className="space-y-2">
                <Label htmlFor="search-from" className="text-rail-ink">
                  From station
                </Label>
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-rail-blue/70"
                    aria-hidden="true"
                  />
                  <Input
                    id="search-from"
                    name="from"
                    defaultValue={from}
                    placeholder="e.g. Dhaka"
                    autoComplete="off"
                    className="h-10 border-rail-border bg-white pl-9"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="search-to" className="text-rail-ink">
                  To station
                </Label>
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-rail-blue/70"
                    aria-hidden="true"
                  />
                  <Input
                    id="search-to"
                    name="to"
                    defaultValue={to}
                    placeholder="e.g. Chattogram"
                    autoComplete="off"
                    className="h-10 border-rail-border bg-white pl-9"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="search-date" className="text-rail-ink">
                  Journey date
                </Label>
                <div className="relative">
                  <CalendarDays
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-rail-blue/70"
                    aria-hidden="true"
                  />
                  <Input
                    id="search-date"
                    name="date"
                    type="date"
                    defaultValue={date}
                    className="h-10 border-rail-border bg-white pl-9 [color-scheme:light]"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="h-10 bg-rail-blue px-5 text-sm font-semibold text-white hover:bg-rail-blue-dark focus-visible:ring-rail-blue"
              >
                <Search className="size-4" aria-hidden="true" />
                Search trains
              </Button>
            </form>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-rail-ink">
                {hasFilters ? "Search results" : "All active trains"}
              </h2>
              <p className="mt-1 text-sm text-rail-ink-muted">
                {hasFilters
                  ? `${trains.length} ${trains.length === 1 ? "train" : "trains"} matched your filters.`
                  : `${trains.length} ${trains.length === 1 ? "train" : "trains"} currently available.`}
              </p>
            </div>
            {hasFilters ? (
              <a
                href="/search"
                className="rounded-sm text-sm font-medium text-rail-blue transition-colors hover:text-rail-blue-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream"
              >
                Clear filters
              </a>
            ) : null}
          </div>

          {error ? (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rail-red/20 bg-rail-red/5 px-4 py-3 text-sm text-rail-red-dark"
            >
              {error}
            </div>
          ) : trains.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-rail-border bg-rail-paper px-6 py-12 text-center">
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-rail-cream text-rail-blue">
                <TrainFront className="size-6" aria-hidden="true" />
              </span>
              <p className="mt-4 text-sm font-semibold text-rail-ink">
                {hasFilters ? "No trains matched your search" : "No trains are published yet"}
              </p>
              <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-rail-ink-muted">
                {hasFilters
                  ? "Try a different station name or journey date, or clear the filters to see every active train."
                  : "An operator can add trains from the dashboard. Once a train is saved, it appears here."}
              </p>
            </div>
          ) : (
            <ul className="mt-5 space-y-4">
              {trains.map((train) => (
                <li key={train.id}>
                  <Link
                    href={`/trains/${train.id}`}
                    className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream"
                  >
                    <Card className="border border-rail-border bg-rail-paper ring-0 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-rail-blue/40 group-hover:shadow-md group-hover:shadow-rail-ink/5">
                      <CardContent className="grid gap-5 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
                        <div className="min-w-0 space-y-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold text-rail-ink">
                              {train.trainName}
                            </h3>
                            <span className="rounded-full bg-rail-blue/10 px-2 py-0.5 text-[11px] font-semibold text-rail-blue">
                              {trainTypeLabels[train.trainType]}
                            </span>
                            <span className="text-xs font-medium text-rail-ink-muted">
                              #{train.trainNumber}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-rail-ink">
                            <span>{train.from}</span>
                            <ArrowRight className="size-4 text-rail-ink-muted" aria-hidden="true" />
                            <span>{train.to}</span>
                          </div>

                          <div className="grid gap-2 text-xs text-rail-ink-muted sm:grid-cols-2 lg:grid-cols-3">
                            <span className="inline-flex items-center gap-1.5">
                              <CalendarDays
                                className="size-3.5 text-rail-blue/70"
                                aria-hidden="true"
                              />
                              Departs {formatDateTime(train.departureTime)}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <CalendarDays
                                className="size-3.5 text-rail-blue/70"
                                aria-hidden="true"
                              />
                              Arrives {formatDateTime(train.arrivalTime)}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Users className="size-3.5 text-rail-blue/70" aria-hidden="true" />
                              {train.availableSeats} of {train.totalSeats} seats available
                            </span>
                          </div>
                        </div>

                        <div className="border-t border-rail-border pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0 sm:text-right">
                          <p className="text-lg font-bold text-rail-blue">
                            {formatCurrency(train.ticketPrice)}
                          </p>
                          <p className="text-xs text-rail-ink-muted">from, per seat</p>
                          <span className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-rail-blue px-3.5 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-rail-blue-dark">
                            <Ticket className="size-3.5" aria-hidden="true" />
                            Book Now
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
