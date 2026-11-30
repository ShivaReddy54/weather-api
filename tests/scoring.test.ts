import { describe, expect, it } from 'vitest';
import { gradeFor, GRADE_ORDER, scoreHours, scoreSlot, type HourPoint } from '../src/lib/scoring';
import { SLOTS } from '../src/lib/slots';

/** Two perfect mid-afternoon hours by default; override per test. */
function hours(overrides: Partial<HourPoint> = {}, count = 2): HourPoint[] {
  return Array.from({ length: count }, () => ({
    hour: 14,
    tempC: 18,
    rainPct: 0,
    rainMm: 0,
    snowCm: 0,
    windKmh: 10,
    isDay: true,
    ...overrides,
  }));
}

describe('scoreHours — penalty model', () => {
  it('a dry, calm, mild slot scores a perfect 100', () => {
    expect(scoreHours(hours()).score).toBe(100);
  });

  it('rain probability costs 0.35 points per percent (40% → 86)', () => {
    expect(scoreHours(hours({ rainPct: 40 })).score).toBe(86);
  });

  it('rain amount is summed over the slot: 1 mm + 1 mm → 84', () => {
    expect(scoreHours([{ ...hours()[0], rainMm: 1 }, { ...hours()[1], rainMm: 1 }]).score).toBe(84);
  });

  it('snow costs 15 per summed centimetre (2 × 0.5 cm → 85)', () => {
    expect(scoreHours(hours({ snowCm: 0.5 })).score).toBe(85);
  });

  it('cold below 12°C costs 3.5 per degree (2°C → 65)', () => {
    expect(scoreHours(hours({ tempC: 2 })).score).toBe(65);
  });

  it('heat above 22°C costs 2.5 per degree (30°C → 80)', () => {
    expect(scoreHours(hours({ tempC: 30 })).score).toBe(80);
  });

  it('wind above 25 km/h costs 1.2 per km/h (35 → 88)', () => {
    expect(scoreHours(hours({ windKmh: 35 })).score).toBe(88);
  });

  it('wind uses the worst hour in the slot, not the average', () => {
    const mixed = [{ ...hours()[0], windKmh: 20 }, { ...hours()[1], windKmh: 40 }];
    expect(scoreHours(mixed).score).toBe(82); // 100 - 1.2 × 15
  });

  it('a fully dark slot loses 12 points', () => {
    expect(scoreHours(hours({ isDay: false })).score).toBe(88);
  });

  it('darkness is prorated: one dark hour of two loses 6', () => {
    const mixed = [hours()[0], { ...hours()[1], isDay: false }];
    expect(scoreHours(mixed).score).toBe(94);
  });

  it('temperature is averaged across hours (8° and 12° → avg 10 → 93)', () => {
    const mixed = [{ ...hours()[0], tempC: 8 }, { ...hours()[1], tempC: 12 }];
    expect(scoreHours(mixed).score).toBe(93);
  });

  it('scores never go below 0', () => {
    const blizzard = hours({ snowCm: 3, rainMm: 5, rainPct: 100, windKmh: 60, tempC: -10 }, 2);
    expect(scoreHours(blizzard).score).toBe(0);
  });
});

describe('gradeFor — boundaries', () => {
  it.each([
    [75, 'great'],
    [74, 'good'],
    [55, 'good'],
    [54, 'fair'],
    [35, 'fair'],
    [34, 'poor'],
    [0, 'poor'],
    [100, 'great'],
  ])('%i → %s', (score, grade) => {
    expect(gradeFor(score)).toBe(grade);
  });

  it('grades order from best to worst', () => {
    expect(GRADE_ORDER.great).toBeLessThan(GRADE_ORDER.good);
    expect(GRADE_ORDER.good).toBeLessThan(GRADE_ORDER.fair);
    expect(GRADE_ORDER.fair).toBeLessThan(GRADE_ORDER.poor);
  });
});

describe('scoreSlot — availability on today', () => {
  const day = { date: '2026-12-01', code: 0, tMax: 10, tMin: 2, rainPctMax: 0, hours: [] as HourPoint[] };
  const fullDay = (date: string): typeof day => ({
    ...day,
    date,
    hours: Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      tempC: 15,
      rainPct: 0,
      rainMm: 0,
      snowCm: 0,
      windKmh: 8,
      isDay: h >= 7 && h < 17,
    })),
  });

  it('slots on a future day are all available', () => {
    const s = scoreSlot(fullDay('2026-12-05'), '10-12', { date: '2026-12-01', hour: 15 });
    expect(s.available).toBe(true);
    expect(s.score).toBe(100);
  });

  it('a slot whose hours have passed today is unavailable', () => {
    const s = scoreSlot(fullDay('2026-12-01'), '10-12', { date: '2026-12-01', hour: 12 });
    expect(s.available).toBe(false);
    expect(s.reason).toBe('Time already passed');
  });

  it('a slot in progress is scored on the hours still ahead', () => {
    // now = 11:00 → the 10–12 slot keeps only hour 11
    const s = scoreSlot(fullDay('2026-12-01'), '10-12', { date: '2026-12-01', hour: 11 });
    expect(s.available).toBe(true);
  });

  it('the 4–6 PM slot counts as passed at exactly 18:00', () => {
    const s = scoreSlot(fullDay('2026-12-01'), '16-18', { date: '2026-12-01', hour: 18 });
    expect(s.available).toBe(false);
  });

  it('late-evening "today" has no available slots at all', () => {
    for (const slot of SLOTS) {
      expect(scoreSlot(fullDay('2026-12-01'), slot.id, { date: '2026-12-01', hour: 20 }).available).toBe(false);
    }
  });
});
