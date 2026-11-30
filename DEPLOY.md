# Deploying the Showing Day Planner

Everything runs on free tiers. Total time: about 15 minutes.

## 1. GitHub

```bash
# set your identity first (one time)
git config user.name  "Your Name"
git config user.email "you@example.com"

# rewrite the local history's author to you (the repo ships with a neutral author)
git rebase -r --root --exec "git commit --amend --reset-author --no-edit" main

git remote add origin git@github.com:<you>/showing-planner.git
git push -u origin main
```

Make the repo public, or private with access for the reviewer.

## 2. Supabase

1. Create a project at [supabase.com](https://supabase.com) (free tier).
2. Open **SQL Editor → New query**, paste the whole of
   `supabase/migrations/20261201000000_init.sql`, and **Run**. It is idempotent —
   running it twice is safe.
3. Copy **Settings → API → Project URL** and the **anon public** key (not the
   service-role key — this app never uses it).

## 3. Vercel

1. [vercel.com](https://vercel.com) → **Add New → Project** → import the repo.
2. Framework preset: **Next.js** (auto-detected). No build settings needed.
3. Add **Environment Variables** (Production + Preview):
   - `SUPABASE_URL` — the Project URL
   - `SUPABASE_ANON_KEY` — the anon public key
4. **Deploy**.

Verify after the first deploy: open the app → no amber "local dev mode" pill →
save a showing → it appears under **Showings** (data now lives in Supabase).

## Verifying the failure states (good for the video)

The easiest demo: in your browser dev tools, open the Network panel, block
`api.open-meteo.com` (request blocking or offline), then reload.

- With a cached forecast < 24 h old → the amber **stale-data banner** appears.
- After 24 h (or on a brand-new deploy with no cache) → the friendly
  **"Can't reach the weather service"** card with a Try-again button. The app
  never blanks or crashes; the Showings tab keeps working.

Locally you can do the same without dev tools:

```bash
node scripts/mock-weather.mjs                                   # fake Open-Meteo on :4545
OPEN_METEO_BASE_URL=http://localhost:4545 npm run dev           # run against it
# then kill the mock and reload → stale banner (cache is fresh in memory)
# or, from a cold start:
OPEN_METEO_BASE_URL=http://127.0.0.1:9 npm run dev              # unreachable → retry card
CACHE_TTL_MINUTES=1 npm run dev                                 # shorten the TTL for demos
```

## Post-deploy checklist

- [ ] Live URL loads on a phone
- [ ] City switch works for all six cities
- [ ] Best windows + day ranking update per city
- [ ] Save a showing → appears in Showings with "Forecast still looks good"
- [ ] Delete works (two-tap confirm)
- [ ] Block `api.open-meteo.com` → stale banner or retry card, no crash
- [ ] `npm test` → 84 passing
