/**
 * Open-Meteo Forecast API client.
 *
 * Free, no API key. We ask for Toronto-local times (`timezone=America/Toronto`)
 * so every timestamp arrives as a Toronto-local string like "2026-12-01T14:00"
 * — no server-timezone math anywhere in the app.
 *
 * The response is validated with Zod (an external API is never trusted) and
 * normalized into the DayRaw/HourPoint shapes the scoring engine consumes.
 */

import { z } from 'zod';
import type { City } from './cities';
import type { DayRaw, HourPoint } from './scoring';

const DEFAULT_BASE_URL = 'https://api.open-meteo.com/v1/forecast';
const FETCH_TIMEOUT_MS = 8_000;

const num = z.number();
const numOrNull = z.number().nullable();

const OpenMeteoSchema = z
  .object({
    hourly: z.object({
      time: z.array(z.string()),
      temperature_2m: z.array(numOrNull),
      precipitation_probability: z.array(numOrNull),
      rain: z.array(numOrNull),
      snowfall: z.array(numOrNull),
      wind_speed_10m: z.array(numOrNull),
      is_day: z.array(numOrNull),
    }),
    daily: z.object({
      time: z.array(z.string()),
      weather_code: z.array(num),
      temperature_2m_max: z.array(num),
      temperature_2m_min: z.array(num),
      precipitation_probability_max: z.array(numOrNull),
    }),
  })
  .refine((m) => m.daily.time.length > 0, { message: 'forecast has no days' })
  .refine(
    (m) => {
      const len = m.hourly.time.length;
      return [
        m.hourly.temperature_2m,
        m.hourly.precipitation_probability,
        m.hourly.rain,
        m.hourly.snowfall,
        m.hourly.wind_speed_10m,
        m.hourly.is_day,
      ].every((arr) => arr.length === len);
    },
    { message: 'hourly arrays have mismatched lengths' },
  );

export type OpenMeteoPayload = z.infer<typeof OpenMeteoSchema>;

function baseUrl(): string {
  return process.env.OPEN_METEO_BASE_URL ?? DEFAULT_BASE_URL;
}

/**
 * Fetches the 7-day forecast for a city. Throws on network errors, timeouts,
 * non-200 responses and responses that fail validation — the caller decides
 * how to degrade.
 */
export async function fetchOpenMeteo(city: City): Promise<DayRaw[]> {
  const params = new URLSearchParams({
    latitude: String(city.lat),
    longitude: String(city.lon),
    hourly: ['temperature_2m', 'precipitation_probability', 'rain', 'snowfall', 'wind_speed_10m', 'is_day'].join(','),
    daily: ['weather_code', 'temperature_2m_max', 'temperature_2m_min', 'precipitation_probability_max'].join(','),
    timezone: 'America/Toronto',
    forecast_days: '7',
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${baseUrl()}?${params.toString()}`, {
      signal: controller.signal,
      headers: { accept: 'application/json' },
    });
  } catch (err) {
    throw new Error(`Weather request failed: ${(err as Error).message}`);
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new Error(`Weather API returned ${response.status}`);
  }

  const json: unknown = await response.json().catch(() => {
    throw new Error('Weather API returned invalid JSON');
  });
  return normalizeOpenMeteo(json);
}

/**
 * Validates an Open-Meteo-shaped payload and normalizes it into DayRaw[].
 * Exported for tests. Notes on data quirks:
 *  - hourly arrays are indexed to hourly.time; hours run 0–23 Toronto local
 *  - a null temperature means the hour is unusable and is skipped
 *  - null precipitation/wind/is_day values default to 0 / 0 / daytime
 */
export function normalizeOpenMeteo(json: unknown): DayRaw[] {
  const parsed = OpenMeteoSchema.parse(json);
  const h = parsed.hourly;

  const byDate = new Map<string, HourPoint[]>();
  h.time.forEach((t, i) => {
    const tempC = h.temperature_2m[i];
    if (tempC === null || tempC === undefined) return;
    const date = t.slice(0, 10);
    const hour = Number(t.slice(11, 13));
    if (!Number.isFinite(hour)) return;
    const point: HourPoint = {
      hour,
      tempC,
      rainPct: h.precipitation_probability[i] ?? 0,
      rainMm: h.rain[i] ?? 0,
      snowCm: h.snowfall[i] ?? 0,
      windKmh: h.wind_speed_10m[i] ?? 0,
      isDay: (h.is_day[i] ?? 1) >= 1,
    };
    const list = byDate.get(date);
    if (list) list.push(point);
    else byDate.set(date, [point]);
  });

  const nz = (v: number | null | undefined) => v ?? 0;

  return parsed.daily.time.slice(0, 7).map((date, i) => ({
    date,
    code: parsed.daily.weather_code[i],
    tMax: parsed.daily.temperature_2m_max[i],
    tMin: parsed.daily.temperature_2m_min[i],
    rainPctMax: nz(parsed.daily.precipitation_probability_max[i]),
    hours: byDate.get(date) ?? [],
  }));
}
