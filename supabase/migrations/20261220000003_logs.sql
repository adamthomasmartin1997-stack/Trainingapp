-- Logs: what was actually done. Weights in kg, distances in metres.

create type public.workout_source as enum ('manual', 'shorthand', 'import');
create type public.session_intent as enum ('up_weight', 'up_reps', 'add_set');
create type public.set_type as enum ('working', 'drop', 'warmup');
create type public.run_source as enum ('manual', 'import', 'strava');

create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  -- Made on the device before the first save, so a retried save can't create a duplicate.
  client_id uuid not null,
  -- Logged after the session, so a date, not a timestamp.
  performed_on date not null,
  enrollment_id uuid,
  plan_day_id uuid,
  split_label text,
  split_session_number integer check (split_session_number > 0),
  notes text,
  source public.workout_source not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, client_id),
  unique (id, owner_id),
  foreign key (enrollment_id, owner_id) references public.plan_enrollments (id, owner_id)
    on delete set null (enrollment_id),
  foreign key (plan_day_id, owner_id) references public.plan_days (id, owner_id)
    on delete set null (plan_day_id)
);
create index on public.workouts (owner_id, performed_on desc);
create index on public.workouts (plan_day_id);
create index on public.workouts (enrollment_id);
create trigger workouts_updated_at before update on public.workouts
  for each row execute function public.set_updated_at();

create table public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null,
  owner_id uuid not null default auth.uid(),
  exercise_id uuid not null references public.exercises (id),
  position smallint not null check (position >= 0),
  notes text,
  skipped boolean not null default false,
  -- The shorthand line as typed, e.g. '32kg 10 9 7 up weight'.
  raw_text text,
  next_session_intent public.session_intent[] not null default '{}',
  intent_note text,
  -- What the engine suggested and why; overrides are derived by comparing with the sets.
  suggestion_snapshot jsonb,
  created_at timestamptz not null default now(),
  unique (id, owner_id),
  foreign key (workout_id, owner_id) references public.workouts (id, owner_id) on delete cascade
);
create index on public.workout_exercises (workout_id);
create index on public.workout_exercises (owner_id, exercise_id);

create table public.sets (
  id uuid primary key default gen_random_uuid(),
  workout_exercise_id uuid not null,
  owner_id uuid not null default auth.uid(),
  set_index smallint not null check (set_index >= 0),
  -- 0 = empty sled/bar-less machine, null = bodyweight. Dumbbells are per hand.
  load_kg numeric(6, 2) check (load_kg >= 0),
  reps smallint check (reps >= 0),
  duration_s integer check (duration_s >= 0),
  rpe numeric(3, 1) check (rpe between 1 and 10),
  rir smallint check (rir between 0 and 10),
  set_type public.set_type not null default 'working',
  note text,
  unique (workout_exercise_id, set_index),
  foreign key (workout_exercise_id, owner_id) references public.workout_exercises (id, owner_id)
    on delete cascade
);
create index on public.sets (owner_id);

create table public.runs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  client_id uuid,
  performed_on date not null,
  distance_m integer not null check (distance_m > 0),
  duration_s integer not null check (duration_s > 0),
  pace_s_per_km integer generated always as (round(duration_s * 1000.0 / distance_m)) stored,
  run_type public.run_type not null default 'easy',
  rpe numeric(3, 1) check (rpe between 1 and 10),
  avg_hr smallint check (avg_hr between 30 and 250),
  max_hr smallint check (max_hr between 30 and 250),
  splits jsonb,
  notes text,
  -- Strava-ready: imported runs keep their source id, so re-imports update instead of duplicating.
  source public.run_source not null default 'manual',
  external_id text,
  polyline text,
  plan_day_run_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, client_id),
  unique (owner_id, source, external_id),
  foreign key (plan_day_run_id, owner_id) references public.plan_day_runs (id, owner_id)
    on delete set null (plan_day_run_id)
);
create index on public.runs (owner_id, performed_on desc);
create index on public.runs (plan_day_run_id);
create trigger runs_updated_at before update on public.runs
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------- RLS
alter table public.workouts enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.sets enable row level security;
alter table public.runs enable row level security;

create policy "workouts: own" on public.workouts
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "workout exercises: own" on public.workout_exercises
  for all to authenticated using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and public.can_see_exercise(exercise_id));
create policy "sets: own" on public.sets
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "runs: own" on public.runs
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- ------------------------------------------------------ anon: nothing
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke execute on all functions in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon;
