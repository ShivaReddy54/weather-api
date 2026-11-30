#!/usr/bin/env node
/**
 * A tiny stand-in for the Open-Meteo Forecast API — same response shape —
 * with a deterministic, deliberately varied week (sunny → rain → snow →
 * windy → cold → mild → showers). Anchored to today's date in Toronto.
 *
 * Why it exists:
 *  · demo the app offline:   node scripts/mock-weather.mjs
 *  · demo the failure states: set OPEN_METEO_BASE_URL to an unreachable host
 *    (or just stop this server) and watch the stale banner / retry card.
 *
 * Run the app against it:
 *    OPEN_METEO_BASE_URL=http://localhost:4545 npm run dev
 */

import { createServer } from 'node:http';

const PORT = Number(process.env.PORT ?? 4545);
const TZ = 'America/Toronto';

function torontoToday() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function addDays(iso, days) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Per-day profiles: [code, maxTemp, minTemp, rainProb, rainMm/h, snowCm/h, wind, daylightEndHour]
const DAYS = [
  { code: 0, tMax: 9, tMin: 2, rainPct: 5, rainMm: 0, snowCm: 0, wind: 10, sunset: 18 }, // clear
  { code: 63, tMax: 6, tMin: 3, rainPct: 80, rainMm: 1.4, snowCm: 0, wind: 18, sunset: 18 }, // rain
  { code: 73, tMax: -1, tMin: -5, rainPct: 70, rainMm: 0.2, snowCm: 0.8, wind: 22, sunset: 18 }, // snow
  { code: 1, tMax: 11, tMin: 4, rainPct: 15, rainMm: 0, snowCm: 0, wind: 38, sunset: 18 }, // windy
  { code: 3, tMax: -6, tMin: -12, rainPct: 20, rainMm: 0, snowCm: 0, wind: 14, sunset: 17 }, // cold
  { code: 2, tMax: 14, tMin: 6, rainPct: 10, rainMm: 0, snowCm: 0, wind: 12, sunset: 18 }, // mild
  { code: 80, tMax: 8, tMin: 4, rainPct: 55, rainMm: 0.5, snowCm: 0, wind: 20, sunset: 18 }, // showers
];

function buildPayload() {
  const today = torontoToday();
  const hourlyTime = [];
  const temperature = [];
  const precipProb = [];
  const rain = [];
  const snowfall = [];
  const wind = [];
  const isDay = [];

  const dailyTime = [];

  for (let d = 0; d < 7; d++) {
    const date = addDays(today, d);
    const p = DAYS[d % DAYS.length];
    dailyTime.push(date);
    for (let h = 0; h < 24; h++) {
      hourlyTime.push(`${date}T${String(h).padStart(2, '0')}:00`);
      // Simple day curve: warmest mid-afternoon, coldest before dawn.
      const swing = Math.sin(((h - 5) / 24) * 2 * Math.PI);
      const temp = p.tMin + (p.tMax - p.tMin) * Math.max(0, swing) * 1.1;
      temperature.push(Math.round(temp * 10) / 10);
      const peakRain = h >= 10 && h <= 18 ? 1 : 0.25;
      precipProb.push(Math.round(p.rainPct * peakRain));
      rain.push(Math.round(p.rainMm * peakRain * 10) / 10);
      snowfall.push(Math.round(p.snowCm * peakRain * 10) / 10);
      wind.push(Math.round(p.wind * (h >= 12 && h <= 17 ? 1.25 : 0.8)));
      isDay.push(h >= 7 && h < p.sunset ? 1 : 0);
    }
  }

  return {
    hourly: {
      time: hourlyTime,
      temperature_2m: temperature,
      precipitation_probability: precipProb,
      rain,
      snowfall,
      wind_speed_10m: wind,
      is_day: isDay,
    },
    daily: {
      time: dailyTime,
      weather_code: DAYS.map((p) => p.code),
      temperature_2m_max: DAYS.map((p) => p.tMax),
      temperature_2m_min: DAYS.map((p) => p.tMin),
      precipitation_probability_max: DAYS.map((p) => p.rainPct),
    },
  };
}

const server = createServer((req, res) => {
  const payload = buildPayload();
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify(payload));
});

server.listen(PORT, () => {
  console.log(`mock weather API (Open-Meteo shape) on http://localhost:${PORT}`);
  console.log(`set OPEN_METEO_BASE_URL=http://localhost:${PORT} to use it`);
});
