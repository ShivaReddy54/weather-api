/**
 * Decides whether a saved showing's forecast has turned bad since it was
 * booked. We compare the snapshot taken at booking time with a fresh score of
 * the same slot.
 *
 *   turned_bad  the grade dropped a band (Good → Fair or worse), or the score
 *               fell by 15+ points — worth rescheduling or warning visitors.
 *   watch       the score fell by 5–14 points — still on, keep an eye on it.
 *   still_good  little or no change, or an improvement.
 *   no_forecast we can't score the slot right now (weather API down, or the
 *               snapshot couldn't be taken when booking).
 */

import { Grade, GRADE_ORDER } from './scoring';

export type ShowingStatus = 'still_good' | 'watch' | 'turned_bad' | 'no_forecast';

export interface MiniScore {
  score: number;
  grade: Grade;
  reason: string;
}

export const TURN_BAD_DROP = 15;
export const WATCH_DROP = 5;

export function showingStatus(booked: MiniScore | null, current: MiniScore | null): ShowingStatus {
  if (!current) return 'no_forecast';
  if (!booked) return 'still_good'; // nothing to compare against — show current only

  const drop = booked.score - current.score;
  const bandDrop = GRADE_ORDER[current.grade] - GRADE_ORDER[booked.grade] >= 1;

  if (bandDrop || drop >= TURN_BAD_DROP) return 'turned_bad';
  if (drop >= WATCH_DROP) return 'watch';
  return 'still_good';
}
