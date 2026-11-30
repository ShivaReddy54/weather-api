'use client';

import type { SlotId } from '../lib/slots';
import type { ForecastResponse } from '../lib/apiTypes';
import { BestWindows } from './BestWindows';
import { DayCard } from './DayCard';
import { StaleBanner, DevModePill } from './StateViews';
import { formatTimeToronto, timeAgo } from '../lib/time';

/**
 * The week-ahead view: freshness line, top-3 windows, then all 7 days with
 * their ranked slots. Sorting toggles between calendar order and best-first.
 */
export function WeekView({ data, sortBestFirst, onSortChange, onBook }: {
  data: ForecastResponse;
  sortBestFirst: boolean;
  onSortChange: (bestFirst: boolean) => void;
  onBook: (date: string, slotId: SlotId) => void;
}) {
  const days = sortBestFirst
    ? [...data.days].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || a.date.localeCompare(b.date))
    : data.days;

  return (
    <>
      {data.source === 'stale' && <StaleBanner fetchedAt={data.fetchedAt} />}

      <p className="updated-line">
        <span>
          {data.cityName} · updated {timeAgo(data.fetchedAt)} ({formatTimeToronto(data.fetchedAt)})
        </span>
        {data.storage === 'memory' && <DevModePill />}
      </p>

      <BestWindows best={data.bestSlots} onBook={(b) => onBook(b.date, b.slot)} />

      <div className="section-title">
        <h2>Next 7 days</h2>
        <div className="sort-toggle" role="group" aria-label="Sort days">
          <button
            type="button"
            className={!sortBestFirst ? 'active' : ''}
            aria-pressed={!sortBestFirst}
            onClick={() => onSortChange(false)}
          >
            By date
          </button>
          <button
            type="button"
            className={sortBestFirst ? 'active' : ''}
            aria-pressed={sortBestFirst}
            onClick={() => onSortChange(true)}
          >
            Best first
          </button>
        </div>
      </div>

      {days.map((day) => (
        <DayCard
          key={day.date}
          day={day}
          today={data.today}
          sortBestFirst={sortBestFirst}
          onBook={onBook}
        />
      ))}

      <p className="footer-note">
        Weather data from Open-Meteo · all times Toronto time
      </p>
    </>
  );
}
