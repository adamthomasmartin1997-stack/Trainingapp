-- Plans: definitions only (kept apart from logs so they can be shared as templates later).

create type public.plan_kind as enum ('split', 'block');
create type public.plan_domain as enum ('gym', 'run', 'mixed');
create type public.plan_visibility as enum ('private', 'link', 'public');
create type public.schedule_mode as enum ('rotation', 'weekday');
create type public.run_type as enum (
  'easy', 'recovery', 'tempo', 'intervals', 'long', 'race', 'parkrun', 'other'
);

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name text not null check (char_length(name) between 1 and 80),
  kind public.plan_kind not null,
  domain public.plan_domain not null,
  notes text,
  length_weeks smallint check (length_weeks > 0),
  -- Only 'private' has any effect for now; sharing comes later.
  visibility public.plan_visibility not null default 'private',
  copied_from_plan_id uuid references public.plans (id) on delete set null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);
create index on public.plans (owner_id);
create trigger plans_updated_at before update on public.plans
  for each row execute function public.set_updated_at();

create table public.plan_weeks (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null,
  owner_id uuid not null default auth.uid(),
  week_number smallint not null check (week_number > 0),
  phase text,
  is_deload boolean not null default false,
  notes text,
  unique (plan_id, week_number),
  foreign key (plan_id, owner_id) references public.plans (id, owner_id) on delete cascade
);
create index on public.plan_weeks (owner_id);

create table public.plan_days (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null,
  owner_id uuid not null default auth.uid(),
  -- null = this day repeats every week (a base split); a number = that week of a block.
  week_number smallint check (week_number > 0),
  -- Order in the rotation (Lower = 1, Upper = 2, Full = 3).
  day_order smallint not null check (day_order > 0),
  label text not null check (char_length(label) between 1 and 40),
  -- 1 = Monday ... 7 = Sunday, used when the enrollment schedules by weekday.
  weekday smallint check (weekday between 1 and 7),
  notes text,
  unique (id, owner_id),
  foreign key (plan_id, owner_id) references public.plans (id, owner_id) on delete cascade
);
create index on public.plan_days (plan_id);
create index on public.plan_days (owner_id);

create table public.plan_day_exercises (
  id uuid primary key default gen_random_uuid(),
  plan_day_id uuid not null,
  owner_id uuid not null default auth.uid(),
  exercise_id uuid not null references public.exercises (id),
  position smallint not null check (position >= 0),
  target_sets smallint check (target_sets > 0),
  rep_min smallint check (rep_min > 0),
  rep_max smallint check (rep_max > 0),
  target_rpe numeric(3, 1) check (target_rpe between 1 and 10),
  progression_rule_id uuid references public.progression_rules (id) on delete set null,
  notes text,
  check (rep_min is null or rep_max is null or rep_min <= rep_max),
  foreign key (plan_day_id, owner_id) references public.plan_days (id, owner_id) on delete cascade
);
create index on public.plan_day_exercises (plan_day_id);
create index on public.plan_day_exercises (owner_id);
create index on public.plan_day_exercises (exercise_id);

create table public.plan_day_runs (
  id uuid primary key default gen_random_uuid(),
  plan_day_id uuid not null,
  owner_id uuid not null default auth.uid(),
  position smallint not null default 0 check (position >= 0),
  run_type public.run_type not null,
  target_distance_m integer check (target_distance_m > 0),
  target_duration_s integer check (target_duration_s > 0),
  target_pace_s_per_km integer check (target_pace_s_per_km > 0),
  description text,
  unique (id, owner_id),
  foreign key (plan_day_id, owner_id) references public.plan_days (id, owner_id) on delete cascade
);
create index on public.plan_day_runs (plan_day_id);
create index on public.plan_day_runs (owner_id);

-- A plan placed on the user's calendar.
create table public.plan_enrollments (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null,
  owner_id uuid not null default auth.uid(),
  start_date date not null,
  end_date date,
  schedule_mode public.schedule_mode not null default 'rotation',
  created_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date),
  unique (id, owner_id),
  foreign key (plan_id, owner_id) references public.plans (id, owner_id) on delete cascade
);
create index on public.plan_enrollments (owner_id);
create index on public.plan_enrollments (plan_id);

-- ----------------------------------------------------------------- RLS
alter table public.plans enable row level security;
alter table public.plan_weeks enable row level security;
alter table public.plan_days enable row level security;
alter table public.plan_day_exercises enable row level security;
alter table public.plan_day_runs enable row level security;
alter table public.plan_enrollments enable row level security;

create policy "plans: own" on public.plans
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "plan weeks: own" on public.plan_weeks
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "plan days: own" on public.plan_days
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "plan day exercises: own" on public.plan_day_exercises
  for all to authenticated using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and public.can_see_exercise(exercise_id)
    and public.can_see_rule(progression_rule_id)
  );
create policy "plan day runs: own" on public.plan_day_runs
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "plan enrollments: own" on public.plan_enrollments
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
