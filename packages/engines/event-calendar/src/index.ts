/**
 * Placeholder event-calendar engine: pure helpers for listing events.
 * The events themselves come from the app (sample data now, D1 in Phase 3).
 */

export interface CalendarEvent {
  id: string;
  title: string;
  /** ISO 8601 date, e.g. "2027-03-14". */
  date: string;
  location: string;
  url?: string;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(date: string): boolean {
  if (!ISO_DATE.test(date)) return false;
  const d = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

/** Events on or after `today` (ISO date), soonest first. Invalid dates are dropped. */
export function upcomingEvents(events: readonly CalendarEvent[], today: string): CalendarEvent[] {
  return events
    .filter((e) => isValidIsoDate(e.date) && e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

/** Format an ISO date for display, e.g. "Sun, 14 Mar 2027". Timezone-independent. */
export function formatEventDate(date: string, locale = "en-GB"): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}
