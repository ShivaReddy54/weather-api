/**
 * Daytime showing slots. Realtors in the GTA run showings and open houses
 * roughly between 10 AM and 6 PM; 2-hour blocks match how open houses are
 * actually advertised.
 */
export const SLOTS = [
  { id: '10-12', start: 10, end: 12, label: '10 AM – 12 PM' },
  { id: '12-14', start: 12, end: 14, label: '12 – 2 PM' },
  { id: '14-16', start: 14, end: 16, label: '2 – 4 PM' },
  { id: '16-18', start: 16, end: 18, label: '4 – 6 PM' },
] as const;

export type SlotId = (typeof SLOTS)[number]['id'];

export const SLOT_IDS = SLOTS.map((s) => s.id) as [SlotId, ...SlotId[]];

export function slotById(id: string) {
  return SLOTS.find((s) => s.id === id);
}

/** End hour of a slot, e.g. '14-16' → 16. Used to detect slots that already passed. */
export function slotEndHour(id: string): number {
  return slotById(id)?.end ?? 0;
}

export function slotLabel(id: string): string {
  return slotById(id)?.label ?? id;
}
