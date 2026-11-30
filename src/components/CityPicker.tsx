'use client';

import { CITIES } from '../lib/cities';

/** Horizontal, thumb-friendly city chips. Sticky under the header on scroll. */
export function CityPicker({ value, onChange }: { value: string; onChange: (slug: string) => void }) {
  return (
    <nav className="chips" aria-label="Pick a city">
      {CITIES.map((city) => (
        <button
          key={city.slug}
          type="button"
          className={`chip${city.slug === value ? ' active' : ''}`}
          aria-pressed={city.slug === value}
          onClick={() => onChange(city.slug)}
        >
          {city.name}
        </button>
      ))}
    </nav>
  );
}
