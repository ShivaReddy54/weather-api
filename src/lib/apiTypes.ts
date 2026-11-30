/**
 * Shapes returned by this app's own API routes — what the UI consumes.
 * Pure types, safe to import from client components.
 */

import type { BestSlot, ScoredDay } from './scoring';
import type { SlotId } from './slots';
import type { MiniScore, ShowingStatus } from './status';

export interface ForecastResponse {
  city: string;
  cityName: string;
  source: 'cache' | 'live' | 'stale';
  storage: 'supabase' | 'memory';
  fetchedAt: string;
  today: string;
  days: ScoredDay[];
  bestSlots: BestSlot[];
  /** Present only on error responses. */
  error?: string;
  message?: string;
}

export interface ShowingItem {
  id: string;
  propertyAddress: string;
  city: string;
  cityName: string;
  showingDate: string;
  timeSlot: SlotId;
  slotLabel: string;
  agentName: string;
  createdAt: string;
  booked: MiniScore | null;
  current: MiniScore | null;
  status: ShowingStatus;
}

export interface ShowingsResponse {
  today: string;
  showings: ShowingItem[];
  storage: 'supabase' | 'memory';
  error?: string;
  message?: string;
}

export interface SaveShowingPayload {
  propertyAddress: string;
  city: string;
  showingDate: string;
  timeSlot: SlotId;
  agentName: string;
}
