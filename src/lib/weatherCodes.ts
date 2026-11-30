/**
 * WMO weather codes from Open-Meteo, grouped into the handful of categories
 * that matter on screen. Kept deliberately small — this is a planner, not a
 * weather app.
 */
export type WeatherCategory =
  | 'clear'
  | 'partly'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'thunder';

export function categoryForCode(code: number): WeatherCategory {
  if (code === 0) return 'clear';
  if (code === 1 || code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 51 && code <= 57) || code === 80) return 'drizzle';
  if ((code >= 61 && code <= 67) || code === 81 || code === 82) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'thunder';
  return 'cloudy';
}

const LABELS: Record<WeatherCategory, string> = {
  clear: 'Clear',
  partly: 'Partly sunny',
  cloudy: 'Cloudy',
  fog: 'Fog',
  drizzle: 'Drizzle',
  rain: 'Rain',
  snow: 'Snow',
  thunder: 'Thunderstorm',
};

export function textForCode(code: number): string {
  return LABELS[categoryForCode(code)];
}
