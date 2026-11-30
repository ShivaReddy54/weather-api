/**
 * Builds the short plain-English reason shown next to every slot, e.g.
 * "Dry and 12°C, light wind" or "Snow, ~3 cm and -2°C, windy (41 km/h)".
 *
 * Priorities: precipitation first (it drives the decision), then temperature,
 * then wind, then darkness. The builder trims the least important detail if
 * the result would run past ~60 characters.
 */

export interface ReasonInputs {
  tempC: number;
  rainPct: number;
  rainMm: number;
  snowCm: number;
  windKmh: number;
  darkFraction: number;
}

const MAX_LEN = 60;

function precipPart(v: ReasonInputs): string {
  if (v.snowCm >= 0.3) return `Snow, ~${Math.round(v.snowCm)} cm`;
  if (v.rainMm >= 0.2) return `Rain, ~${Math.round(v.rainMm)} mm`;
  if (v.rainPct >= 45) return `${Math.round(v.rainPct)}% rain chance`;
  return 'Dry';
}

function windPart(windKmh: number, short = false): string {
  if (windKmh < 15) return 'light wind';
  if (windKmh < 25) return 'moderate wind';
  return short ? 'windy' : `windy (${Math.round(windKmh)} km/h)`;
}

function darkPart(darkFraction: number): string | null {
  if (darkFraction >= 0.5) return 'after sunset';
  if (darkFraction > 0) return 'getting dark';
  return null;
}

export function buildReason(v: ReasonInputs): string {
  const main = `${precipPart(v)} and ${Math.round(v.tempC)}°C`;
  const full = [main, windPart(v.windKmh), darkPart(v.darkFraction)].filter(Boolean).join(', ');
  if (full.length <= MAX_LEN) return full;

  // Too long: drop the darkness note, then the wind detail.
  const trimmed = [main, windPart(v.windKmh, true)].filter(Boolean).join(', ');
  return trimmed.length <= MAX_LEN ? trimmed : main;
}
