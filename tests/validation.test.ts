import { describe, expect, it } from 'vitest';
import { fieldErrorsOf, makeSaveShowingSchema } from '../src/lib/validation';

const TODAY = '2026-12-01';
const schema = () => makeSaveShowingSchema(TODAY);

const valid = {
  propertyAddress: '128 Maple Grove Rd',
  city: 'toronto',
  showingDate: '2026-12-03',
  timeSlot: '14-16',
  agentName: 'Priya Sharma',
};

describe('makeSaveShowingSchema', () => {
  it('accepts a valid showing', () => {
    const parsed = schema().safeParse(valid);
    expect(parsed.success).toBe(true);
  });

  it('rejects a too-short address', () => {
    const parsed = schema().safeParse({ ...valid, propertyAddress: 'ab' });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(fieldErrorsOf(parsed.error).propertyAddress).toBeTruthy();
  });

  it('rejects an unknown city', () => {
    expect(schema().safeParse({ ...valid, city: 'london' }).success).toBe(false);
  });

  it('rejects a slot outside the four bookable ones', () => {
    const parsed = schema().safeParse({ ...valid, timeSlot: '18-20' });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(fieldErrorsOf(parsed.error).timeSlot).toBeTruthy();
  });

  it('rejects a date beyond the 7-day forecast window', () => {
    const parsed = schema().safeParse({ ...valid, showingDate: '2026-12-08' });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(fieldErrorsOf(parsed.error).showingDate).toContain('7 days');
  });

  it('rejects a date in the past', () => {
    expect(schema().safeParse({ ...valid, showingDate: '2026-11-28' }).success).toBe(false);
  });

  it('rejects a non-ISO date', () => {
    expect(schema().safeParse({ ...valid, showingDate: 'tomorrow' }).success).toBe(false);
  });

  it('rejects a missing agent name', () => {
    const parsed = schema().safeParse({ ...valid, agentName: '' });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(fieldErrorsOf(parsed.error).agentName).toBeTruthy();
  });

  it('trims whitespace before validating lengths', () => {
    const parsed = schema().safeParse({ ...valid, agentName: '  Priya Sharma  ' });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.agentName).toBe('Priya Sharma');
  });
});
