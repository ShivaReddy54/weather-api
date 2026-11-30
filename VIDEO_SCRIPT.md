# Video walkthrough script (~6–7 minutes, camera on)

Record with Loom (or unlisted YouTube). Keep it conversational — say things in
your own words; this script is a guide, not a teleprompter. Replace the bracketed
bits with your details.

---

### 0. Setup before recording (2 min)

- Open the live app on your phone **and** mirror it on screen (or use the
  browser's mobile view at 390px).
- Have the repo open in your editor: `src/lib/scoring.ts`, `src/lib/cache.ts`,
  `src/lib/cachePolicy.ts`, `src/app/api/forecast/route.ts`,
  `supabase/migrations/20261201000000_init.sql`.
- Dev tools ready to block `api.open-meteo.com`.

### 1. Intro (0:00–0:40)

> "Hi, I'm [name]. I'm a software developer — [one line about your background].
> This is my Showing Day Planner for Task 2: it tells GTA realtors the best days
> and times to hold showings based on the week's weather, and it warns them when
> a booked showing's forecast turns bad."

### 2. Demo as a realtor would use it (0:40–2:20)

- Pick **Toronto** → point out the "Best windows this week" card first.
- Open the best day → walk through one slot row: grade, the plain-English reason,
  the numbers behind it.
- Toggle **Best first** to show the week re-ranking.
- Switch city to **Mississauga** → recommendations change.
- Tap **Book** on a good slot → fill the sheet (address, slot, your name) →
  **Save**.
- Open the **Showings** tab → the saved showing with "Forecast still looks good",
  the "Now:" line and the "Booked as:" snapshot.

> "Notice it saves a snapshot of the forecast at booking time — that's what makes
> 'it turned bad' detectable later."

### 3. Show it failing well (2:20–3:20)

- Open dev tools → Network → block `api.open-meteo.com` → reload.
- Show the **stale banner** ("showing the last forecast we saved") — the app is
  still fully usable.
- Say: if there were no cache at all, you'd get the friendly retry card instead —
  never a blank page. (Optionally demo with `OPEN_METEO_BASE_URL=http://127.0.0.1:9`
  in a local terminal if you want to show the card itself.)
- Show that the Showings tab still works while weather is down.

### 4. Code walkthrough — data flow + caching (3:20–4:40)

- Trace the flow on screen: `page.tsx` → `/api/forecast` → `cache.ts`
  (`getForecast`) → Open-Meteo (validated with Zod in `openmeteo.ts`) →
  normalized → cached in Supabase `weather_cache` → scored by `scoring.ts` →
  back to the screen.
- Point at the four branches in `getForecast`: fresh cache → serve; expired →
  fetch live and upsert; fetch failed → serve stale (< 24 h); nothing usable →
  `WeatherUnavailableError` → the retry card.
- "At most one Open-Meteo call per city per hour, only for cities people are
  actually looking at — usually zero calls per page load."
- Show the SQL file: tables, constraints (slot allow-list, no past dates in
  Toronto time), the snapshot columns, RLS.

### 5. Recommendation logic (4:40–5:30)

- Open `src/lib/scoring.ts` — walk the penalty table (rain %, rain mm, snow,
  cold, heat, wind, darkness) and explain **why each rule** is a realtor problem,
  not just a weather number: "snow is worse than rain because of parking, slush
  and salt on floors; darkness kills the 4–6 PM slot in December."
- Mention grades (75/55/35) and that everything is pure functions with 84 tests.
- Show `npm test` running green in a terminal.

### 6. How I used AI — and where it was wrong (5:30–6:15)

> "I used Claude throughout — scaffolding, tests, docs. Three places it was
> actually wrong, all caught by testing:
> 1. Its first draft derived 'today' from the server clock — on Vercel that's
>    UTC, which mislabels evening slots in Toronto. I anchor on the forecast's
>    own Toronto-local timestamps instead.
> 2. Its cache freshness check had a midnight bug: a row cached at 23:59 still
>    looks 'fresh' at 00:01 but describes yesterday. My tests caught it; the
>    check now requires the cache to cover today.
> 3. Its first SQL migration wasn't idempotent — it created six RLS policies but
>    only dropped five, so re-running it failed. I found that by running the
>    migration twice against a real Postgres."

### 7. What I'd do next (6:15–6:45)

- Per-agent accounts so showings are private to each agent's team
- A cron that pre-warms the cache and emails an agent when a booked showing
  turns bad
- Push notifications and a shareable "showing confirmed" link for clients

> "Thanks for watching — the live app, repo, README and this video are all linked
> in my submission email."

---

**Before recording, re-check:** camera on, phone mirroring visible, the block rule
ready, and `npm test` passing. Keep it under 10 minutes.
