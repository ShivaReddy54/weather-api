/**
 * Chooses the storage backend once per process:
 * Supabase when configured, in-memory otherwise (see memory.ts).
 *
 * Import from server code only — this module pulls in the Supabase client.
 */

import { isSupabaseConfigured, supabaseCacheStore, supabaseShowingsStore, supabaseStorageMode } from './supabase-server';
import { memoryCacheStore, memoryShowingsStore, memoryStorageMode } from './memory';
import type { CacheStore, ShowingsStore, StorageMode } from './types';

export const usingSupabase = isSupabaseConfigured();

export const showingsStore: ShowingsStore = usingSupabase ? supabaseShowingsStore : memoryShowingsStore;
export const cacheStore: CacheStore = usingSupabase ? supabaseCacheStore : memoryCacheStore;
export const storageMode: StorageMode = usingSupabase ? supabaseStorageMode : memoryStorageMode;

export type { CacheRecord, NewShowing, SavedShowingRecord, ShowingsStore, CacheStore, StorageMode } from './types';
