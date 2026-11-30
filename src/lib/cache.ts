/**
 * Forecast service — the caching layer between the API routes and Open-Meteo.
 *
 * How often do we really call Open-Meteo? At most once per city per hour, and
 * only for cities someone is actually looking at:
 *
 *   1. cache fresh (row not expired AND it still covers today)
 *        → serve from cache, zero external calls
 *   2. cache expired → fetch Open-Meteo, upsert the cache, serve "live"
 *   3. fetch failed, but the cache is less than 24 h old → serve "stale"
 *        and tell the user how old the data is (amber banner)
 *   4. fetch failed and nothing usable cached → WeatherUnavailableError,
 *        the UI shows a retry card
 *
 * The pure rules live in cachePolicy.ts (unit-tested there); this module is
 * the I/O orchestration around them.
 */

import type { City } from './cities';
import { cacheTtlMs, isCacheRowUsable, isRowStaleUsable } from './cachePolicy';
import { fetchOpenMeteo } from './openmeteo';
import type { DayRaw } from './scoring';
import { cacheStore, storageMode } from './store';
import type { StorageMode } from './store';
import { torontoDateISO } from './time';

export type ForecastSource = 'cache' | 'live' | 'stale';

export interface ForecastResult {
  forecast: { days: DayRaw[] };
  source: ForecastSource;
  fetchedAt: string;
  storage: StorageMode;
}

export class WeatherUnavailableError extends Error {
  constructor() {
    super('Weather service unavailable');
    this.name = 'WeatherUnavailableError';
  }
}

export async function getForecast(city: City): Promise<ForecastResult> {
  const today = torontoDateISO();

  let row = null;
  try {
    row = await cacheStore.get(city.slug);
  } catch (err) {
    // A cache read failure (e.g. Supabase hiccup) must not break the request:
    // fall through and fetch live instead.
    console.error('[cache] read failed:', (err as Error).message);
  }

  if (row && isCacheRowUsable(row, today)) {
    return { forecast: row.forecast, source: 'cache', fetchedAt: row.fetchedAt, storage: storageMode };
  }

  try {
    const days = await fetchOpenMeteo(city);
    const forecast = { days };
    const fetchedAt = new Date();
    const expiresAt = new Date(fetchedAt.getTime() + cacheTtlMs());
    try {
      await cacheStore.upsert(city.slug, forecast, fetchedAt, expiresAt);
    } catch (err) {
      // Serving fresh data matters more than caching it.
      console.error('[cache] write failed:', (err as Error).message);
    }
    return { forecast, source: 'live', fetchedAt: fetchedAt.toISOString(), storage: storageMode };
  } catch (err) {
    if (row && isRowStaleUsable(row, today)) {
      return { forecast: row.forecast, source: 'stale', fetchedAt: row.fetchedAt, storage: storageMode };
    }
    console.error('[weather] fetch failed:', (err as Error).message);
    throw new WeatherUnavailableError();
  }
}
