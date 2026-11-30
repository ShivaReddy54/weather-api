/**
 * Supabase-backed stores. Runs only on the server (guarded by `server-only`)
 * so the anon key never reaches the browser. The service-role key is not used
 * anywhere in this app.
 *
 * Rows are stored in snake_case; the mapping to/from the app's camelCase
 * records happens here and nowhere else.
 */

import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { DayRaw, Grade } from '../scoring';
import type { SlotId } from '../slots';
import type { CacheRecord, CacheStore, NewShowing, SavedShowingRecord, ShowingsStore, StorageMode } from './types';

let client: SupabaseClient | null = null;

export const isSupabaseConfigured = (): boolean =>
  Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);

export function getSupabase(): SupabaseClient {
  if (!client) {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is not configured: set SUPABASE_URL and SUPABASE_ANON_KEY');
    }
    client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

interface ShowingRow {
  id: string;
  property_address: string;
  city: string;
  showing_date: string;
  time_slot: string;
  agent_name: string;
  booked_score: number | null;
  booked_grade: string | null;
  booked_reason: string | null;
  created_at: string;
}

function toRecord(row: ShowingRow): SavedShowingRecord {
  return {
    id: row.id,
    propertyAddress: row.property_address,
    city: row.city,
    showingDate: row.showing_date,
    timeSlot: row.time_slot as SlotId,
    agentName: row.agent_name,
    bookedScore: row.booked_score,
    bookedGrade: (row.booked_grade as Grade | null) ?? null,
    bookedReason: row.booked_reason,
    createdAt: row.created_at,
  };
}

export const supabaseShowingsStore: ShowingsStore = {
  async list(todayISO) {
    const { data, error } = await getSupabase()
      .from('saved_showings')
      .select('*')
      .gte('showing_date', todayISO)
      .order('showing_date', { ascending: true })
      .order('time_slot', { ascending: true })
      .limit(200);
    if (error) throw new Error(`Supabase list failed: ${error.message}`);
    return (data as ShowingRow[]).map(toRecord);
  },

  async insert(input: NewShowing) {
    const row = {
      property_address: input.propertyAddress,
      city: input.city,
      showing_date: input.showingDate,
      time_slot: input.timeSlot,
      agent_name: input.agentName,
      booked_score: input.bookedScore,
      booked_grade: input.bookedGrade,
      booked_reason: input.bookedReason,
    };
    const { data, error } = await getSupabase().from('saved_showings').insert(row).select('*').single();
    if (error) throw new Error(`Supabase insert failed: ${error.message}`);
    return toRecord(data as ShowingRow);
  },

  async remove(id) {
    const { data, error } = await getSupabase().from('saved_showings').delete().eq('id', id).select('id');
    if (error) throw new Error(`Supabase delete failed: ${error.message}`);
    return (data as { id: string }[] | null)?.length === 1;
  },
};

interface CacheRow {
  city: string;
  forecast: { days: DayRaw[] };
  fetched_at: string;
  expires_at: string;
}

export const supabaseCacheStore: CacheStore = {
  async get(city) {
    const { data, error } = await getSupabase()
      .from('weather_cache')
      .select('*')
      .eq('city', city)
      .maybeSingle();
    if (error) throw new Error(`Supabase cache read failed: ${error.message}`);
    if (!data) return null;
    const row = data as CacheRow;
    return {
      city: row.city,
      forecast: row.forecast,
      fetchedAt: row.fetched_at,
      expiresAt: row.expires_at,
    } satisfies CacheRecord;
  },

  async upsert(city, forecast, fetchedAt, expiresAt) {
    const { error } = await getSupabase().from('weather_cache').upsert(
      {
        city,
        forecast,
        fetched_at: fetchedAt.toISOString(),
        expires_at: expiresAt.toISOString(),
      },
      { onConflict: 'city' },
    );
    if (error) throw new Error(`Supabase cache write failed: ${error.message}`);
  },
};

export const supabaseStorageMode: StorageMode = 'supabase';
