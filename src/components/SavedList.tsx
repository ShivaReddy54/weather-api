'use client';

import { useEffect, useRef, useState } from 'react';
import type { ShowingItem } from '../lib/apiTypes';
import { dayParts } from '../lib/time';
import { EmptyState } from './StateViews';

const STATUS_TEXT: Record<ShowingItem['status'], string> = {
  still_good: 'Forecast still looks good',
  watch: 'Forecast slipping — keep an eye on it',
  turned_bad: 'Forecast turned bad — consider rescheduling',
  no_forecast: 'No current forecast for this slot',
};

/** Upcoming saved showings, re-scored, with a clear flag when one turned bad. */
export function SavedList({ showings, loading, onDelete, onBrowse }: {
  showings: ShowingItem[];
  loading: boolean;
  onDelete: (id: string) => void;
  onBrowse: () => void;
}) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  if (loading && showings.length === 0) {
    return (
      <div aria-busy="true" aria-label="Loading saved showings">
        {[0, 1].map((i) => (
          <div key={i} className="skeleton skeleton-card" />
        ))}
      </div>
    );
  }

  if (showings.length === 0) {
    return (
      <EmptyState
        title="No showings planned yet"
        message="Pick a good day on This Week and tap Book to plan your first showing."
        actionLabel="Browse This Week"
        onAction={onBrowse}
      />
    );
  }

  return (
    <>
      <div className="section-title">
        <h2>Upcoming showings</h2>
      </div>
      {showings.map((s) => {
        const parts = dayParts(s.showingDate);
        return (
          <article key={s.id} className="card saved-item">
            <div className="row-1">
              <div className="when">
                <div className="date">{parts.longDate}</div>
                <div className="slot">
                  {s.slotLabel} · {s.cityName}
                </div>
              </div>
              <span className={`status-badge ${s.status}`}>{STATUS_TEXT[s.status]}</span>
            </div>
            <p className="address">{s.propertyAddress}</p>
            <p className="agent">Agent: {s.agentName}</p>
            {s.current && <p className="forecast-line">Now: {s.current.reason}</p>}
            {s.booked && (
              <p className="booked-line">
                Booked as: {s.booked.reason || 'forecast snapshot'}
              </p>
            )}
            <div className="actions">
              <button
                type="button"
                className="btn btn-danger btn-small"
                onClick={() => {
                  if (confirmingId === s.id) {
                    if (timer.current) clearTimeout(timer.current);
                    setConfirmingId(null);
                    onDelete(s.id);
                  } else {
                    setConfirmingId(s.id);
                    if (timer.current) clearTimeout(timer.current);
                    timer.current = setTimeout(() => setConfirmingId(null), 3000);
                  }
                }}
              >
                {confirmingId === s.id ? 'Tap again to confirm' : 'Delete'}
              </button>
            </div>
          </article>
        );
      })}
      <p className="footer-note">Forecasts re-checked every time you open this tab</p>
    </>
  );
}
