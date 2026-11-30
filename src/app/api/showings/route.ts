/**
 * GET  /api/showings  — upcoming saved showings, each re-scored against the
 *                      current forecast and flagged when it has turned bad.
 * POST /api/showings  — save a planned showing with a forecast snapshot.
 *
 * The snapshot (score/grade/reason at booking time) is what makes "the
 * forecast turned bad" detectable later. If the weather service is down while
 * booking, the showing is still saved — with an empty snapshot — because a
 * realtor's plans shouldn't depend on a third-party API being up.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCity } from '../../../lib/cities';
import { getForecast, WeatherUnavailableError } from '../../../lib/cache';
import { scoreWeek } from '../../../lib/scoring';
import { showingStatus, type MiniScore } from '../../../lib/status';
import { slotEndHour, slotLabel } from '../../../lib/slots';
import { showingsStore, storageMode } from '../../../lib/store';
import { torontoDateISO, torontoHour } from '../../../lib/time';
import { fieldErrorsOf, makeSaveShowingSchema } from '../../../lib/validation';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'cache-control': 'no-store' } as const;

/** Browsers always send Origin on cross-site POST/DELETE; if it is present and
 *  points somewhere else, refuse. (No cookies are involved — this is defense
 *  in depth, not the only layer.) */
function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.get('host');
  } catch {
    return false;
  }
}

export async function GET() {
  try {
    const today = torontoDateISO();
    const nowHour = torontoHour();

    const rows = await showingsStore.list(today);

    // Drop showings that have already happened (earlier today).
    const upcoming = rows.filter(
      (r) => !(r.showingDate === today && slotEndHour(r.timeSlot) <= nowHour),
    );

    // One forecast fetch per distinct city among the showings.
    const forecasts = new Map<string, Awaited<ReturnType<typeof getForecast>>>();
    for (const slug of new Set(upcoming.map((r) => r.city))) {
      const city = getCity(slug);
      if (!city) continue;
      try {
        forecasts.set(slug, await getForecast(city));
      } catch (err) {
        if (!(err instanceof WeatherUnavailableError)) throw err;
        // Weather down for that city → those showings surface as no_forecast.
      }
    }

    const showings = upcoming.map((r) => {
      const f = forecasts.get(r.city);
      let current: MiniScore | null = null;
      if (f) {
        const now = { date: f.forecast.days[0]?.date ?? today, hour: nowHour };
        const week = scoreWeek(f.forecast.days, now);
        const slot = week.days.find((d) => d.date === r.showingDate)?.slots.find((s) => s.slot === r.timeSlot);
        if (slot?.available) {
          current = { score: slot.score, grade: slot.grade, reason: slot.reason };
        }
      }

      const booked: MiniScore | null =
        r.bookedScore !== null && r.bookedGrade
          ? { score: r.bookedScore, grade: r.bookedGrade, reason: r.bookedReason ?? '' }
          : null;

      return {
        id: r.id,
        propertyAddress: r.propertyAddress,
        city: r.city,
        cityName: getCity(r.city)?.name ?? r.city,
        showingDate: r.showingDate,
        timeSlot: r.timeSlot,
        slotLabel: slotLabel(r.timeSlot),
        agentName: r.agentName,
        createdAt: r.createdAt,
        booked,
        current,
        status: showingStatus(booked, current),
      };
    });

    return NextResponse.json({ today, showings, storage: storageMode }, { headers: NO_STORE });
  } catch (err) {
    console.error('[api/showings] GET failed:', err);
    return NextResponse.json(
      { error: 'INTERNAL', message: 'Could not load saved showings. Please try again.' },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: 'FORBIDDEN', message: 'Request blocked.' }, { status: 403, headers: NO_STORE });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'VALIDATION', message: 'Invalid request body.', fieldErrors: {} },
      { status: 400, headers: NO_STORE },
    );
  }

  const today = torontoDateISO();
  const parsed = makeSaveShowingSchema(today).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION', message: 'Please fix the highlighted fields.', fieldErrors: fieldErrorsOf(parsed.error) },
      { status: 400, headers: NO_STORE },
    );
  }
  const input = parsed.data;

  // A slot booked for today must still be in the future.
  if (input.showingDate === today && slotEndHour(input.timeSlot) <= torontoHour()) {
    return NextResponse.json(
      {
        error: 'VALIDATION',
        message: 'Please fix the highlighted fields.',
        fieldErrors: { timeSlot: 'That time slot has already passed today — pick a later one.' },
      },
      { status: 400, headers: NO_STORE },
    );
  }

  // Snapshot the forecast for this slot — best effort, never blocks the save.
  let booked: MiniScore | null = null;
  try {
    const city = getCity(input.city)!;
    const f = await getForecast(city);
    const now = { date: f.forecast.days[0]?.date ?? today, hour: torontoHour() };
    const week = scoreWeek(f.forecast.days, now);
    const slot = week.days.find((d) => d.date === input.showingDate)?.slots.find((s) => s.slot === input.timeSlot);
    if (slot?.available) {
      booked = { score: slot.score, grade: slot.grade, reason: slot.reason };
    }
  } catch {
    // Weather unavailable at booking time → save with an empty snapshot.
  }

  try {
    const record = await showingsStore.insert({
      propertyAddress: input.propertyAddress,
      city: input.city,
      showingDate: input.showingDate,
      timeSlot: input.timeSlot,
      agentName: input.agentName,
      bookedScore: booked?.score ?? null,
      bookedGrade: booked?.grade ?? null,
      bookedReason: booked?.reason ?? null,
    });
    return NextResponse.json({ showing: record }, { status: 201, headers: NO_STORE });
  } catch (err) {
    console.error('[api/showings] POST failed:', err);
    return NextResponse.json(
      { error: 'INTERNAL', message: 'Could not save the showing. Please try again.' },
      { status: 500, headers: NO_STORE },
    );
  }
}
