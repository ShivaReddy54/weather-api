import { describe, expect, it } from 'vitest';
import { scoreWeek, type DayRaw, type HourPoint } from '../src/lib/scoring';

const TODAY = '2026-12-01';

/** A full 24-hour day with uniform weather; pass overrides per hour if needed. */
function day(date: string, overrides: Partial<HourPoint> = {}): DayRaw {
  return {
    date,
    code: 0,
    tMax: 16,
    tMin: 6,
    rainPctMax: 0,
    hours: Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      tempC: 15,
      rainPct: 0,
      rainMm: 0,
      snowCm: 0,
      windKmh: 10,
      isDay: true,
      ...overrides,
    })),
  };
}

/** A varied week: perfect → rainy → snowy → windy → cold → mild again → showers. */
function fixtureWeek(): DayRaw[] {
  return [
    day('2026-12-01'),
    day('2026-12-02', { rainPct: 80 }),
    day('2026-12-03', { snowCm: 0.8, rainPct: 70, tempC: -1 }),
    day('2026-12-04', { windKmh: 38 }),
    day('2026-12-05', { tempC: -6 }),
    day('2026-12-06'),
    day('2026-12-07', { rainPct: 55 }),
  ];
}

describe('scoreWeek — days, ranks and best slots', () => {
  it('the best day ranks #1 and days stay in calendar order', () => {
    const week = scoreWeek(fixtureWeek(), { date: TODAY, hour: 8 });
    expect(week.days.map((d) => d.date)).toEqual([
      '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04',
      '2026-12-05', '2026-12-06', '2026-12-07',
    ]);
    const best = week.days.find((d) => d.rank === 1)!;
    expect(best.date).toBe('2026-12-01'); // ties with 12-06 broken by earlier date
  });

  it('all seven days get a rank when every day has available slots', () => {
    const week = scoreWeek(fixtureWeek(), { date: TODAY, hour: 8 });
    const ranks = week.days.map((d) => d.rank).sort((a, b) => a! - b!);
    expect(ranks).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('dayScore is the mean of the day’s slot scores', () => {
    const week = scoreWeek(fixtureWeek(), { date: TODAY, hour: 8 });
    const rainy = week.days.find((d) => d.date === '2026-12-02')!;
    expect(rainy.dayScore).toBe(72); // 100 - 0.35 × 80, same for all four slots
  });

  it('bestSlots are the top three, best-first', () => {
    const week = scoreWeek(fixtureWeek(), { date: TODAY, hour: 8 });
    expect(week.bestSlots).toHaveLength(3);
    expect(week.bestSlots[0].score).toBeGreaterThanOrEqual(week.bestSlots[1].score);
    expect(week.bestSlots[1].score).toBeGreaterThanOrEqual(week.bestSlots[2].score);
    expect(week.bestSlots[0].score).toBe(100);
  });

  it('bestSlots only contain slots that have not passed', () => {
    // At 17:00 today, the only slot left today is 16–18 with one hour ahead.
    const week = scoreWeek(fixtureWeek(), { date: TODAY, hour: 17 });
    const todaysBest = week.bestSlots.filter((b) => b.date === TODAY);
    expect(todaysBest.every((b) => ['10-12', '12-14', '14-16', '16-18'].includes(b.slot))).toBe(true);
    expect(week.bestSlots[0].score).toBe(100); // future perfect days still win
  });

  it('a day with no slots left (late today) has a null score and rank', () => {
    const week = scoreWeek(fixtureWeek(), { date: TODAY, hour: 20 });
    const today = week.days.find((d) => d.date === TODAY)!;
    expect(today.dayScore).toBeNull();
    expect(today.rank).toBeNull();
    // …and the other six days are ranked 1–6 among themselves
    const others = week.days.filter((d) => d.date !== TODAY);
    expect(others.map((d) => d.rank).sort((a, b) => a! - b!)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(others.find((d) => d.rank === 1)!.date).toBe('2026-12-06'); // the second perfect day
  });

  it('slots within a day carry the plain-English reason', () => {
    const week = scoreWeek(fixtureWeek(), { date: TODAY, hour: 8 });
    const snowy = week.days.find((d) => d.date === '2026-12-03')!;
    expect(snowy.slots.find((s) => s.slot === '10-12')!.reason).toContain('Snow');
  });
});
