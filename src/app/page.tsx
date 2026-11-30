'use client';

import { useCallback, useEffect, useState } from 'react';
import { CityPicker } from '../components/CityPicker';
import { Tabs } from '../components/Tabs';
import { WeekView } from '../components/WeekView';
import { SavedList } from '../components/SavedList';
import { SaveSheet, type SheetPrefill } from '../components/SaveSheet';
import { ErrorCard, SkeletonWeek, Toast } from '../components/StateViews';
import type { ForecastResponse, ShowingItem } from '../lib/apiTypes';

/** Fetches the scored week for a city. Aborts in-flight requests on change. */
function useForecast(city: string) {
  const [state, setState] = useState<{
    data: ForecastResponse | null;
    error: string | null;
    loading: boolean;
    forCity: string;
  }>({ data: null, error: null, loading: true, forCity: city });

  const [tick, setTick] = useState(0);

  useEffect(() => {
    const ac = new AbortController();
    setState({ data: null, error: null, loading: true, forCity: city });

    fetch(`/api/forecast?city=${encodeURIComponent(city)}`, { signal: ac.signal, cache: 'no-store' })
      .then(async (res) => ({ ok: res.ok, body: await res.json() }))
      .then(({ ok, body }) => {
        if (ac.signal.aborted) return;
        if (ok) {
          setState({ data: body as ForecastResponse, error: null, loading: false, forCity: city });
        } else {
          setState({
            data: null,
            error: (body as ForecastResponse).message ?? 'Something went wrong.',
            loading: false,
            forCity: city,
          });
        }
      })
      .catch((err: unknown) => {
        if (ac.signal.aborted || (err as Error)?.name === 'AbortError') return;
        setState({
          data: null,
          error: 'Network problem — check your connection and try again.',
          loading: false,
          forCity: city,
        });
      });

    return () => ac.abort();
  }, [city, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}

/** Fetches saved showings; `reload` re-checks their forecasts. */
function useShowings() {
  const [items, setItems] = useState<ShowingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);

    fetch('/api/showings', { cache: 'no-store' })
      .then(async (res) => ({ ok: res.ok, body: await res.json() }))
      .then(({ ok, body }) => {
        if (!alive) return;
        if (ok) {
          setItems((body as { showings: ShowingItem[] }).showings ?? []);
          setError(null);
        } else {
          setError((body as { message?: string }).message ?? 'Could not load saved showings.');
        }
      })
      .catch(() => {
        if (alive) setError('Network problem — check your connection and try again.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { items, loading, error, reload };
}

export default function Home() {
  const [tab, setTab] = useState<'week' | 'saved'>('week');
  const [city, setCity] = useState('toronto');
  const [sortBestFirst, setSortBestFirst] = useState(false);
  const [sheet, setSheet] = useState<SheetPrefill | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'ok' | 'error' } | null>(null);

  const forecast = useForecast(city);
  const showings = useShowings();

  // Remember the last-picked city for the next visit.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('plannerCity');
      if (saved) setCity(saved);
    } catch {
      /* private mode — fine */
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('plannerCity', city);
    } catch {
      /* ignore */
    }
  }, [city]);

  // Auto-dismiss toasts.
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const onBook = useCallback((date: string, slotId: string) => {
    setSheet({ city, date, slot: slotId });
  }, [city]);

  const onDelete = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/showings/${id}`, { method: 'DELETE' });
      if (res.status === 204 || res.status === 404) {
        setToast({ message: 'Showing removed', tone: 'ok' });
      } else {
        setToast({ message: 'Could not delete the showing — try again.', tone: 'error' });
      }
    } catch {
      setToast({ message: 'Network problem — try again.', tone: 'error' });
    }
    showings.reload();
  }, [showings]);

  const weekVisible = forecast.forCity === city && !forecast.loading && forecast.data !== null;
  const showingsCount = showings.items.length;

  return (
    <div className="app-shell">
      <header className="header">
        <h1 className="wordmark">
          Showing <span className="accent">Day</span> Planner
        </h1>
        <p className="tagline">Best days and times for GTA showings, picked from the week’s weather.</p>
      </header>

      <CityPicker value={city} onChange={setCity} />

      <main className="content">
        {tab === 'week' ? (
          forecast.loading && !weekVisible ? (
            <SkeletonWeek />
          ) : forecast.error ? (
            <ErrorCard
              title="Can’t reach the weather service"
              message={forecast.error}
              onRetry={forecast.reload}
            />
          ) : forecast.data ? (
            <WeekView
              data={forecast.data}
              sortBestFirst={sortBestFirst}
              onSortChange={setSortBestFirst}
              onBook={onBook}
            />
          ) : null
        ) : showings.error && showings.items.length === 0 ? (
          <ErrorCard title="Can’t load your showings" message={showings.error} onRetry={showings.reload} />
        ) : (
          <SavedList
            showings={showings.items}
            loading={showings.loading}
            onDelete={onDelete}
            onBrowse={() => setTab('week')}
          />
        )}
      </main>

      <Tabs
        active={tab}
        onChange={(next) => {
          setTab(next);
          if (next === 'saved') showings.reload(); // re-check forecasts on open
        }}
        savedCount={showingsCount}
      />

      {sheet && (
        <SaveSheet
          prefill={sheet}
          onClose={() => setSheet(null)}
          onSaved={() => {
            setSheet(null);
            setToast({ message: 'Showing saved — see it under Showings', tone: 'ok' });
            showings.reload();
          }}
          onError={(message) => setToast({ message, tone: 'error' })}
        />
      )}

      {toast && <Toast message={toast.message} tone={toast.tone} />}
    </div>
  );
}
