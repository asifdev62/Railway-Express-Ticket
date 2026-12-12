const dateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Dhaka",
});

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Dhaka",
});

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Dhaka",
});

export function formatDate(value: string | null) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
}

export function formatDateTime(value: string | null) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "—" : dateTimeFormatter.format(date);
}

export function formatTime(value: string | null) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "—" : timeFormatter.format(date);
}

export function formatCurrency(value: number) {
  return `৳ ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value)}`;
}

/** Formats the journey length between two ISO timestamps, e.g. "3h 20m". */
export function formatDuration(departureTime: string | null, arrivalTime: string | null) {
  if (!departureTime || !arrivalTime) {
    return "—";
  }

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

// Bangladesh has used a fixed UTC+6 offset since 2009 and does not observe DST.
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

/**
 * Converts an ISO timestamp into a `datetime-local` value using Dhaka wall
 * time, which matches how train times are displayed across the app.
 */
export function toDateTimeLocalValue(value: string | null) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Date(date.getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 16);
}

/**
 * Parses a `datetime-local` value as Dhaka wall time and returns an ISO string.
 */
export function fromDhakaDateTimeInput(value: string): string | null {
  if (!value) {
    return null;
  }

  const normalized = value.length === 16 ? `${value}:00` : value;
  const date = new Date(`${normalized}+06:00`);

  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
