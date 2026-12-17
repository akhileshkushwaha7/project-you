-- ════════════════════════════════════════════════════════════════════
--  Project You — Supabase schema
--  Run in Supabase → SQL Editor (safe to re-run).
--
--  Design notes
--  • Local-first: the client owns ids (uuid / deterministic text ids),
--    so every table uses (user_id, id) as the primary key.
--  • updated_at  = client edit time, used for last-write-wins merges.
--  • server_updated_at = set by trigger, used for incremental pulls
--    (immune to device clock skew).
--  • deleted = tombstone so deletions propagate to every device.
--  • Row Level Security: each user only ever sees their own rows.
-- ════════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";

-- ── shared trigger: stamp server time on every write ───────────────
create or replace function public.touch_server_updated_at()
returns trigger language plpgsql as $$
begin
  new.server_updated_at := now();
  return new;
end $$;

-- ── categories ─────────────────────────────────────────────────────
create table if not exists public.categories (
  user_id           uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  id                text        not null,
  name              text        not null,
  color             text        not null default '#c9a86a',
  "order"           int         not null default 0,
  deleted           boolean     not null default false,
  updated_at        timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ── tasks (one-off + recurring, also calendar events) ──────────────
create table if not exists public.tasks (
  user_id           uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  id                text        not null,
  title             text        not null,
  category_id       text,
  tags              text[]      not null default '{}',
  date              date,
  time              text,                                   -- "HH:MM"
  period            text        not null default 'morning' check (period in ('morning','afternoon','evening')),
  priority          text        not null default 'medium'  check (priority in ('low','medium','high')),
  recurrence        text        not null default 'none'    check (recurrence in ('none','daily','weekdays','weekly','monthly')),
  done              boolean     not null default false,      -- one-off completion
  completed_dates   date[]      not null default '{}',       -- recurring completions
  skipped_dates     date[]      not null default '{}',       -- recurring occurrences moved / skipped
  is_event          boolean     not null default false,
  notes             text        not null default '',
  goal_id           text,
  deleted           boolean     not null default false,
  updated_at        timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists tasks_user_date_idx on public.tasks (user_id, date);

-- ── habits ─────────────────────────────────────────────────────────
create table if not exists public.habits (
  user_id           uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  id                text        not null,
  name              text        not null,
  icon              text        not null default '✨',
  color             text        not null default '#c9a86a',
  days              int[]       not null default '{}',       -- 0=Sun..6=Sat, empty = daily
  archived          boolean     not null default false,
  "order"           int         not null default 0,
  category_id       text,
  deleted           boolean     not null default false,
  updated_at        timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ── habit_logs (id = "<habitId>_<yyyy-mm-dd>") ─────────────────────
create table if not exists public.habit_logs (
  user_id           uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  id                text        not null,
  habit_id          text        not null,
  date              date        not null,
  done              boolean     not null default true,
  deleted           boolean     not null default false,
  updated_at        timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists habit_logs_user_date_idx on public.habit_logs (user_id, date);

-- ── goals ──────────────────────────────────────────────────────────
create table if not exists public.goals (
  user_id           uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  id                text        not null,
  title             text        not null,
  category          text        not null check (category in ('health','travel','career','money','personal')),
  year              int         not null default extract(year from now()),
  mode              text        not null default 'manual' check (mode in ('manual','habit','subtasks')),
  current           numeric     not null default 0,
  target            numeric     not null default 1,
  unit              text        not null default '',
  deadline          date,
  habit_id          text,
  subtasks          jsonb       not null default '[]',       -- [{id,title,done}]
  icon              text        not null default '🎯',
  deleted           boolean     not null default false,
  updated_at        timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ── notes ──────────────────────────────────────────────────────────
create table if not exists public.notes (
  user_id           uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  id                text        not null,
  title             text        not null default '',
  body              text        not null default '',
  date              date,
  goal_id           text,
  task_id           text,
  pinned            boolean     not null default false,
  created_at        timestamptz not null default now(),
  deleted           boolean     not null default false,
  updated_at        timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ── energy_logs (id = "<yyyy-mm-dd>") ──────────────────────────────
create table if not exists public.energy_logs (
  user_id           uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  id                text        not null,
  date              date        not null,
  value             int         not null check (value between 0 and 100),
  deleted           boolean     not null default false,
  updated_at        timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ── triggers, RLS, realtime, pull indexes (applied to every table) ──
do $$
declare t text;
begin
  foreach t in array array['categories','tasks','habits','habit_logs','goals','notes','energy_logs'] loop
    execute format('drop trigger if exists %I_touch on public.%I', t, t);
    execute format('create trigger %I_touch before insert or update on public.%I
                    for each row execute function public.touch_server_updated_at()', t, t);

    execute format('create index if not exists %I_pull_idx on public.%I (user_id, server_updated_at)', t, t);

    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all
                    using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);

    -- live updates across devices
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
