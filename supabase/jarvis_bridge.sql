-- Two-way Jarvis bridge tables & token-gated RPCs for flow_state.
-- Run this once in your Supabase SQL Editor.

create table if not exists public.jarvis_feeds (
  user_id uuid primary key references auth.users (id) on delete cascade,
  feed_token text not null unique,
  enabled boolean not null default false,
  tasks jsonb not null default '[]'::jsonb,
  habits jsonb not null default '[]'::jsonb,
  habit_logs jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.jarvis_inbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('task', 'habit', 'toggle_task', 'toggle_habit')),
  payload jsonb not null,
  source text not null default 'jarvis',
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists jarvis_inbox_pending_idx
  on public.jarvis_inbox (user_id, created_at)
  where processed_at is null;

alter table public.jarvis_feeds enable row level security;
alter table public.jarvis_inbox enable row level security;

drop policy if exists "Users manage own jarvis feed" on public.jarvis_feeds;
create policy "Users manage own jarvis feed"
  on public.jarvis_feeds
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own jarvis inbox" on public.jarvis_inbox;
create policy "Users manage own jarvis inbox"
  on public.jarvis_inbox
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Enable Realtime notifications for incoming Jarvis tasks/habits
do $$
begin
  alter publication supabase_realtime add table public.jarvis_inbox;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

-- Read-only state projection for Jarvis (bypasses E2EE planner_backups safely,
-- exposing ONLY tasks, habits, and habit_logs when the user enables Jarvis sync).
create or replace function public.get_jarvis_state_by_token(p_token text)
returns table (
  tasks jsonb,
  habits jsonb,
  habit_logs jsonb,
  updated_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select jf.tasks, jf.habits, jf.habit_logs, jf.updated_at
  from public.jarvis_feeds jf
  where jf.feed_token = p_token
    and jf.enabled = true
  limit 1;
$$;

-- Queue an incoming task/habit action from Jarvis into jarvis_inbox.
create or replace function public.enqueue_jarvis_item_by_token(
  p_token text,
  p_kind text,
  p_payload jsonb,
  p_source text default 'jarvis'
)
returns table (
  id uuid,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
begin
  if p_kind not in ('task', 'habit', 'toggle_task', 'toggle_habit') then
    raise exception 'Invalid jarvis inbox kind: %', p_kind;
  end if;

  select jf.user_id
    into v_user_id
  from public.jarvis_feeds jf
  where jf.feed_token = p_token
    and jf.enabled = true
  limit 1;

  if v_user_id is null then
    return;
  end if;

  return query
  insert into public.jarvis_inbox (user_id, kind, payload, source)
  values (
    v_user_id,
    p_kind,
    coalesce(p_payload, '{}'::jsonb),
    coalesce(nullif(trim(p_source), ''), 'jarvis')
  )
  returning jarvis_inbox.id, jarvis_inbox.created_at;
end;
$$;

grant execute on function public.get_jarvis_state_by_token(text) to anon, authenticated;
grant execute on function public.enqueue_jarvis_item_by_token(text, text, jsonb, text) to anon, authenticated;
