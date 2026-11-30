import { describe, expect, it } from 'vitest';
import { isCacheRowUsable, isRowStaleUsable } from '../src/lib/cachePolicy';
import type { DayRaw } from '../src/lib/scoring';

const days = (date: string): DayRaw[] => [{ date, code: 0, tMax: 1, tMin: 0, rainPctMax: 0, hours: [] }];

describe('isCacheRowUsable — freshness plus midnight safety', () => {
  it('a fresh row covering today is usable', () => {
    const row = {
      expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
      forecast: { days: days('2026-12-01') },
    };
    expect(isCacheRowUsable(row, '2026-12-01')).toBe(true);
  });

  it('an expired row is not usable', () => {
    const row = {
      expiresAt: new Date(Date.now() - 1000).toISOString(),
      forecast: { days: days('2026-12-01') },
    };
    expect(isCacheRowUsable(row, '2026-12-01')).toBe(false);
  });

  it('a fresh row cached yesterday (the 23:59 → 00:01 trap) is NOT usable', () => {
    const row = {
      expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
      forecast: { days: days('2026-11-30') },
    };
    expect(isCacheRowUsable(row, '2026-12-01')).toBe(false);
  });
});

describe('isRowStaleUsable — the 24 h fallback window', () => {
  it('a recent row covering today can be served stale', () => {
    const row = {
      fetchedAt: new Date(Date.now() - 2 * 60 * 60_000).toISOString(),
      forecast: { days: days('2026-12-01') },
    };
    expect(isRowStaleUsable(row, '2026-12-01')).toBe(true);
  });

  it('a row older than 24 h is refused', () => {
    const row = {
      fetchedAt: new Date(Date.now() - 25 * 60 * 60_000).toISOString(),
      forecast: { days: days('2026-12-01') },
    };
    expect(isRowStaleUsable(row, '2026-12-01')).toBe(false);
  });

  it('a row from yesterday is refused no matter how young', () => {
    const row = {
      fetchedAt: new Date(Date.now() - 60_000).toISOString(),
      forecast: { days: days('2026-11-30') },
    };
    expect(isRowStaleUsable(row, '2026-12-01')).toBe(false);
  });
});
