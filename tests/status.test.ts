import { describe, expect, it } from 'vitest';
import { showingStatus } from '../src/lib/status';

const great = { score: 80, grade: 'great' as const, reason: 'Dry and 12°C, light wind' };
const good = { score: 70, grade: 'good' as const, reason: '30% rain chance and 8°C' };

describe('showingStatus — has a booked showing turned bad?', () => {
  it('a small drop is still good', () => {
    expect(showingStatus(great, { ...great, score: 78 })).toBe('still_good');
  });

  it('an improving forecast is still good', () => {
    expect(showingStatus(good, great)).toBe('still_good');
  });

  it('a 5–14 point drop is worth watching', () => {
    expect(showingStatus(great, { ...great, score: 70 })).toBe('watch'); // -10, same grade
    expect(showingStatus(great, { ...great, score: 75 })).toBe('watch'); // -5, same grade
  });

  it('a 15+ point drop turns bad', () => {
    expect(showingStatus(great, { ...great, score: 65 })).toBe('turned_bad'); // -15
  });

  it('dropping a grade band turns bad even with a small score drop', () => {
    expect(showingStatus(great, good)).toBe('turned_bad'); // -10 but Great → Good
  });

  it('no current forecast → no_forecast', () => {
    expect(showingStatus(great, null)).toBe('no_forecast');
  });

  it('booked without a snapshot (weather was down) → still_good, UI shows current only', () => {
    expect(showingStatus(null, good)).toBe('still_good');
  });

  it('nothing at all → no_forecast', () => {
    expect(showingStatus(null, null)).toBe('no_forecast');
  });
});
