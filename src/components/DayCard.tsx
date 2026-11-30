'use client';

import { useState } from 'react';
import type { ScoredDay } from '../lib/scoring';
import type { SlotId } from '../lib/slots';
import { SlotRow } from './SlotRow';
import { WeatherIcon } from './WeatherIcon';
import { categoryForCode } from '../lib/weatherCodes';

/**
 * One day of the week. Collapsed by default (except the best day), expands to
 * show its four time slots ranked best-first when sorting by best.
 */
export function DayCard({ day, today, sortBestFirst, onBook }: {
  day: ScoredDay;
  today: string;
  sortBestFirst: boolean;
  onBook: (date: string, slotId: SlotId) => void;
}) {
  const [open, setOpen] = useState(day.rank === 1);

  const isToday = day.date === today;
  const available = day.slots.filter((s) => s.available);
  const ordered = sortBestFirst
    ? [...available].sort((a, b) => b.score - a.score)
    : available;

  const rankLabel = day.rank === 1 ? 'Best day' : day.rank !== null ? `#${day.rank}` : '';
  const rankClass = day.rank === 1 ? 'r1' : day.rank !== null && day.rank <= 3 ? 'r2' : '';

  return (
    <article className={`card day-card${open ? ' open' : ''}`}>
      <button
        type="button"
        className="day-head"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <WeatherIcon category={categoryForCode(day.code)} size={26} className="weather-icon" />
        <span className="day-when">
          <span className="date">{isToday ? `Today · ${day.monthDay}` : `${day.weekday} · ${day.monthDay}`}</span>
          <span className="summary">
            {day.codeText}, {Math.round(day.tMax)}° / {Math.round(day.tMin)}°
            {day.dayScore !== null ? ` · slot\u00A0average ${day.dayScore}` : ''}
          </span>
        </span>
        {rankLabel !== '' && <span className={`day-rank ${rankClass}`}>{rankLabel}</span>}
        <Chevron />
      </button>
      {open && (
        <div className="day-slots">
          {ordered.length === 0 ? (
            <p className="no-slots">No daytime slots left on this day.</p>
          ) : (
            ordered.map((s) => <SlotRow key={s.slot} slot={s} onBook={(slotId) => onBook(day.date, slotId)} />)
          )}
        </div>
      )}
    </article>
  );
}

function Chevron() {
  return (
    <svg className="chevron" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}
