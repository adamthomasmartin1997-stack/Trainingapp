-- Core: profiles, muscle groups, exercise library, progression rules.
--
-- Access model used by every user table:
--   * owner_id defaults to auth.uid() and RLS allows a row only to its owner.
--   * Seeded global rows have owner_id null and are readable by any signed-in user.
--   * Child rows carry owner_id too, with a composite foreign key (parent_id, owner_id),
--     so a row can never hang off someone else's parent.
--   * The anon role gets no table access at all.

create extension if not exists pgtap with schema extensions;

-- ---------------------------------------------------------------- enums
create type public.weight_unit as enum ('kg', 'lb');
create type public.distance_unit as enum ('km', 'mi');
create type public.equipment as enum (
  'barbell', 'dumbbell', 'cable', 'machine', 'bodyweight', 'kettlebell', 'band', 'other'
);
create type public.load_type as enum (
  'barbell_total', 'per_dumbbell', 'machine_stack', 'bodyweight', 'bodyweight_plus'
);
create type public.measure as enum ('weight_reps', 'reps', 'time');
create type public.muscle_role as enum ('primary', 'secondary');
create type public.rule_type as enum ('double', 'linear', 'rpe', 'percent_tm', 'add_set');

-- ------------------------------------------------------------- helpers
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ------------------------------------------------------------ profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  weight_unit public.weight_unit not null default 'kg',
  distance_unit public.distance_unit not null default 'km',
  plan_tier text not null default 'free' check (plan_tier in ('free', 'pro')),
  entitlements jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- A profile is created for every new auth user.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------- muscle groups
create table public.muscle_groups (
  id text primary key,
  name text not null,
  region text not null check (region in ('upper', 'lower', 'core')),
  sort smallint not null
);

insert into public.muscle_groups (id, name, region, sort) values
  ('chest',       'Chest',        'upper', 10),
  ('chest_upper', 'Upper chest',  'upper', 11),
  ('front_delts', 'Front delts',  'upper', 20),
  ('side_delts',  'Side delts',   'upper', 21),
  ('rear_delts',  'Rear delts',   'upper', 22),
  ('lats',        'Lats',         'upper', 30),
  ('upper_back',  'Upper back',   'upper', 31),
  ('traps',       'Traps',        'upper', 32),
  ('biceps',      'Biceps',       'upper', 40),
  ('triceps',     'Triceps',      'upper', 41),
  ('forearms',    'Forearms',     'upper', 42),
  ('abs',         'Abs',          'core',  50),
  ('obliques',    'Obliques',     'core',  51),
  ('lower_back',  'Lower back',   'core',  52),
  ('glutes',      'Glutes',       'lower', 60),
  ('quads',       'Quads',        'lower', 61),
  ('hamstrings',  'Hamstrings',   'lower', 62),
  ('adductors',   'Adductors',    'lower', 63),
  ('calves',      'Calves',       'lower', 64);

-- ----------------------------------------------------------- exercises
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete cascade default auth.uid(),
  name text not null check (char_length(name) between 1 and 80),
  equipment public.equipment not null,
  load_type public.load_type not null,
  measure public.measure not null default 'weight_reps',
  default_increment_kg numeric(5, 2) check (default_increment_kg > 0),
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);
create unique index exercises_seeded_name on public.exercises (lower(name)) where owner_id is null;
create unique index exercises_owner_name on public.exercises (owner_id, lower(name)) where owner_id is not null;
create trigger exercises_updated_at before update on public.exercises
  for each row execute function public.set_updated_at();

create table public.exercise_muscles (
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  owner_id uuid references auth.users (id) on delete cascade default auth.uid(),
  muscle_group_id text not null references public.muscle_groups (id),
  role public.muscle_role not null,
  primary key (exercise_id, muscle_group_id),
  foreign key (exercise_id, owner_id) references public.exercises (id, owner_id) on delete cascade
);
create index on public.exercise_muscles (owner_id);

create table public.exercise_aliases (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  owner_id uuid references auth.users (id) on delete cascade default auth.uid(),
  -- No composite key here: a user may alias a seeded exercise (checked in RLS).
  alias text not null check (char_length(alias) between 1 and 80)
);
create unique index exercise_aliases_seeded on public.exercise_aliases (lower(alias)) where owner_id is null;
create unique index exercise_aliases_owner on public.exercise_aliases (owner_id, lower(alias)) where owner_id is not null;
create index on public.exercise_aliases (exercise_id);

-- --------------------------------------------------- progression rules
create table public.progression_rules (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete cascade default auth.uid(),
  name text not null check (char_length(name) between 1 and 80),
  rule_type public.rule_type not null,
  params jsonb not null default '{}'::jsonb,
  stall jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);
create index on public.progression_rules (owner_id);
create trigger progression_rules_updated_at before update on public.progression_rules
  for each row execute function public.set_updated_at();

create table public.user_exercise_settings (
  owner_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  progression_rule_id uuid references public.progression_rules (id) on delete set null,
  rep_min smallint check (rep_min > 0),
  rep_max smallint check (rep_max > 0),
  increment_kg numeric(5, 2) check (increment_kg > 0),
  updated_at timestamptz not null default now(),
  primary key (owner_id, exercise_id),
  check (rep_min is null or rep_max is null or rep_min <= rep_max)
);
create trigger user_exercise_settings_updated_at before update on public.user_exercise_settings
  for each row execute function public.set_updated_at();

-- ------------------------------------------------- visibility helpers
-- Run as the caller, so the exists() checks go through RLS: true only for
-- seeded rows and the caller's own.
create function public.can_see_exercise(p_id uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.exercises where id = p_id);
$$;
create function public.can_see_rule(p_id uuid) returns boolean
language sql stable set search_path = '' as $$
  select p_id is null or exists (select 1 from public.progression_rules where id = p_id);
$$;

-- ----------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.muscle_groups enable row level security;
alter table public.exercises enable row level security;
alter table public.exercise_muscles enable row level security;
alter table public.exercise_aliases enable row level security;
alter table public.progression_rules enable row level security;
alter table public.user_exercise_settings enable row level security;

-- profiles: read and edit your own; rows are created by the trigger only.
create policy "own profile: read" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "own profile: update" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
-- Users may change only their own settings, never plan_tier or entitlements.
revoke insert, update, delete on public.profiles from authenticated;
grant update (display_name, weight_unit, distance_unit) on public.profiles to authenticated;

create policy "muscle groups: read" on public.muscle_groups
  for select to authenticated using (true);
revoke insert, update, delete on public.muscle_groups from authenticated;

-- Library tables: seeded rows readable by all, own rows fully editable.
create policy "exercises: read seeded and own" on public.exercises
  for select to authenticated using (owner_id is null or owner_id = (select auth.uid()));
create policy "exercises: insert own" on public.exercises
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "exercises: update own" on public.exercises
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "exercises: delete own" on public.exercises
  for delete to authenticated using (owner_id = (select auth.uid()));

create policy "exercise muscles: read seeded and own" on public.exercise_muscles
  for select to authenticated using (owner_id is null or owner_id = (select auth.uid()));
create policy "exercise muscles: insert own" on public.exercise_muscles
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "exercise muscles: update own" on public.exercise_muscles
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "exercise muscles: delete own" on public.exercise_muscles
  for delete to authenticated using (owner_id = (select auth.uid()));

-- A user may add their own alias to a seeded exercise (e.g. their shorthand name).
create policy "aliases: read seeded and own" on public.exercise_aliases
  for select to authenticated using (owner_id is null or owner_id = (select auth.uid()));
create policy "aliases: insert own" on public.exercise_aliases
  for insert to authenticated with check (owner_id = (select auth.uid()) and public.can_see_exercise(exercise_id));
create policy "aliases: update own" on public.exercise_aliases
  for update to authenticated using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and public.can_see_exercise(exercise_id));
create policy "aliases: delete own" on public.exercise_aliases
  for delete to authenticated using (owner_id = (select auth.uid()));

create policy "rules: read seeded and own" on public.progression_rules
  for select to authenticated using (owner_id is null or owner_id = (select auth.uid()));
create policy "rules: insert own" on public.progression_rules
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "rules: update own" on public.progression_rules
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "rules: delete own" on public.progression_rules
  for delete to authenticated using (owner_id = (select auth.uid()));

create policy "exercise settings: own" on public.user_exercise_settings
  for all to authenticated using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and public.can_see_exercise(exercise_id)
    and public.can_see_rule(progression_rule_id)
  );
