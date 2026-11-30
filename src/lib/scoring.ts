/**
 * The recommendation engine — pure functions, no I/O, fully unit-tested.
 *
 * What makes a slot good or bad for a showing (start at 100, subtract penalties):
 *
 *   Rain probability   -0.35 per %     fewer visitors, wet shoes, wet photos
 *   Rain amount        -8 per mm       a downpour is not a drizzle
 *   Snow               -15 per cm      parking, slush, salt tracked into homes
 *   Cold (< 12°C)      -3.5 per °C     buyers rush car-to-door, don't linger
 *   Heat (> 22°C)      -2.5 per °C     stuffy rooms; not every listing has AC
 *   Wind (> 25 km/h)   -1.2 per km/h   signs blow over, doors slam, miserable waits
 *   Darkness           -12 per dark hour fraction   curb appeal and photos die
 *
 * Hourly values are aggregated over the 2-hour slot: temperature and rain
 * probability use the average, rain/snow totals use the sum (what actually
 * falls), wind uses the maximum (gusts are what people remember).
 *
 * The result is clamped to 0..100 and mapped to a grade:
 *   75+ Great · 55–74 Good · 35–54 Fair · <35 Poor
 */

import { SLOTS, SlotId } from './slots';
import { buildReason } from './reasons';
import { dayParts } from './time';
import { textForCode } from './weatherCodes';

export type Grade = 'great' | 'good' | 'fair' | 'poor';

export const GRADE_ORDER: Record<Grade, number> = { great: 0, good: 1, fair: 2, poor: 3 };
export const GRADE_LABEL: Record<Grade, string> = { great: 'Great', good: 'Good', fair: 'Fair', poor: 'Poor' };

export function gradeFor(score: number): Grade {
  if (score >= 75) return 'great';
  if (score >= 55) return 'good';
  if (score >= 35) return 'fair';
  return 'poor';
}

/** One hour of forecast data, already normalized to Toronto-local time. */
export interface HourPoint {
  hour: number; // 0–23, Toronto local
  tempC: number;
  rainPct: number; // 0–100
  rainMm: number;
  snowCm: number;
  windKmh: number;
  isDay: boolean;
}

/** One day of normalized forecast data (hours may be partial). */
export interface DayRaw {
  date: string; // YYYY-MM-DD, Toronto local
  code: number; // WMO weather code
  tMax: number;
  tMin: number;
  rainPctMax: number;
  hours: HourPoint[];
}

export interface ScoredSlot {
  slot: SlotId;
  label: string;
  available: boolean;
  score: number;
  grade: Grade;
  reason: string;
  tempC: number;
  rainPct: number;
  rainMm: number;
  snowCm: number;
  windKmh: number;
  darkFraction: number;
}

export interface ScoredDay {
  date: string;
  weekday: string;
  monthDay: string;
  longDate: string;
  code: number;
  codeText: string;
  tMax: number;
  tMin: number;
  rainPctMax: number;
  /** Mean of the day's available slot scores; null when no slots remain. */
  dayScore: number | null;
  /** 1 = best day of the week; null when the day has no available slots. */
  rank: number | null;
  slots: ScoredSlot[];
}

export interface BestSlot {
  date: string;
  weekday: string;
  monthDay: string;
  longDate: string;
  slot: SlotId;
  label: string;
  score: number;
  grade: Grade;
  reason: string;
}

export interface ScoredWeek {
  days: ScoredDay[];
  bestSlots: BestSlot[];
}

/** "Now" as seen from Toronto — passed in so tests can pin the clock. */
export interface NowContext {
  date: string; // YYYY-MM-DD Toronto
  hour: number; // 0–23 Toronto
}

export interface SlotAggregate {
  score: number;
  tempC: number;
  rainPct: number;
  rainMm: number;
  snowCm: number;
  windKmh: number;
  darkFraction: number;
}

/** Scores a non-empty set of hours with the penalty model above. */
export function scoreHours(hours: HourPoint[]): SlotAggregate {
  const n = hours.length;
  const sum = (pick: (h: HourPoint) => number) => hours.reduce((acc, h) => acc + pick(h), 0);

  const tempC = sum((h) => h.tempC) / n;
  const rainPct = sum((h) => h.rainPct) / n;
  const rainMm = sum((h) => h.rainMm);
  const snowCm = sum((h) => h.snowCm);
  const windKmh = Math.max(...hours.map((h) => h.windKmh));
  const darkFraction = hours.filter((h) => !h.isDay).length / n;

  const penalty =
    0.35 * rainPct +
    8 * rainMm +
    15 * snowCm +
    3.5 * Math.max(0, 12 - tempC) +
    2.5 * Math.max(0, tempC - 22) +
    1.2 * Math.max(0, windKmh - 25) +
    12 * darkFraction;

  const score = Math.round(Math.min(100, Math.max(0, 100 - penalty)));

  return {
    score,
    tempC,
    rainPct,
    rainMm,
    snowCm,
    windKmh,
    darkFraction,
  };
}

function passedSlot(slot: SlotId): ScoredSlot {
  return {
    slot,
    label: SLOTS.find((s) => s.id === slot)!.label,
    available: false,
    score: 0,
    grade: 'poor',
    reason: 'Time already passed',
    tempC: 0,
    rainPct: 0,
    rainMm: 0,
    snowCm: 0,
    windKmh: 0,
    darkFraction: 0,
  };
}

/**
 * Scores one slot on one day. For today, only the hours that have not passed
 * yet are counted — a 2–4 PM slot checked at 3 PM is scored on the hour ahead.
 */
export function scoreSlot(day: DayRaw, slotId: SlotId, now: NowContext): ScoredSlot {
  const def = SLOTS.find((s) => s.id === slotId)!;
  let hours = day.hours.filter((h) => h.hour >= def.start && h.hour < def.end);
  if (day.date === now.date) {
    hours = hours.filter((h) => h.hour >= now.hour);
  }
  if (hours.length === 0) return passedSlot(slotId);

  const agg = scoreHours(hours);
  return {
    slot: slotId,
    label: def.label,
    available: true,
    score: agg.score,
    grade: gradeFor(agg.score),
    reason: buildReason(agg),
    tempC: agg.tempC,
    rainPct: agg.rainPct,
    rainMm: agg.rainMm,
    snowCm: agg.snowCm,
    windKmh: agg.windKmh,
    darkFraction: agg.darkFraction,
  };
}

/**
 * Scores a whole week: every slot on every day, day scores, day ranks
 * (1 = best) and the top 3 slots of the week.
 */
export function scoreWeek(days: DayRaw[], now: NowContext): ScoredWeek {
  const scoredDays: ScoredDay[] = days.map((day) => {
    const parts = dayParts(day.date);
    const slots = SLOTS.map((s) => scoreSlot(day, s.id, now));
    const available = slots.filter((s) => s.available);
    const dayScore =
      available.length > 0
        ? Math.round(available.reduce((acc, s) => acc + s.score, 0) / available.length)
        : null;
    return {
      date: day.date,
      weekday: parts.weekday,
      monthDay: parts.monthDay,
      longDate: parts.longDate,
      code: day.code,
      codeText: textForCode(day.code),
      tMax: day.tMax,
      tMin: day.tMin,
      rainPctMax: day.rainPctMax,
      dayScore,
      rank: null,
      slots,
    };
  });

  // Rank days best-first; ties go to the earlier date.
  const ranked = [...scoredDays]
    .filter((d) => d.dayScore !== null)
    .sort((a, b) => b.dayScore! - a.dayScore! || a.date.localeCompare(b.date));
  ranked.forEach((d, i) => {
    d.rank = i + 1;
  });

  const bestSlots: BestSlot[] = scoredDays
    .flatMap((d) =>
      d.slots
        .filter((s) => s.available)
        .map((s) => ({
          date: d.date,
          weekday: d.weekday,
          monthDay: d.monthDay,
          longDate: d.longDate,
          slot: s.slot,
          label: s.label,
          score: s.score,
          grade: s.grade,
          reason: s.reason,
        })),
    )
    .sort((a, b) => b.score - a.score || a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot))
    .slice(0, 3);

  return { days: scoredDays, bestSlots };
}
