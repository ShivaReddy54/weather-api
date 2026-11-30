/**
 * The six Greater Toronto Area cities this app supports.
 * Coordinates are hard-coded (city centres) — the task allows this instead of
 * calling a geocoding API, and it keeps the picker instant and offline-friendly.
 */
export interface City {
  slug: string;
  name: string;
  lat: number;
  lon: number;
}

export const CITIES: City[] = [
  { slug: 'brampton', name: 'Brampton', lat: 43.7315, lon: -79.7624 },
  { slug: 'mississauga', name: 'Mississauga', lat: 43.589, lon: -79.6441 },
  { slug: 'toronto', name: 'Toronto', lat: 43.6532, lon: -79.3832 },
  { slug: 'vaughan', name: 'Vaughan', lat: 43.8563, lon: -79.5085 },
  { slug: 'oakville', name: 'Oakville', lat: 43.4675, lon: -79.6877 },
  { slug: 'milton', name: 'Milton', lat: 43.5183, lon: -79.8807 },
];

export const CITY_SLUGS = CITIES.map((c) => c.slug) as [string, ...string[]];

export function getCity(slug: string): City | undefined {
  return CITIES.find((c) => c.slug === slug);
}
