'use client';

/** Bottom tab bar — thumb-reachable, feels native on a phone. */
export function Tabs({ active, onChange, savedCount }: {
  active: 'week' | 'saved';
  onChange: (tab: 'week' | 'saved') => void;
  savedCount: number;
}) {
  return (
    <nav className="tabbar" aria-label="Main navigation">
      <div className="tabbar-inner">
        <button
          type="button"
          className={`tab${active === 'week' ? ' active' : ''}`}
          aria-current={active === 'week' ? 'page' : undefined}
          onClick={() => onChange('week')}
        >
          <CalendarIcon />
          This Week
        </button>
        <button
          type="button"
          className={`tab${active === 'saved' ? ' active' : ''}`}
          aria-current={active === 'saved' ? 'page' : undefined}
          onClick={() => onChange('saved')}
        >
          <PinIcon />
          Showings
          {savedCount > 0 && <span className="count">{savedCount > 9 ? '9+' : savedCount}</span>}
        </button>
      </div>
    </nav>
  );
}

function CalendarIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="2.5" />
      <line x1="3" y1="10" x2="21" y2="10" />
      <line x1="8" y1="2.5" x2="8" y2="6" />
      <line x1="16" y1="2.5" x2="16" y2="6" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21s-6.5-5.3-6.5-10a6.5 6.5 0 0 1 13 0c0 4.7-6.5 10-6.5 10Z" />
      <circle cx="12" cy="10.8" r="2.2" />
    </svg>
  );
}
