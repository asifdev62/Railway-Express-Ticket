import type { Metadata } from "next";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  Search,
  ShieldCheck,
  Ticket,
  TrainFront,
} from "lucide-react";

import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { cn } from "@/lib/utils";
import type { Train } from "@/types/train";

import { TrainCard } from "./_components/train-card";
import { TrainSearchForm } from "./_components/train-search-form";

const apiInternalUrl = process.env.API_INTERNAL_URL ?? "http://localhost:5000";
const PAGE_SIZE = 8;

export const metadata: Metadata = {
  title: "Find Trains | Railway Ticket Express",
  description: "Search active trains by route and journey date.",
};

const benefits = [
  { icon: ShieldCheck, label: "Secure checkout" },
  { icon: Clock3, label: "Instant confirmation" },
  { icon: Ticket, label: "No hidden fees" },
] as const;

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

function buildSearchHref(filters: SearchFilters, page: number) {
  const params = new URLSearchParams();

  if (filters.from) {
    params.set("from", filters.from);
  }

  if (filters.to) {
    params.set("to", filters.to);
  }

  if (filters.date) {
    params.set("date", filters.date);
  }

  if (page > 1) {
    params.set("page", String(page));
  }

  const query = params.toString();

  return query ? `/search?${query}` : "/search";
}

type PageItem = number | "ellipsis";

function getPageItems(totalPages: number, currentPage: number): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const items: PageItem[] = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) {
    items.push("ellipsis");
  }

  for (let page = start; page <= end; page += 1) {
    items.push(page);
  }

  if (end < totalPages - 1) {
    items.push("ellipsis");
  }

  items.push(totalPages);

  return items;
}

const paginationLinkClasses =
  "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-lg border border-rail-border bg-rail-paper px-2.5 text-sm font-medium text-rail-ink transition-colors hover:border-rail-blue/50 hover:text-rail-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream";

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

  const filters: SearchFilters = { from, to, date };
  const totalTrains = trains.length;
  const totalPages = Math.max(1, Math.ceil(totalTrains / PAGE_SIZE));
  const requestedPage = Number.parseInt(readParam(params.page), 10);
  const currentPage =
    Number.isInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, totalPages) : 1;
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const pageTrains = trains.slice(startIndex, startIndex + PAGE_SIZE);
  const pageItems = getPageItems(totalPages, currentPage);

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
        <section className="relative isolate overflow-hidden bg-rail-blue-dark pb-20 pt-8 text-white sm:pt-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(ellipse at 15% 0%, rgba(47,111,176,0.55), transparent 55%), radial-gradient(ellipse at 100% 100%, rgba(233,185,73,0.16), transparent 50%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
              backgroundSize: "22px 22px",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 -top-32 size-96 rounded-full border border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-8 -top-14 size-60 rounded-full border border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -right-20 size-96 rounded-full border border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 right-24 size-52 rounded-full border border-white/10"
          />

          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/85 backdrop-blur-sm">
                  <Search className="size-3.5 text-rail-gold" aria-hidden="true" />
                  Find trains
                </span>
                <h1 className="mt-4 text-balance text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                  Find your next <span className="text-rail-gold">railway journey</span>
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-white/75 sm:text-base sm:leading-7">
                  Search live timetables by route and date, compare departures, and reserve your
                  seat in minutes. All departure and arrival times are shown in Bangladesh time.
                </p>
              </div>

              <ul
                aria-label="Booking benefits"
                className="grid grid-cols-3 gap-2 sm:gap-3 lg:shrink-0"
              >
                {benefits.map(({ icon: Icon, label }) => (
                  <li
                    key={label}
                    className="rounded-2xl border border-white/15 bg-white/5 px-2.5 py-2.5 backdrop-blur-sm sm:px-3 sm:py-3"
                  >
                    <span className="flex size-8 items-center justify-center rounded-full bg-white/10">
                      <Icon className="size-4 text-rail-gold" aria-hidden="true" />
                    </span>
                    <p className="mt-2 text-[11px] font-medium leading-4 text-white/80">{label}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <div className="relative z-10 mx-auto -mt-14 max-w-6xl px-4 sm:px-6">
          <TrainSearchForm from={from} to={to} date={date} hasFilters={hasFilters} />
        </div>

        <section className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pb-20 sm:pt-10">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rail-border pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-rail-blue">
                Timetable
              </p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-rail-ink sm:text-2xl">
                {hasFilters ? "Search results" : "All active trains"}
              </h2>
              <p className="mt-1 text-sm text-rail-ink-muted">
                {hasFilters
                  ? `${totalTrains} ${totalTrains === 1 ? "train" : "trains"} matched your filters.`
                  : `${totalTrains} ${totalTrains === 1 ? "train" : "trains"} currently available.`}
              </p>
            </div>
            {!error && totalTrains > 0 ? (
              <p className="inline-flex items-center gap-1.5 rounded-full bg-rail-paper px-3 py-1 text-[11px] font-medium text-rail-ink-muted ring-1 ring-rail-border">
                <Clock3 className="size-3.5 text-rail-blue" aria-hidden="true" />
                Sorted by earliest departure
              </p>
            ) : null}
          </div>

          {error ? (
            <div
              role="alert"
              className="mt-6 rounded-2xl border border-rail-red/20 bg-rail-red/5 px-4 py-3.5 text-sm text-rail-red-dark"
            >
              {error}
            </div>
          ) : trains.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-dashed border-rail-border bg-rail-paper px-6 py-14 text-center">
              <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-rail-cream text-rail-blue">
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
              {hasFilters ? (
                <Link
                  href="/search"
                  className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-rail-blue px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rail-blue-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-paper"
                >
                  Browse all trains
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          ) : (
            <>
              <ul className="mt-6 grid gap-4 md:grid-cols-2">
                {pageTrains.map((train) => (
                  <li key={train.id}>
                    <TrainCard train={train} />
                  </li>
                ))}
              </ul>

              {totalPages > 1 ? (
                <nav
                  aria-label="Train results pages"
                  className="mt-8 flex flex-col items-center gap-3 border-t border-rail-border pt-6"
                >
                  <p className="text-xs text-rail-ink-muted">
                    Showing {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, totalTrains)} of{" "}
                    {totalTrains} trains · Page {currentPage} of {totalPages}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {currentPage > 1 ? (
                      <Link
                        href={buildSearchHref(filters, currentPage - 1)}
                        aria-label="Previous page"
                        className={paginationLinkClasses}
                      >
                        <ChevronLeft className="size-4" aria-hidden="true" />
                        <span className="sr-only sm:not-sr-only">Prev</span>
                      </Link>
                    ) : (
                      <span
                        aria-disabled="true"
                        className={cn(paginationLinkClasses, "pointer-events-none opacity-40")}
                      >
                        <ChevronLeft className="size-4" aria-hidden="true" />
                        <span className="sr-only sm:not-sr-only">Prev</span>
                      </span>
                    )}

                    {pageItems.map((item, index) =>
                      item === "ellipsis" ? (
                        <span
                          key={`ellipsis-${index}`}
                          aria-hidden="true"
                          className="px-1 text-sm text-rail-ink-muted"
                        >
                          …
                        </span>
                      ) : (
                        <Link
                          key={item}
                          href={buildSearchHref(filters, item)}
                          aria-label={`Page ${item}`}
                          aria-current={item === currentPage ? "page" : undefined}
                          className={cn(
                            paginationLinkClasses,
                            item === currentPage &&
                              "border-rail-blue bg-rail-blue text-white hover:border-rail-blue hover:text-white",
                          )}
                        >
                          {item}
                        </Link>
                      ),
                    )}

                    {currentPage < totalPages ? (
                      <Link
                        href={buildSearchHref(filters, currentPage + 1)}
                        aria-label="Next page"
                        className={paginationLinkClasses}
                      >
                        <span className="sr-only sm:not-sr-only">Next</span>
                        <ChevronRight className="size-4" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span
                        aria-disabled="true"
                        className={cn(paginationLinkClasses, "pointer-events-none opacity-40")}
                      >
                        <span className="sr-only sm:not-sr-only">Next</span>
                        <ChevronRight className="size-4" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                </nav>
              ) : null}
            </>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
