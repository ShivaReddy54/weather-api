/**
 * Storage interfaces. Two interchangeable implementations live behind them:
 * Supabase (production) and an in-memory fallback (local development without
 * any setup). Everything downstream depends only on these interfaces.
 */

import type { DayRaw, Grade } from '../scoring';
import type { SlotId } from '../slots';

export interface SavedShowingRecord {
  id: string;
  propertyAddress: string;
  city: string;
  showingDate: string; // YYYY-MM-DD
  timeSlot: SlotId;
  agentName: string;
  bookedScore: number | null;
  bookedGrade: Grade | null;
  bookedReason: string | null;
  createdAt: string; // ISO timestamp
}

export interface NewShowing {
  propertyAddress: string;
  city: string;
  showingDate: string;
  timeSlot: SlotId;
  agentName: string;
  bookedScore: number | null;
  bookedGrade: Grade | null;
  bookedReason: string | null;
}

export interface ShowingsStore {
  /** Upcoming showings (date >= today), sorted by date then slot. */
  list(todayISO: string): Promise<SavedShowingRecord[]>;
  insert(input: NewShowing): Promise<SavedShowingRecord>;
  /** Returns false when the id does not exist. */
  remove(id: string): Promise<boolean>;
}

export interface CacheRecord {
  city: string;
  forecast: { days: DayRaw[] };
  fetchedAt: string; // ISO timestamp
  expiresAt: string; // ISO timestamp
}

export interface CacheStore {
  get(city: string): Promise<CacheRecord | null>;
  upsert(city: string, forecast: { days: DayRaw[] }, fetchedAt: Date, expiresAt: Date): Promise<void>;
}

export type StorageMode = 'supabase' | 'memory';
