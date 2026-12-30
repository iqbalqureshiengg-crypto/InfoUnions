import { istToIso, isoToIstInput } from "@/lib/admin/helpers";
import { formatDateTime } from "@/lib/utils";

/**
 * The dates and times a member offers when they ask for a meeting. They are kept in
 * vendor_meetings.preferred_times as ISO times separated by commas. Requests made before
 * this existed hold free text there, e.g. "Weekday afternoons".
 */
export const OFFERED_FIELDS = ["time1", "time2", "time3"] as const;
export const OFFERED_REQUIRED = 2;
const NOTICE_HOURS = 24;
const MAX_DAYS = 90;
const HOUR = 3600_000;

/** Limits for the date fields, in India time. */
export const offeredRange = () => ({
  min: isoToIstInput(new Date(Date.now() + (NOTICE_HOURS + 1) * HOUR).toISOString()).replace(/\d\d$/, "00"),
  max: isoToIstInput(new Date(Date.now() + MAX_DAYS * 24 * HOUR).toISOString()),
});

export function readOfferedTimes(form: FormData): { value: string } | { errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const times: string[] = [];
  OFFERED_FIELDS.forEach((name, i) => {
    const typed = String(form.get(name) ?? "").trim();
    if (!typed) {
      if (i < OFFERED_REQUIRED) errors[name] = "Choose a date and time.";
      return;
    }
    const iso = istToIso(typed);
    const wait = iso ? Date.parse(iso) - Date.now() : NaN;
    if (!iso || Number.isNaN(wait)) errors[name] = "Choose a date and time.";
    else if (wait < NOTICE_HOURS * HOUR) errors[name] = "Choose a time at least 24 hours from now.";
    else if (wait > MAX_DAYS * 24 * HOUR) errors[name] = `Choose a time in the next ${MAX_DAYS} days.`;
    else if (times.includes(iso)) errors[name] = "You've already offered this time.";
    else times.push(iso);
  });
  return Object.keys(errors).length ? { errors } : { value: times.sort().join(",") };
}

/** The exact times in a request, or none if it holds free text. */
export function offeredTimes(stored: string | null | undefined): string[] {
  const parts = stored?.split(",") ?? [];
  return parts.every((p) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\.000Z$/.test(p)) ? parts : [];
}

/** Times the vendor can still choose. */
export const openTimes = (stored: string | null | undefined) => offeredTimes(stored).filter((t) => Date.parse(t) > Date.now());

export function offeredTimesText(stored: string | null | undefined) {
  const times = offeredTimes(stored);
  return times.length ? times.map((t) => formatDateTime(t)).join("; ") : stored || null;
}
