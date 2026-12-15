export function fmtDate(d: Date | null | undefined, tz: string, opts: Intl.DateTimeFormatOptions) {
  if (!d) return "TBD";
  return new Intl.DateTimeFormat("en-US", { timeZone: tz, ...opts }).format(d);
}
export const fmtTime = (d: Date | null | undefined, tz: string) =>
  fmtDate(d, tz, { hour: "numeric", minute: "2-digit" });
export const fmtDay = (d: Date | null | undefined, tz: string) =>
  fmtDate(d, tz, { weekday: "short", month: "short", day: "numeric" });
export const fmtLongDay = (d: Date | null | undefined, tz: string) =>
  fmtDate(d, tz, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
export const dayKey = (d: Date | null | undefined, tz: string) =>
  d ? fmtDate(d, tz, { year: "numeric", month: "2-digit", day: "2-digit" }) : "tbd";

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Convert a datetime-local input value in a league timezone to a Date. */
export function fromLocalInput(value: string, tz: string): Date | null {
  if (!value) return null;
  const [datePart, timePart = "00:00"] = value.split("T");
  const [y, mo, d] = datePart.split("-").map(Number);
  const [h, mi] = timePart.split(":").map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  // Find the offset of tz at that instant and correct for it.
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(new Date(guess));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asTz = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return new Date(guess - (asTz - guess));
}

/** Format a Date as a datetime-local value in a league timezone. */
export function toLocalInput(d: Date | null | undefined, tz: string): string {
  if (!d) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}
