import { describe, expect, it } from 'vitest';
import { buildReason } from '../src/lib/reasons';

const base = {
  tempC: 14,
  rainPct: 0,
  rainMm: 0,
  snowCm: 0,
  windKmh: 10,
  darkFraction: 0,
};

describe('buildReason — plain-English reasons', () => {
  it('dry, mild and calm', () => {
    expect(buildReason(base)).toBe('Dry and 14°C, light wind');
  });

  it('rain chance without significant amount', () => {
    expect(buildReason({ ...base, rainPct: 45 })).toBe('45% rain chance and 14°C, light wind');
  });

  it('measurable rain uses the amount', () => {
    expect(buildReason({ ...base, rainMm: 2.4 })).toBe('Rain, ~2 mm and 14°C, light wind');
  });

  it('snow wins over rain when both are present', () => {
    expect(buildReason({ ...base, snowCm: 3.2, rainMm: 1, rainPct: 80, tempC: -1.6, windKmh: 34 })).toBe(
      'Snow, ~3 cm and -2°C, windy (34 km/h)',
    );
  });

  it('wind bands', () => {
    expect(buildReason({ ...base, windKmh: 18 })).toContain('moderate wind');
    expect(buildReason({ ...base, windKmh: 30 })).toContain('windy (30 km/h)');
  });

  it('darkness after sunset', () => {
    expect(buildReason({ ...base, darkFraction: 1 })).toContain('after sunset');
    expect(buildReason({ ...base, darkFraction: 0.5 })).toContain('after sunset');
    expect(buildReason({ ...base, darkFraction: 0.25 })).toContain('getting dark');
  });

  it('reasons stay within 60 characters', () => {
    const worst = buildReason({ tempC: -88, rainPct: 100, rainMm: 0, snowCm: 0, windKmh: 123456, darkFraction: 1 });
    expect(worst.length).toBeLessThanOrEqual(60);
  });

  it('the least important detail is dropped first when trimming', () => {
    const trimmed = buildReason({ tempC: -88, rainPct: 100, rainMm: 0, snowCm: 0, windKmh: 123456, darkFraction: 1 });
    expect(trimmed).toBe('100% rain chance and -88°C, windy'); // darkness dropped, wind shortened
  });
});
