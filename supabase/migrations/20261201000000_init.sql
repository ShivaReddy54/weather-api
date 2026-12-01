-- ─────────────────────────────────────────────────────────────────────────────
-- Showing Day Planner — Supabase schema
--
-- Run this in the Supabase SQL editor (or via the CLI) before first deploy.
--
-- Notes on the judgment calls:
--  · booked_score / booked_grade / booked_reason snapshot the forecast at
--    booking time — without them "the forecast turned bad" is undetectable.
--  · showing_date is constrained to "today or later, in TORONTO time"
--    (`now() at time zone 'America/Toronto'`), not the database's UTC clock,
--    so booking an evening showing still works after 8 PM Toronto time.
--  · The task has no login, so RLS policies are permissive for the anon role.
--    With auth, these would tighten to per-agent rows (see README).
-- ─────────────────────────────────────────────────────────────────────────────

create extension if not exists pgcrypto;

-- ── Saved showings ───────────────────────────────────────────────────────────

create table if not exists saved_showings (
  id                uuid primary key default gen_random_uuid(),
  property_address  text    not null check (char_length(property_address) between 3 and 200),
  city              text    not null check (city in ('brampton', 'mississauga', 'toronto', 'vaughan', 'oakville', 'milton')),
  showing_date      date    not null check (showing_date >= (now() at time zone 'America/Toronto')::date),
  time_slot         text    not null check (time_slot in ('10-12', '12-14', '14-16', '16-18')),
  agent_name        text    not null check (char_length(agent_name) between 2 and 80),
  booked_score      integer check (booked_score between 0 and 100),
  booked_grade      text    check (booked_grade in ('great', 'good', 'fair', 'poor')),
  booked_reason     text,
  created_at        timestamptz not null default now()
);

create index if not exists saved_showings_date_slot_idx on saved_showings (showing_date, time_slot);

-- ── Weather cache (one row per city) ─────────────────────────────────────────

create table if not exists weather_cache (
  city        text primary key check (city in ('brampton', 'mississauga', 'toronto', 'vaughan', 'oakville', 'milton')),
  forecast    jsonb not null,
  fetched_at  timestamptz not null,
  expires_at  timestamptz not null,
  constraint weather_cache_expiry_order check (expires_at >= fetched_at)
);

-- ── Row Level Security ───────────────────────────────────────────────────────
-- No login in this task → the anon role may read/write both tables. The app
-- uses only the anon key (never the service-role key) and only from its
-- server-side API routes.

alter table saved_showings enable row level security;
alter table weather_cache  enable row level security;

drop policy if exists "showings are readable by anon"   on saved_showings;
drop policy if exists "showings are insertable by anon" on saved_showings;
drop policy if exists "showings are deletable by anon"  on saved_showings;
drop policy if exists "cache is readable by anon"       on weather_cache;
drop policy if exists "cache is writable by anon"       on weather_cache;
drop policy if exists "cache is updatable by anon"      on weather_cache;

create policy "showings are readable by anon"   on saved_showings for select using (true);
create policy "showings are insertable by anon" on saved_showings for insert with check (true);
create policy "showings are deletable by anon"  on saved_showings for delete using (true);

create policy "cache is readable by anon" on weather_cache for select using (true);
create policy "cache is writable by anon" on weather_cache for insert with check (true);
create policy "cache is updatable by anon" on weather_cache for update using (true) with check (true);

-- RLS policies do not grant SQL privileges. Grant anon only the operations
-- used by the app; row access remains governed by the policies above.
grant usage on schema public to anon;
grant select, insert, delete on saved_showings to anon;
grant select, insert, update on weather_cache to anon;
