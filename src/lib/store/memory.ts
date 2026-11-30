/**
 * In-memory fallback used when SUPABASE_URL / SUPABASE_ANON_KEY are not set
 * (e.g. a first `npm run dev` before any Supabase project exists).
 *
 * Deliberate trade-off, documented in the README: data resets on restart and
 * is not shared between processes. The moment the env vars are present, the
 * Supabase store takes over — no code changes.
 */

import type { SlotId } from '../slots';
import type { CacheRecord, CacheStore, NewShowing, SavedShowingRecord, ShowingsStore, StorageMode } from './types';

const cacheRows = new Map<string, CacheRecord>();
const showings: SavedShowingRecord[] = [];

export const memoryCacheStore: CacheStore = {
  async get(city) {
    return cacheRows.get(city) ?? null;
  },
  async upsert(city, forecast, fetchedAt, expiresAt) {
    cacheRows.set(city, {
      city,
      forecast,
      fetchedAt: fetchedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
    });
  },
};

export const memoryShowingsStore: ShowingsStore = {
  async list(todayISO) {
    return showings
      .filter((s) => s.showingDate >= todayISO)
      .sort((a, b) => a.showingDate.localeCompare(b.showingDate) || a.timeSlot.localeCompare(b.timeSlot))
      .map((s) => ({ ...s }));
  },
  async insert(input: NewShowing) {
    const record: SavedShowingRecord = {
      id: crypto.randomUUID(),
      propertyAddress: input.propertyAddress,
      city: input.city,
      showingDate: input.showingDate,
      timeSlot: input.timeSlot as SlotId,
      agentName: input.agentName,
      bookedScore: input.bookedScore,
      bookedGrade: input.bookedGrade,
      bookedReason: input.bookedReason,
      createdAt: new Date().toISOString(),
    };
    showings.push(record);
    return { ...record };
  },
  async remove(id) {
    const idx = showings.findIndex((s) => s.id === id);
    if (idx === -1) return false;
    showings.splice(idx, 1);
    return true;
  },
};

export const memoryStorageMode: StorageMode = 'memory';
