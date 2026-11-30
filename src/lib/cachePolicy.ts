/**
 * Pure cache policy — no I/O, no store imports — so it stays unit-testable
 * without pulling in the Supabase client (which is server-only).
 */

import type { DayRaw } from './scoring';

const DEFAULT_TTL_MINUTES = 60;

/** Serve cached data as "stale" for at most 24 h when Open-Meteo is unreachable. */
export const MAX_STALE_MS = 24 * 60 * 60 * 1000;

export function cacheTtlMs(): number {
  const raw = Number(process.env.CACHE_TTL_MINUTES);
  const minutes = Number.isFinite(raw) && raw >= 0 ? raw : DEFAULT_TTL_MINUTES;
  return minutes * 60 * 1000;
}

/**
 * True when a cached forecast is both unexpired AND anchored to today.
 * The second condition matters around midnight: a row cached at 23:59 is not
 * expired at 00:01, but its first day is yesterday — scoring it would label
 * the wrong day "today", so we refetch instead.
 */
export function isCacheRowUsable(
  row: { expiresAt: string; forecast: { days: DayRaw[] } },
  todayISO: string,
): boolean {
  const notExpired = new Date(row.expiresAt).getTime() > Date.now();
  const coversToday = row.forecast.days[0]?.date === todayISO;
  return notExpired && coversToday;
}

/** True when a row is too old to serve as stale fallback data. */
export function isRowStaleUsable(
  row: { fetchedAt: string; forecast: { days: DayRaw[] } },
  todayISO: string,
): boolean {
  const coversToday = row.forecast.days[0]?.date === todayISO;
  const notTooOld = Date.now() - new Date(row.fetchedAt).getTime() <= MAX_STALE_MS;
  return coversToday && notTooOld;
}
