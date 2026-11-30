# Showing Day Planner

A mobile-first web app for GTA realtors: pick a city, see the week ahead, and get a
plain-English ranking of the best days and time slots to hold a showing or open
house. Agents can save a planned showing; the app keeps re-checking it and clearly
flags any whose forecast has turned bad since it was booked.

- **Live app:** 【live Vercel URL】
- **Repository:** 【GitHub repo URL】
- **Video walkthrough (5–10 min, camera on):** 【video URL】
- **Author:** 【Your full name】 — 【you@example.com】
- **Stack:** Next.js 15 (App Router) + TypeScript, Supabase (Postgres), Open-Meteo, Vitest. Deployed on Vercel.

## Run locally

```bash
npm install
cp .env.example .env.local      # optional — without it the app runs on an in-memory store
npm run dev                     # http://localhost:3000
```

Without `SUPABASE_URL` / `SUPABASE_ANON_KEY` the app starts in **local dev mode**
(amber pill in the UI): everything works, but data resets on restart. Set the two
variables and Supabase takes over — no code changes.

```bash
npm test        # 84 unit tests (recommendation logic, time handling, validation, API parsing)
npm run build   # production build
```

## What makes a slot good or bad

Every 2-hour daytime slot (10–12, 12–2, 2–4, 4–6) starts at 100 and loses points.
Slots already past today are excluded; a slot in progress is scored on the hours
still ahead.

| Factor        | Penalty        | Why a realtor cares |
|---------------|----------------|--------------------|
| Rain chance   | −0.35 / %      | The #1 visitor-killer — nobody house-hops in the rain |
| Rain amount   | −8 / mm        | A downpour is not a drizzle (amount is summed over the slot) |
| Snow          | −15 / cm       | Worse than rain: parking, slush, salt tracked onto floors |
| Cold below 12°C | −3.5 / °C    | Buyers sprint car-to-door and don't linger |
| Heat above 22°C | −2.5 / °C    | Stuffy rooms; not every listing has AC |
| Wind above 25 km/h | −1.2 / km/h (worst hour) | Signs blow over, doors slam, the outdoor wait is miserable |
| Darkness      | −12 × dark fraction | A 4–6 PM slot in December is half after sunset — photos and curb appeal die |

Grades: **75+ Great · 55–74 Good · 35–54 Fair · < 35 Poor**, each with an
auto-written reason like *"Dry and 12°C, light wind"* or *"Snow, ~3 cm and −2°C,
windy (41 km/h)"*. Day score = average of its slots; days get rank chips (#1 =
best) and a Best-first sort; the top 3 slots of the whole week are highlighted up
front. All rules live in `src/lib/scoring.ts` and are covered by 84 tests.

A **saved showing is flagged "turned bad"** when its grade drops a band (Good →
Fair) or its score falls 15+ points since booking; a 5–14 point drop shows as
"Watch". That's why bookings store a forecast snapshot (`booked_score`,
`booked_grade`, `booked_reason`) — you can't say "it turned bad" without
remembering what it was.

## Toronto time

Open-Meteo is called with `timezone=America/Toronto`, so every timestamp arrives
Toronto-local and slot math is pure string/int math. "Now in Toronto" comes only
from `Intl` with an explicit timezone — never the server clock (Vercel runs UTC).
DST is covered by tests.

## Caching — how often we call Open-Meteo

One row per city in `weather_cache` (jsonb forecast + `fetched_at`/`expires_at`),
**TTL 60 minutes**. Open-Meteo is called at most once per city per hour, only for
cities someone actually viewed — usually zero calls per page load. Saved-showing
re-checks reuse the same cache, so they cost nothing extra.

If Open-Meteo is unreachable: a row < 24 h old is served as **stale** with a clear
amber banner ("showing the last forecast we saved, 2 h ago"); beyond that, or with
no cache, the app shows a friendly retry card and never a blank page. A row cached
before midnight is never served after midnight (it would mislabel "today") — the
freshness check requires the cache to still cover today. Saving a showing works
even while the weather API is down (the snapshot is simply left empty).

## Assumptions & trade-offs

- **City on the booking.** The task lists address/date/slot/agent; I added *city*
  (one of the six) because a forecast is per-city — without it, "turned bad"
  couldn't be re-checked reliably. The sheet pre-fills the city you're viewing.
- **Bookable window = today..+6 days**, because that's the forecast horizon; a
  showing beyond it could never be re-scored. Enforced in the DB, API and picker.
- **No login in this task → RLS policies are permissive for the anon role**
  (documented in `supabase/migrations/20261201000000_init.sql`). With auth, the
  showings policies would scope rows per agent, and writes would move behind
  authenticated routes.
- **Anon key only, server-side only.** The service-role key is never used. The
  browser only ever talks to this app's own `/api` routes (also hardened with a
  same-origin check on mutations).
- **Hard-coded city coordinates** (allowed by the task) instead of the geocoding
  API — one less dependency and the picker works instantly.
- **In-memory dev fallback** when Supabase env vars are absent, so a first
  `npm run dev` needs zero setup. Documented, visible in the UI, never active in
  production.

With more time: per-agent auth, a cron that pre-warms the cache and emails agents
when a booked showing turns bad, push notifications, and a "suggested duration"
hint based on temperature.

## How I used AI

I used AI (Claude) as a pair-programmer for scaffolding, tests and docs — and
treated it as a junior whose work needs review. Real catches from this build:

1. **AI's first draft derived "today" from the server's local clock.** On Vercel
   (UTC) that mislabels every evening slot in Toronto. Fixed by anchoring on the
   forecast's own Toronto-local dates and `Intl` with an explicit timezone.
2. **The midnight cache trap.** AI's freshness check only compared timestamps, so
   a row cached at 23:59 would still be "fresh" at 00:01 — but it describes
   yesterday. Caught while writing tests; the check now also requires the cache to
   cover today.
3. **`en-CA` renders "2:30 p.m."**, not the "2:30 PM" the UI mockup assumed, and
   an early `timeAgo` rounded a 30-second-old fetch to "1 min ago". Both caught
   by unit tests, both fixed.
4. **The first SQL migration wasn't idempotent** (6 policies created, 5 dropped) —
   found by running it twice against a real Postgres, fixed.

Every number the AI produced was re-derived by hand and by test before it shipped.

## SQL

`supabase/migrations/20261201000000_init.sql` — tables, constraints (slot values,
city allow-list, no past dates in Toronto time, snapshot value ranges), index,
RLS policies. Idempotent; verified against a real Postgres.
