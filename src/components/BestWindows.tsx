'use client';

import type { BestSlot } from '../lib/scoring';
import { GRADE_LABEL } from '../lib/scoring';

/**
 * The answer-first card: the top three windows of the whole week, so a realtor
 * sees "when should I book" before any detail.
 */
export function BestWindows({ best, onBook }: { best: BestSlot[]; onBook: (b: BestSlot) => void }) {
  if (best.length === 0) return null;
  return (
    <section className="best-windows" aria-label="Best showing windows this week">
      <h2>Best windows this week</h2>
      <p className="hint">The three best daytime slots, ranked across all 7 days.</p>
      {best.map((b) => (
        <div className="best-row" key={`${b.date}-${b.slot}`}>
          <div className="when">
            <div className="date">
              {b.weekday} · {b.monthDay}
            </div>
            <div className="slot">{b.label}</div>
            <div className="why">{b.reason}</div>
          </div>
          <span className={`grade-badge ${b.grade}`}>{GRADE_LABEL[b.grade]}</span>
          <button type="button" className="btn btn-outline btn-small" onClick={() => onBook(b)}>
            Book
          </button>
        </div>
      ))}
    </section>
  );
}
