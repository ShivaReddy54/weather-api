'use client';

import type { ScoredSlot } from '../lib/scoring';
import type { SlotId } from '../lib/slots';
import { GRADE_LABEL } from '../lib/scoring';

/** One time slot inside a day card: grade badge, plain-English reason, stats. */
export function SlotRow({ slot, onBook, bookLabel = 'Book' }: {
  slot: ScoredSlot;
  onBook: (slotId: SlotId) => void;
  bookLabel?: string;
}) {
  const stats = [
    `${Math.round(slot.tempC)}°C`,
    `${Math.round(slot.rainPct)}% rain`,
    `${Math.round(slot.windKmh)} km/h wind`,
  ].join(' · ');

  return (
    <div className="slot-row">
      <div className="slot-main">
        <div className="top">
          <span className="time">{slot.label}</span>
          <span className={`grade-badge ${slot.grade}`}>{GRADE_LABEL[slot.grade]}</span>
        </div>
        <div className="reason">{slot.reason}</div>
        <div className="slot-stats">{stats}</div>
      </div>
      <button type="button" className="btn btn-outline btn-small" onClick={() => onBook(slot.slot)}>
        {bookLabel}
      </button>
    </div>
  );
}
