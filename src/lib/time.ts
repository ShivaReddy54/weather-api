/**
 * Time helpers that are always correct for Toronto, regardless of where the
 * server runs (Vercel runs in UTC) or where the visitor's phone is.
 *
 * Rules that keep this bug-free:
 *  - "Now in Toronto" comes only from Intl.DateTimeFormat with an explicit
 *    America/Toronto timeZone. We never trust the server's local clock.
 *  - Calendar math (adding days, weekday names) is done on the date string
 *    itself via UTC noon, so DST transitions can never shift a date.
 *  - Weather timestamps arrive from Open-Meteo as Toronto-local strings
 *    ("2026-12-01T14:00") and are handled with pure string slicing.
 *
 * Every function accepts `now`/`nowMs` as an optional parameter so tests can
 * pin the clock, including a DST boundary.
 */

export const TORONTO_TZ = 'America/Toronto';

/** Current hour (0–23) in Toronto. */
export function torontoHour(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TORONTO_TZ,
    hour: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(now);
  const hour = parts.find((p) => p.type === 'hour')?.value;
  return hour !== undefined ? Number(hour) : 0;
}

/** Today's date in Toronto as an ISO string, e.g. "2026-12-01". */
export function torontoDateISO(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TORONTO_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Adds days to a plain ISO date string. DST-proof (UTC noon anchor). */
export function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Human labels for an ISO date: weekday, "Mon Nov 30", long form. */
export function dayParts(iso: string): { weekday: string; monthDay: string; longDate: string } {
  const d = new Date(`${iso}T12:00:00Z`);
  return {
    weekday: new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', weekday: 'short' }).format(d),
    monthDay: new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', month: 'short', day: 'numeric' }).format(d),
    longDate: new Intl.DateTimeFormat('en-CA', {
      timeZone: 'UTC',
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).format(d),
  };
}

/** True when a date is inside the bookable window: today..today+6 (the forecast horizon). */
export function isWithinWindow(dateISO: string, todayISO: string): boolean {
  return dateISO >= todayISO && dateISO <= addDaysISO(todayISO, 6);
}

/** Compact "2 h ago"-style age of an ISO timestamp. */
export function timeAgo(iso: string, nowMs: number = Date.now()): string {
  const mins = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 60_000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}

/** "2:04 PM"-style clock time for an ISO timestamp, in Toronto time. */
export function formatTimeToronto(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: TORONTO_TZ,
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}
