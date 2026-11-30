/**
 * Input validation for saving a showing. Shared by the API route and the
 * client form, so both reject the same things the same way.
 *
 * The schema is a factory: it takes "today" (Toronto) as a parameter so the
 * date-window rule is testable with a pinned calendar.
 */

import { z } from 'zod';
import { CITY_SLUGS } from './cities';
import { SLOT_IDS, SlotId } from './slots';
import { isWithinWindow } from './time';

export interface SaveShowingInput {
  propertyAddress: string;
  city: string;
  showingDate: string;
  timeSlot: SlotId;
  agentName: string;
}

export function makeSaveShowingSchema(todayISO: string) {
  return z
    .object({
      propertyAddress: z
        .string({ required_error: 'Property address is required' })
        .trim()
        .min(3, 'Address looks too short')
        .max(200, 'Address looks too long'),
      agentName: z
        .string({ required_error: 'Agent name is required' })
        .trim()
        .min(2, 'Name looks too short')
        .max(80, 'Name looks too long'),
      city: z.enum(CITY_SLUGS, { errorMap: () => ({ message: 'Pick one of the listed cities' }) }),
      timeSlot: z.enum(SLOT_IDS, { errorMap: () => ({ message: 'Pick a time slot' }) }),
      showingDate: z
        .string({ required_error: 'Date is required' })
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date'),
    })
    .superRefine((v, ctx) => {
      if (!isWithinWindow(v.showingDate, todayISO)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['showingDate'],
          message: 'Pick a date within the next 7 days',
        });
      }
    });
}

/** Flattens a ZodError into { field: message } for the API response. */
export function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !out[key]) out[key] = issue.message;
  }
  return out;
}
