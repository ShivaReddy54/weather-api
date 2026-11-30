import { describe, expect, it } from 'vitest';
import { normalizeOpenMeteo } from '../src/lib/openmeteo';

const payload = {
  hourly: {
    time: ['2026-12-01T10:00', '2026-12-01T11:00', '2026-12-01T12:00'],
    temperature_2m: [10, null, 12],
    precipitation_probability: [10, 20, null],
    rain: [0, 0.5, null],
    snowfall: [0, 0, null],
    wind_speed_10m: [5, 10, null],
    is_day: [1, 1, null],
  },
  daily: {
    time: ['2026-12-01'],
    weather_code: [61],
    temperature_2m_max: [12],
    temperature_2m_min: [4],
    precipitation_probability_max: [30],
  },
};

describe('normalizeOpenMeteo — never trust an external API', () => {
  it('parses a valid payload into one normalized day', () => {
    const days = normalizeOpenMeteo(payload);
    expect(days).toHaveLength(1);
    const d = days[0];
    expect(d.date).toBe('2026-12-01');
    expect(d.code).toBe(61);
    expect(d.tMax).toBe(12);
    expect(d.tMin).toBe(4);
    expect(d.rainPctMax).toBe(30);
  });

  it('skips hours with a null temperature', () => {
    const days = normalizeOpenMeteo(payload);
    expect(days[0].hours.map((h) => h.hour)).toEqual([10, 12]);
  });

  it('treats null precipitation/wind/daylight as zero/zero/daytime', () => {
    const days = normalizeOpenMeteo(payload);
    const h12 = days[0].hours.find((h) => h.hour === 12)!;
    expect(h12.rainPct).toBe(0);
    expect(h12.rainMm).toBe(0);
    expect(h12.windKmh).toBe(0);
    expect(h12.isDay).toBe(true);
  });

  it('keeps the measurable values it does have', () => {
    const days = normalizeOpenMeteo(payload);
    const h10 = days[0].hours.find((h) => h.hour === 10)!;
    expect(h10.tempC).toBe(10);
    expect(h10.rainPct).toBe(10);
    expect(h10.windKmh).toBe(5);
  });

  it('rejects garbage', () => {
    expect(() => normalizeOpenMeteo({})).toThrow();
    expect(() => normalizeOpenMeteo('not an object')).toThrow();
  });

  it('rejects a payload missing the daily block', () => {
    expect(() => normalizeOpenMeteo({ hourly: payload.hourly })).toThrow();
  });

  it('rejects mismatched array shapes', () => {
    const broken = {
      ...payload,
      hourly: { ...payload.hourly, temperature_2m: [10, null] }, // wrong length
    };
    expect(() => normalizeOpenMeteo(broken)).toThrow();
  });
});
