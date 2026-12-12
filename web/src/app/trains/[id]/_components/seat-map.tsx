"use client";

import { useState } from "react";
import { DoorOpen, Toilet } from "lucide-react";

import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SeatMapCategory, SeatMapClass, SeatMapSeat, TrainSeatMap } from "@/types/train";

import { MAX_SEATS_PER_BOOKING, useSeatSelection } from "./seat-selection";

const SEATS_PER_ROW = 5;
const SEAT_COLUMNS =
  "grid-cols-[repeat(2,2.5rem)_1.25rem_repeat(3,2.5rem)] sm:grid-cols-[repeat(2,2.75rem)_1.5rem_repeat(3,2.75rem)]";

function categoryFreeSeats(category: SeatMapCategory) {
  return category.seats.filter((seat) => seat.status === "available").length;
}

function classSeatCount(seatClass: SeatMapClass) {
  return seatClass.categories.reduce((sum, category) => sum + category.seatCount, 0);
}

function classFreeSeats(seatClass: SeatMapClass) {
  return seatClass.categories.reduce((sum, category) => sum + categoryFreeSeats(category), 0);
}

function classMinFare(seatClass: SeatMapClass) {
  const fares = seatClass.categories.map((category) => category.fare);

  return fares.length > 0 ? Math.min(...fares) : 0;
}

function categorySeatRange(category: SeatMapCategory) {
  const first = category.seats[0]?.label;
  const last = category.seats[category.seats.length - 1]?.label;

  if (!first || !last) {
    return "";
  }

  return first === last ? `Seat ${first}` : `Seats ${first}–${last}`;
}

function SeatButton({ seat, category }: { seat: SeatMapSeat; category: SeatMapCategory }) {
  const { isSeatSelectable, selectedSeats, toggleSeat } = useSeatSelection();
  const isSelected = selectedSeats.some((selected) => selected.id === seat.id);
  const isBooked = seat.status === "booked";
  const canSelect = isSeatSelectable(seat.id);

  return (
    <button
      type="button"
      onClick={() =>
        toggleSeat({
          id: seat.id,
          label: seat.label,
          categoryCode: category.code,
          categoryName: category.name,
          fare: category.fare,
        })
      }
      disabled={isBooked || !canSelect}
      aria-pressed={isSelected}
      aria-label={`Seat ${seat.label} in ${category.name} — ${
        isSelected ? "selected" : isBooked ? "booked" : "available"
      }`}
      title={`${category.name} · Seat ${seat.label} · ${
        isSelected ? "Selected" : isBooked ? "Booked" : formatCurrency(category.fare)
      }`}
      className={cn(
        "flex size-10 items-center justify-center rounded-lg border text-[11px] font-semibold transition-all sm:size-11 sm:text-xs",
        isSelected
          ? "border-rail-blue bg-rail-blue text-white shadow-sm"
          : isBooked
            ? "cursor-not-allowed border-rail-border/60 bg-rail-ink/5 text-rail-ink-muted/35 line-through"
            : "border-rail-border bg-white text-rail-ink hover:border-rail-blue hover:bg-rail-blue/5",
        !isSelected && !isBooked && !canSelect && "cursor-not-allowed opacity-40",
      )}
    >
      {seat.label}
    </button>
  );
}

function SeatRow({ seats, category }: { seats: SeatMapSeat[]; category: SeatMapCategory }) {
  const cells = Array.from({ length: SEATS_PER_ROW }, (_, index) => seats[index]);

  function renderSeat(seat: SeatMapSeat | undefined, index: number) {
    return seat ? (
      <SeatButton key={seat.id} seat={seat} category={category} />
    ) : (
      <span key={`empty-${index}`} aria-hidden="true" className="size-10 sm:size-11" />
    );
  }

  return (
    <div className={cn("grid items-center gap-1.5", SEAT_COLUMNS)}>
      {cells.slice(0, 2).map(renderSeat)}
      <span aria-hidden="true" className="flex h-10 items-center justify-center sm:h-11">
        <span className="h-full w-px border-l border-dashed border-rail-border" />
      </span>
      {cells.slice(2).map(renderSeat)}
    </div>
  );
}

export function SeatMap({
  seatMap,
  disabled,
  disabledReason,
}: {
  seatMap: TrainSeatMap;
  disabled: boolean;
  disabledReason?: string;
}) {
  const firstClass = seatMap.classes[0];
  const [activeClassCode, setActiveClassCode] = useState(firstClass?.code ?? "");
  const [activeCategoryCode, setActiveCategoryCode] = useState(
    firstClass?.categories[0]?.code ?? "",
  );
  const { selectedSeats, maxSeats, clearSeats } = useSeatSelection();

  const activeClass =
    seatMap.classes.find((seatClass) => seatClass.code === activeClassCode) ?? firstClass;
  const activeCategory =
    activeClass?.categories.find((category) => category.code === activeCategoryCode) ??
    activeClass?.categories[0];

  if (!activeClass || !activeCategory) {
    return (
      <div className="rounded-2xl border border-dashed border-rail-border bg-rail-paper px-4 py-8 text-center text-sm text-rail-ink-muted">
        This train does not have a seat map yet.
      </div>
    );
  }

  function selectClass(seatClass: SeatMapClass) {
    setActiveClassCode(seatClass.code);
    setActiveCategoryCode(seatClass.categories[0]?.code ?? "");
  }

  const rows = Array.from(
    { length: Math.ceil(activeCategory.seats.length / SEATS_PER_ROW) },
    (_, index) =>
      activeCategory.seats.slice(index * SEATS_PER_ROW, index * SEATS_PER_ROW + SEATS_PER_ROW),
  );

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Travel classes" className="grid gap-2 sm:grid-cols-3">
        {seatMap.classes.map((seatClass) => {
          const active = seatClass.code === activeClass.code;
          const total = classSeatCount(seatClass);
          const free = classFreeSeats(seatClass);
          const freePercent = total > 0 ? Math.round((free / total) * 100) : 0;
          const selectedInClass = selectedSeats.filter((seat) =>
            seatClass.categories.some((category) => category.code === seat.categoryCode),
          ).length;

          return (
            <button
              key={seatClass.code}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectClass(seatClass)}
              className={cn(
                "rounded-2xl border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream",
                active
                  ? "border-rail-blue bg-rail-blue text-white shadow-[0_12px_30px_-18px_rgba(20,72,143,0.9)]"
                  : "border-rail-border bg-white text-rail-ink hover:-translate-y-0.5 hover:border-rail-blue/50 hover:shadow-sm",
              )}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="text-sm font-semibold leading-5">{seatClass.name}</span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                    active ? "bg-white/20 text-white" : "bg-rail-cream text-rail-ink-muted",
                  )}
                >
                  {selectedInClass > 0 ? `${selectedInClass} picked` : `${free} free`}
                </span>
              </span>
              <span
                className={cn(
                  "mt-1.5 block text-[11px]",
                  active ? "text-white/75" : "text-rail-ink-muted",
                )}
              >
                Seats 1–{total} · {seatClass.categories.length} seat types
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "mt-2 block h-1 overflow-hidden rounded-full",
                  active ? "bg-white/20" : "bg-rail-cream",
                )}
              >
                <span
                  className={cn(
                    "block h-full rounded-full",
                    active ? "bg-rail-gold" : "bg-rail-green",
                  )}
                  style={{ width: `${freePercent}%` }}
                />
              </span>
              <span
                className={cn(
                  "mt-0.5 block text-[11px] font-semibold",
                  active ? "text-rail-gold" : "text-rail-blue",
                )}
              >
                From {formatCurrency(classMinFare(seatClass))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-rail-border bg-rail-paper p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-rail-ink">{activeClass.name}</p>
            <p className="mt-0.5 text-[11px] text-rail-ink-muted">
              Choose a seat type, then pick your seats.
            </p>
          </div>
          <span className="rounded-full bg-rail-cream px-2.5 py-1 text-[11px] font-semibold text-rail-ink-muted">
            {classFreeSeats(activeClass)} of {classSeatCount(activeClass)} seats free
          </span>
        </div>

        <div
          role="tablist"
          aria-label={`Seat types in ${activeClass.name}`}
          className="mt-3 flex gap-2 overflow-x-auto pb-1"
        >
          {activeClass.categories.map((category) => {
            const active = category.code === activeCategory.code;
            const selectedInCategory = selectedSeats.filter(
              (seat) => seat.categoryCode === category.code,
            ).length;

            return (
              <button
                key={category.code}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategoryCode(category.code)}
                className={cn(
                  "shrink-0 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-paper",
                  active
                    ? "border-rail-blue bg-rail-blue/10 text-rail-ink"
                    : "border-rail-border bg-white text-rail-ink hover:border-rail-blue/50 hover:bg-rail-cream/60",
                )}
              >
                <span className="flex items-center gap-2 text-xs font-semibold">
                  {category.name}
                  {selectedInCategory > 0 ? (
                    <span className="rounded-full bg-rail-blue px-1.5 text-[10px] font-semibold text-white">
                      {selectedInCategory}
                    </span>
                  ) : null}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-rail-ink-muted">
                  {categorySeatRange(category)}
                  <span aria-hidden="true">·</span>
                  {formatCurrency(category.fare)}
                  <span aria-hidden="true">·</span>
                  {categoryFreeSeats(category)} free
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 rounded-2xl border border-rail-border bg-white px-2 py-3 shadow-inner sm:px-4 sm:py-4">
          <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-rail-ink-muted">
            <span className="inline-flex items-center gap-1">
              <DoorOpen className="size-3.5 text-rail-blue" aria-hidden="true" />
              Door
            </span>
            <span className="truncate text-rail-ink">
              {activeCategory.name} · {categorySeatRange(activeCategory)} ·{" "}
              {formatCurrency(activeCategory.fare)}
            </span>
            <span className="inline-flex items-center gap-1">
              Door
              <DoorOpen className="size-3.5 text-rail-blue" aria-hidden="true" />
            </span>
          </div>

          <div className="mt-3 flex justify-center overflow-x-auto py-1">
            <div className="flex flex-col gap-1.5">
              {rows.map((row, index) => (
                <SeatRow
                  key={`${activeCategory.code}-row-${index}`}
                  seats={row}
                  category={activeCategory}
                />
              ))}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-rail-ink-muted">
              <DoorOpen className="size-3.5 text-rail-blue" aria-hidden="true" />
              Front
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-rail-border bg-rail-paper px-2 py-0.5 text-[10px] font-medium text-rail-ink-muted">
              <Toilet className="size-3 text-rail-blue" aria-hidden="true" />
              Toilet
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-rail-ink-muted">
              Rear
              <DoorOpen className="size-3.5 text-rail-blue" aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-rail-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-3 rounded border border-rail-border bg-white" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-3 rounded bg-rail-blue" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-3 rounded bg-rail-ink/10" />
          Booked
        </span>
        <span className="ml-auto inline-flex items-center gap-2">
          {selectedSeats.length > 0 ? (
            <button
              type="button"
              onClick={clearSeats}
              className="rounded-sm text-[11px] font-semibold text-rail-blue transition-colors hover:text-rail-blue-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-cream"
            >
              Clear selection
            </button>
          ) : null}
          <span className="rounded-full bg-rail-cream px-2 py-0.5 font-semibold text-rail-ink-muted">
            {selectedSeats.length} / {maxSeats} selected
          </span>
        </span>
      </div>

      {disabled && disabledReason ? (
        <p role="status" className="text-xs leading-5 text-rail-red">
          {disabledReason}
        </p>
      ) : null}

      {!disabled && selectedSeats.length >= MAX_SEATS_PER_BOOKING ? (
        <p role="status" className="text-xs leading-5 text-rail-ink-muted">
          You can select up to {MAX_SEATS_PER_BOOKING} seats per booking.
        </p>
      ) : null}
    </div>
  );
}
