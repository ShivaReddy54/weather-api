import { describe, expect, it } from 'vitest';
import {
  addDaysISO,
  dayParts,
  formatTimeToronto,
  isWithinWindow,
  timeAgo,
  torontoDateISO,
  torontoHour,
} from '../src/lib/time';

describe('torontoHour — correct across DST', () => {
  it('winter: UTC 19:30 = 14:30 Toronto (EST, UTC-5)', () => {
    expect(torontoHour(new Date('2026-12-01T19:30:00Z'))).toBe(14);
  });

  it('summer: UTC 02:30 = 22:30 the previous day Toronto (EDT, UTC-4)', () => {
    expect(torontoHour(new Date('2026-07-01T02:30:00Z'))).toBe(22);
  });

  it('midnight UTC in winter is 19:00 Toronto', () => {
    expect(torontoHour(new Date('2026-12-01T00:30:00Z'))).toBe(19);
  });
});

describe('torontoDateISO — the Toronto calendar, not the server’s', () => {
  it('UTC 04:30 in winter is still the previous day in Toronto', () => {
    expect(torontoDateISO(new Date('2026-12-01T04:30:00Z'))).toBe('2026-11-30');
  });

  it('a summer instant crossing midnight in Toronto', () => {
    expect(torontoDateISO(new Date('2026-07-01T02:30:00Z'))).toBe('2026-06-30');
  });

  it('returns a strict YYYY-MM-DD shape', () => {
    expect(torontoDateISO(new Date('2026-12-01T18:00:00Z'))).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('calendar math on ISO strings', () => {
  it('addDaysISO crosses month boundaries', () => {
    expect(addDaysISO('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDaysISO('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('addDaysISO handles leap years', () => {
    expect(addDaysISO('2028-02-28', 1)).toBe('2028-02-29'); // 2028 is a leap year
    expect(addDaysISO('2027-02-28', 1)).toBe('2027-03-01'); // 2027 is not
  });

  it('dayParts labels a date', () => {
    const parts = dayParts('2026-12-01'); // a Tuesday
    expect(parts.weekday).toBe('Tue');
    expect(parts.monthDay).toBe('Dec 1');
    expect(parts.longDate).toBe('Tuesday, December 1');
  });
});

describe('isWithinWindow — bookable dates', () => {
  it('today through today+6 inclusive', () => {
    expect(isWithinWindow('2026-12-01', '2026-12-01')).toBe(true);
    expect(isWithinWindow('2026-12-07', '2026-12-01')).toBe(true);
  });

  it('rejects the past and the day beyond the forecast horizon', () => {
    expect(isWithinWindow('2026-11-30', '2026-12-01')).toBe(false);
    expect(isWithinWindow('2026-12-08', '2026-12-01')).toBe(false);
  });
});

describe('display helpers', () => {
  it('timeAgo buckets sensibly', () => {
    const now = Date.parse('2026-12-01T18:00:00Z');
    expect(timeAgo('2026-12-01T17:45:00Z', now)).toBe('15 min ago');
    expect(timeAgo('2026-12-01T16:30:00Z', now)).toBe('1 h ago');
    expect(timeAgo('2026-11-29T18:00:00Z', now)).toBe('2 d ago');
    expect(timeAgo('2026-12-01T17:59:30Z', now)).toBe('just now');
  });

  it('formatTimeToronto renders a Toronto clock time from an instant', () => {
    expect(formatTimeToronto('2026-12-01T19:30:00Z')).toBe('2:30 PM'); // 14:30 EST
  });
});
