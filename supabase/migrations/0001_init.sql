-- Coach app schema. Paste into Supabase → SQL Editor → Run (or `supabase db push`).

-- One row per user: their whole app state as JSON (levels, sessions, weights, plan, notes, chat).
create table if not exists public.app_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_state enable row level security;

create policy "read own state" on public.app_state
  for select using (auth.uid() = user_id);
create policy "insert own state" on public.app_state
  for insert with check (auth.uid() = user_id);
create policy "update own state" on public.app_state
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- One row per coach call: used for the daily limit and for cost/latency numbers.
-- Only the Edge Function (service role) writes here; users can read their own rows.
create table if not exists public.coach_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  mode text not null,
  model text not null,
  input_tokens int,
  output_tokens int,
  latency_ms int,
  ok boolean not null default true
);

create index if not exists coach_usage_user_time on public.coach_usage (user_id, created_at);

alter table public.coach_usage enable row level security;

create policy "read own usage" on public.coach_usage
  for select using (auth.uid() = user_id);
