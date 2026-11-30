/**
 * The four states every screen needs: loading skeleton, error card with retry,
 * empty state, and the stale-data banner. No screen is ever blank.
 */

import { timeAgo } from '../lib/time';

export function SkeletonWeek() {
  return (
    <div aria-busy="true" aria-label="Loading the week’s forecast">
      <div className="skeleton skeleton-card">
        <div className="skeleton skeleton-line" style={{ width: '55%' }} />
        <div className="skeleton skeleton-line short" />
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="skeleton skeleton-card">
          <div className="skeleton skeleton-line" style={{ width: '40%' }} />
          <div className="skeleton skeleton-line short" />
        </div>
      ))}
    </div>
  );
}

export function ErrorCard({ title, message, onRetry }: { title: string; message: string; onRetry: () => void }) {
  return (
    <div className="card error-card" role="alert">
      <h3>{title}</h3>
      <p>{message}</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

export function EmptyState({ title, message, actionLabel, onAction }: {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="card empty-state">
      <h3>{title}</h3>
      <p>{message}</p>
      {actionLabel && onAction && (
        <button type="button" className="btn btn-outline" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function StaleBanner({ fetchedAt }: { fetchedAt: string }) {
  return (
    <div className="stale-banner" role="status">
      <WeatherWarnIcon />
      <span>
        We couldn’t reach the weather service just now, so we’re showing the last forecast we saved
        ({timeAgo(fetchedAt)}). Times are still accurate — double-check before you commit.
      </span>
    </div>
  );
}

function WeatherWarnIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flex: 'none', marginTop: 1 }}
    >
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      <line x1="12" y1="9" x2="12" y2="13.5" />
      <circle cx="12" cy="17" r="0.4" />
    </svg>
  );
}

export function DevModePill() {
  return (
    <span className="dev-pill" title="SUPABASE_URL is not set — running with in-memory storage">
      local dev mode · data resets on restart
    </span>
  );
}

export function Toast({ message, tone }: { message: string; tone: 'ok' | 'error' }) {
  return (
    <div className={`toast${tone === 'error' ? ' error' : ''}`} role="status" aria-live="polite">
      {message}
    </div>
  );
}

export function LoadingLine({ label }: { label: string }) {
  return (
    <p className="updated-line" aria-busy="true">
      {label}…
    </p>
  );
}
