export const TZ = "America/Sao_Paulo";

/** Today in São Paulo, as YYYY-MM-DD. The server runs in UTC, so this matters:
 *  without it, anything after 21:00 local would default to tomorrow's date. */
export function todayISO(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

/** Parse at midday UTC so no timezone shift can ever move the calendar day. */
function parse(iso: string): Date {
  return new Date(`${iso}T12:00:00Z`);
}

function fmt(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function isValidISO(v: string | undefined | null): v is string {
  return !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(parse(v).getTime());
}

export function addDays(iso: string, n: number): string {
  const d = parse(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return fmt(d);
}

export function addMonths(iso: string, n: number): string {
  const d = parse(iso);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = daysInMonth(fmt(d));
  d.setUTCDate(Math.min(day, last));
  return fmt(d);
}

/** Weeks start Monday. */
export function startOfWeek(iso: string): string {
  const d = parse(iso);
  const offset = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - offset);
  return fmt(d);
}

export function startOfMonth(iso: string): string {
  return `${iso.slice(0, 7)}-01`;
}

export function daysInMonth(iso: string): number {
  const d = parse(startOfMonth(iso));
  d.setUTCMonth(d.getUTCMonth() + 1);
  d.setUTCDate(0);
  return d.getUTCDate();
}

export function endOfMonth(iso: string): string {
  return `${iso.slice(0, 7)}-${String(daysInMonth(iso)).padStart(2, "0")}`;
}

export function rangeOfDays(from: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(from, i));
}

/** Inclusive: daysBetween('2026-08-01','2026-08-01') === 1. */
export function daysBetween(from: string, to: string): number {
  const ms = parse(to).getTime() - parse(from).getTime();
  return Math.floor(ms / 86_400_000) + 1;
}

export function daysInRange(from: string, to: string): string[] {
  return rangeOfDays(from, Math.max(0, daysBetween(from, to)));
}

export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(parse(iso));
}

export function formatFullDay(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(parse(iso));
}

export function formatWeekday(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    timeZone: "UTC",
  }).format(parse(iso));
}

export function startOfYear(iso: string): string {
  return `${iso.slice(0, 4)}-01-01`;
}

export function endOfYear(iso: string): string {
  return `${iso.slice(0, 4)}-12-31`;
}

export function formatDayWithYear(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parse(iso));
}

/** Names the range the way a person would: a single day, a whole month, a
 *  whole year, or an explicit span. This is what the report headline uses,
 *  so "August 2026" reads as a monthly report without anyone labelling it. */
export function describeRange(from: string, to: string): string {
  if (from === to) return formatDayWithYear(from);

  if (from === startOfYear(from) && to === endOfYear(from)) {
    return from.slice(0, 4);
  }

  if (from === startOfMonth(from) && to === endOfMonth(from)) {
    return formatMonth(from);
  }

  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  return sameYear
    ? `${formatDay(from)} – ${formatDayWithYear(to)}`
    : `${formatDayWithYear(from)} – ${formatDayWithYear(to)}`;
}

export function formatMonth(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(parse(iso));
}
