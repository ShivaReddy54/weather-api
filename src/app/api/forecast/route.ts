/**
 * GET /api/forecast?city=toronto
 *
 * Returns the scored 7-day week for a city. `source` tells the UI how the
 * data was obtained — "live" (fresh from Open-Meteo), "cache" (served from
 * Supabase within the TTL) or "stale" (Open-Meteo unreachable, serving the
 * last saved forecast so the screen never goes blank).
 *
 * 400 unknown city · 503 weather unreachable and nothing cached.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCity } from '../../../lib/cities';
import { getForecast, WeatherUnavailableError } from '../../../lib/cache';
import { scoreWeek } from '../../../lib/scoring';
import { torontoDateISO, torontoHour } from '../../../lib/time';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'cache-control': 'no-store' } as const;

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get('city') ?? '';
  const city = getCity(slug);
  if (!city) {
    return NextResponse.json(
      { error: 'BAD_CITY', message: 'Unknown city. Pick one from the list.' },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const { forecast, source, fetchedAt, storage } = await getForecast(city);
    // The forecast's own first day is "today" in Toronto — trust the data, not
    // the server clock, to decide which slots have already passed.
    const now = { date: forecast.days[0]?.date ?? torontoDateISO(), hour: torontoHour() };
    const week = scoreWeek(forecast.days, now);

    return NextResponse.json(
      {
        city: city.slug,
        cityName: city.name,
        source,
        storage,
        fetchedAt,
        today: now.date,
        days: week.days,
        bestSlots: week.bestSlots,
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    if (err instanceof WeatherUnavailableError) {
      return NextResponse.json(
        {
          error: 'WEATHER_UNAVAILABLE',
          message: "We couldn't reach the weather service just now. Please try again in a few minutes.",
        },
        { status: 503, headers: NO_STORE },
      );
    }
    console.error('[api/forecast] unexpected error:', err);
    return NextResponse.json(
      { error: 'INTERNAL', message: 'Something went wrong on our end. Please try again.' },
      { status: 500, headers: NO_STORE },
    );
  }
}
