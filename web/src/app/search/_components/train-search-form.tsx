"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, CalendarDays, MapPin, Search, TrainFront } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const fieldClasses =
  "h-11 rounded-xl border-rail-border bg-white pl-10 text-sm text-rail-ink shadow-none transition-colors placeholder:text-rail-ink-muted/60 hover:border-rail-blue/50 focus-visible:border-rail-blue focus-visible:ring-rail-blue/25";

const labelClasses = "text-xs font-semibold uppercase tracking-[0.12em] text-rail-ink-muted";

const iconClasses =
  "pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-rail-blue/70";

const popularRoutes = [
  { from: "Dhaka", to: "Chattogram" },
  { from: "Dhaka", to: "Sylhet" },
  { from: "Chattogram", to: "Sylhet" },
] as const;

interface TrainSearchFormProps {
  from: string;
  to: string;
  date: string;
  hasFilters: boolean;
}

export function TrainSearchForm({ from, to, date, hasFilters }: TrainSearchFormProps) {
  const [fromValue, setFromValue] = useState(from);
  const [toValue, setToValue] = useState(to);

  function swapStations() {
    setFromValue(toValue);
    setToValue(fromValue);
  }

  return (
    <form
      action="/search"
      method="get"
      aria-label="Search trains"
      className="rounded-3xl border border-rail-border bg-rail-paper p-4 shadow-[0_30px_70px_-40px_rgba(11,27,43,0.6)] sm:p-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-rail-blue/10 text-rail-blue ring-1 ring-rail-blue/15">
            <TrainFront className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-rail-ink">Plan your trip</p>
            <p className="text-xs text-rail-ink-muted">
              Search by route and date — all times in Bangladesh time.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rail-green/10 px-2.5 py-1 text-[11px] font-semibold text-rail-green">
          <span
            aria-hidden="true"
            className="motion-safe:animate-soft-pulse size-1.5 rounded-full bg-rail-green"
          />
          Live schedules
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr_1.05fr_auto] lg:items-end">
        <div className="space-y-2">
          <Label htmlFor="search-from" className={labelClasses}>
            From station
          </Label>
          <div className="relative">
            <MapPin className={iconClasses} aria-hidden="true" />
            <Input
              id="search-from"
              name="from"
              value={fromValue}
              onChange={(event) => setFromValue(event.target.value)}
              placeholder="e.g. Dhaka"
              autoComplete="off"
              className={fieldClasses}
            />
          </div>
        </div>

        <div className="hidden lg:flex lg:items-end lg:justify-center lg:pb-0.5">
          <button
            type="button"
            onClick={swapStations}
            disabled={!fromValue && !toValue}
            aria-label="Swap departure and arrival stations"
            title="Swap stations"
            className="flex size-11 items-center justify-center rounded-full border border-rail-border bg-white text-rail-blue transition-all duration-200 hover:-translate-y-0.5 hover:border-rail-blue hover:bg-rail-blue hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-paper active:translate-y-0 disabled:pointer-events-none disabled:opacity-40"
          >
            <ArrowLeftRight className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2">
          <Label htmlFor="search-to" className={labelClasses}>
            To station
          </Label>
          <div className="relative">
            <MapPin className={iconClasses} aria-hidden="true" />
            <Input
              id="search-to"
              name="to"
              value={toValue}
              onChange={(event) => setToValue(event.target.value)}
              placeholder="e.g. Chattogram"
              autoComplete="off"
              className={fieldClasses}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="search-date" className={labelClasses}>
            Journey date
          </Label>
          <div className="relative">
            <CalendarDays className={iconClasses} aria-hidden="true" />
            <Input
              id="search-date"
              name="date"
              type="date"
              defaultValue={date}
              className={cn(fieldClasses, "[color-scheme:light]")}
            />
          </div>
        </div>

        <Button
          type="submit"
          className="h-11 w-full rounded-xl bg-rail-blue px-6 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-rail-blue-dark focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-paper active:translate-y-0 lg:w-auto"
        >
          <Search className="size-4" aria-hidden="true" />
          Search trains
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2 border-t border-dashed border-rail-border pt-4">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-rail-ink-muted">
          Popular
        </span>
        {popularRoutes.map((route) => (
          <Link
            key={`${route.from}-${route.to}`}
            href={`/search?from=${encodeURIComponent(route.from)}&to=${encodeURIComponent(route.to)}`}
            className="rounded-full border border-rail-border bg-rail-cream/60 px-3 py-1 text-xs font-medium text-rail-ink-muted transition-colors hover:border-rail-blue/40 hover:bg-rail-blue/5 hover:text-rail-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-paper"
          >
            {route.from} → {route.to}
          </Link>
        ))}
        {hasFilters ? (
          <Link
            href="/search"
            className="ml-auto text-xs font-semibold text-rail-blue underline-offset-2 hover:text-rail-blue-dark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-paper"
          >
            Clear filters
          </Link>
        ) : null}
      </div>
    </form>
  );
}
