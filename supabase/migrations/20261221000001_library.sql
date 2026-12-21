-- Exercise library, default progression rules and the starter Lower / Upper / Full split.
-- Seeded rows have owner_id null: every signed-in user can read them, nobody can edit them.
-- Increments and rep ranges are starting defaults from the sample notes (see CLAUDE.md, open
-- questions); users override them per exercise.

-- ------------------------------------------------------------ exercises
create temporary table seed_exercises (
  name text, equipment public.equipment, load_type public.load_type, measure public.measure,
  inc numeric, primary_m text[], secondary_m text[], aliases text[]
) on commit drop;

insert into seed_exercises values
  -- Lower
  ('Heel-elevated barbell squat', 'barbell', 'barbell_total', 'weight_reps', 5, '{quads}', '{glutes}', '{BB elevated squat,Heel elevated squat,Elevated squat}'),
  ('Barbell back squat', 'barbell', 'barbell_total', 'weight_reps', 2.5, '{quads,glutes}', '{adductors,lower_back}', '{Back squat,Squat,BB squat}'),
  ('Romanian deadlift', 'barbell', 'barbell_total', 'weight_reps', 5, '{hamstrings,glutes}', '{lower_back}', '{RDL,RDLs}'),
  ('Bulgarian split squat', 'dumbbell', 'per_dumbbell', 'weight_reps', 2, '{quads,glutes}', '{adductors}', '{Bulgarian,Bulgarians,Split squat}'),
  ('Lying leg curl', 'machine', 'machine_stack', 'weight_reps', 4, '{hamstrings}', '{}', '{Leg curl,Leg curls,Lying leg curls}'),
  ('Leg extension', 'machine', 'machine_stack', 'weight_reps', 4, '{quads}', '{}', '{Leg ext,Leg extensions}'),
  ('Leg press', 'machine', 'machine_stack', 'weight_reps', 10, '{quads,glutes}', '{adductors}', '{}'),
  ('Hack squat', 'machine', 'machine_stack', 'weight_reps', 5, '{quads}', '{glutes}', '{}'),
  ('Hip thrust', 'barbell', 'barbell_total', 'weight_reps', 5, '{glutes}', '{hamstrings}', '{Hip thrusts}'),
  ('Calf raise', 'dumbbell', 'per_dumbbell', 'weight_reps', 2, '{calves}', '{}', '{Calf raises,Calves}'),
  ('Deadlift', 'barbell', 'barbell_total', 'weight_reps', 10, '{hamstrings,glutes,lower_back}', '{quads,traps,upper_back,forearms}', '{Deadlifts,DL}'),
  -- Upper: push
  ('DB incline press', 'dumbbell', 'per_dumbbell', 'weight_reps', 2, '{chest_upper}', '{chest,front_delts,triceps}', '{Incline press,Incline bench,Incline DB press,Incline dumbbell press}'),
  ('Barbell bench press', 'barbell', 'barbell_total', 'weight_reps', 2.5, '{chest}', '{front_delts,triceps}', '{Bench,Bench press,BB bench}'),
  ('DB shoulder press', 'dumbbell', 'per_dumbbell', 'weight_reps', 2, '{front_delts}', '{side_delts,triceps}', '{Shoulder press,Db shoulder,DB shoulders,Dumbbell shoulder press}'),
  ('Overhead press', 'barbell', 'barbell_total', 'weight_reps', 2.5, '{front_delts}', '{side_delts,triceps}', '{OHP,Military press}'),
  ('Cable fly (high)', 'cable', 'machine_stack', 'weight_reps', 2.5, '{chest}', '{front_delts}', '{Cable fly hi,High cable fly,Hi to lo flyes}'),
  ('Cable fly (mid)', 'cable', 'machine_stack', 'weight_reps', 2.5, '{chest}', '{front_delts}', '{Cable fly mid,Mid cable fly}'),
  ('Cable fly (low)', 'cable', 'machine_stack', 'weight_reps', 2.5, '{chest_upper}', '{front_delts}', '{Cable fly lo,Low cable fly,Lo to Hi flyes,Lo to hi fly,Low to high fly}'),
  ('Chest dip', 'bodyweight', 'bodyweight_plus', 'weight_reps', 2.5, '{chest}', '{triceps,front_delts}', '{Dips}'),
  ('Lateral raise', 'dumbbell', 'per_dumbbell', 'weight_reps', 2, '{side_delts}', '{}', '{Lateral raises,Laterals,Side raises}'),
  ('Tricep pushdown', 'cable', 'machine_stack', 'weight_reps', 4, '{triceps}', '{}', '{Tricep pushdowns,Pushdowns,Triceps pushdown}'),
  ('Overhead tricep extension', 'cable', 'machine_stack', 'weight_reps', 4, '{triceps}', '{}', '{Tricep overhead extension,Overhead extension,Tricep extension}'),
  -- Upper: pull
  ('Dumbbell row', 'dumbbell', 'per_dumbbell', 'weight_reps', 2, '{lats,upper_back}', '{biceps,rear_delts}', '{Db row,DB rows,One arm row}'),
  ('Barbell row', 'barbell', 'barbell_total', 'weight_reps', 2.5, '{upper_back,lats}', '{biceps,rear_delts}', '{BB row,Bent over row}'),
  ('Cable row', 'cable', 'machine_stack', 'weight_reps', 5, '{upper_back,lats}', '{biceps,rear_delts}', '{Seated cable row,Seated row,Cable rows}'),
  ('Lat pulldown', 'cable', 'machine_stack', 'weight_reps', 5, '{lats}', '{biceps,upper_back}', '{Lat pulldowns,Weighted lat pulldowns,Pulldown,Pulldowns}'),
  ('Pull-up', 'bodyweight', 'bodyweight_plus', 'weight_reps', 2.5, '{lats}', '{biceps,upper_back}', '{Pull ups,Pullups,Pull up}'),
  ('Chin-up', 'bodyweight', 'bodyweight_plus', 'weight_reps', 2.5, '{lats,biceps}', '{upper_back}', '{Chin ups,Chinups}'),
  ('Face pull', 'cable', 'machine_stack', 'weight_reps', 4, '{rear_delts}', '{upper_back,traps}', '{Face pulls}'),
  ('Rotator cuff raise', 'dumbbell', 'per_dumbbell', 'weight_reps', 2, '{rear_delts}', '{side_delts}', '{Rotator cuff raises,Rotator cuff}'),
  ('Shrug', 'dumbbell', 'per_dumbbell', 'weight_reps', 2, '{traps}', '{forearms}', '{Shrugs}'),
  -- Arms
  ('Barbell curl', 'barbell', 'barbell_total', 'weight_reps', 2.5, '{biceps}', '{forearms}', '{Bb bar curl,BB curl,Bar curl,EZ bar curl}'),
  ('Dumbbell curl', 'dumbbell', 'per_dumbbell', 'weight_reps', 2, '{biceps}', '{forearms}', '{Db curl,Db curls,DB bicep curl}'),
  ('Incline dumbbell curl', 'dumbbell', 'per_dumbbell', 'weight_reps', 2, '{biceps}', '{}', '{Incline curl,Incline curls}'),
  ('Cable curl', 'cable', 'machine_stack', 'weight_reps', 4, '{biceps}', '{forearms}', '{Cable curls}'),
  ('Rope hammer curl', 'cable', 'machine_stack', 'weight_reps', 4, '{biceps}', '{forearms}', '{Rope hammer,Rope hammers,Hammer curl}'),
  -- Core
  ('Plank', 'bodyweight', 'bodyweight', 'time', null, '{abs}', '{obliques}', '{Planks}'),
  ('Decline sit-up', 'bodyweight', 'bodyweight_plus', 'weight_reps', 2.5, '{abs}', '{}', '{Decline sit ups,Decline situps,Sit ups}'),
  ('Decline twist', 'bodyweight', 'bodyweight_plus', 'weight_reps', 2.5, '{obliques}', '{abs}', '{Decline twists,Russian twists}'),
  ('Hanging leg raise', 'bodyweight', 'bodyweight', 'reps', null, '{abs}', '{}', '{Hanging leg raises,Leg raises}'),
  ('Cable crunch', 'cable', 'machine_stack', 'weight_reps', 4, '{abs}', '{}', '{Cable crunches}');

insert into public.exercises (owner_id, name, equipment, load_type, measure, default_increment_kg)
select null, name, equipment, load_type, measure, inc from seed_exercises;

insert into public.exercise_muscles (exercise_id, owner_id, muscle_group_id, role)
select e.id, null::uuid, m, 'primary'::public.muscle_role from seed_exercises s
join public.exercises e on e.owner_id is null and e.name = s.name, unnest(s.primary_m) m
union all
select e.id, null::uuid, m, 'secondary'::public.muscle_role from seed_exercises s
join public.exercises e on e.owner_id is null and e.name = s.name, unnest(s.secondary_m) m;

insert into public.exercise_aliases (exercise_id, owner_id, alias)
select e.id, null::uuid, a from seed_exercises s
join public.exercises e on e.owner_id is null and e.name = s.name, unnest(s.aliases) a;

-- -------------------------------------------------- progression rules
-- Fixed ids so the app and the starter split can refer to them.
insert into public.progression_rules (id, owner_id, name, rule_type, params) values
  ('00000000-0000-4000-8000-000000000001', null, 'Double progression', 'double',
   '{"sessions_at_top": 1, "rep_step": 2}'),
  ('00000000-0000-4000-8000-000000000002', null, 'Linear (add weight every session)', 'linear',
   '{}');

-- ------------------------------------------------------- starter split
-- Copies the owner's Lower / Upper / Full split into the caller's plans and puts it on
-- their calendar from today. Runs as the caller, so RLS applies to every insert.
-- Calling it again returns the copy already made.
create function public.install_starter_split() returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_plan uuid;
  v_day uuid;
  v_double constant uuid := '00000000-0000-4000-8000-000000000001';
  v_linear constant uuid := '00000000-0000-4000-8000-000000000002';
  d record;
  x record;
begin
  if auth.uid() is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;

  select id into v_plan from public.plans
  where owner_id = auth.uid() and name = 'Lower / Upper / Full' and archived_at is null
  limit 1;
  if v_plan is not null then
    return v_plan;
  end if;

  insert into public.plans (name, kind, domain, notes)
  values ('Lower / Upper / Full', 'split', 'gym',
          'Accessories 8–12 reps: reps climb 8 → 10 → 12, then the weight goes up. Full day: compounds in a 6–8 rep range.')
  returning id into v_plan;

  for d in
    select * from (values (1, 'Lower'), (2, 'Upper'), (3, 'Full')) as t(day_order, label)
  loop
    insert into public.plan_days (plan_id, day_order, label)
    values (v_plan, d.day_order, d.label)
    returning id into v_day;

    for x in
      select s.*, row_number() over () - 1 as pos
      from (values
        ('Lower', 'Heel-elevated barbell squat', 3, 8, 12, 'double'),
        ('Lower', 'Romanian deadlift', 3, 8, 12, 'double'),
        ('Lower', 'Bulgarian split squat', 3, 8, 12, 'double'),
        ('Lower', 'Lying leg curl', 3, 8, 12, 'double'),
        ('Lower', 'Plank', 3, null, null, null),
        ('Upper', 'Rotator cuff raise', 3, 8, 12, 'double'),
        ('Upper', 'Dumbbell row', 3, 8, 12, 'double'),
        ('Upper', 'DB incline press', 3, 8, 12, 'double'),
        ('Upper', 'DB shoulder press', 3, 8, 12, 'double'),
        ('Upper', 'Cable fly (high)', 2, 8, 12, 'double'),
        ('Upper', 'Cable fly (mid)', 2, 8, 12, 'double'),
        ('Upper', 'Cable fly (low)', 2, 8, 12, 'double'),
        ('Upper', 'Lateral raise', 3, 8, 12, 'double'),
        ('Upper', 'Lat pulldown', 3, 8, 12, 'double'),
        ('Upper', 'Face pull', 3, 8, 12, 'double'),
        ('Upper', 'Barbell curl', 3, 8, 12, 'double'),
        ('Upper', 'Overhead tricep extension', 3, 8, 12, 'double'),
        ('Full', 'Deadlift', 3, 5, 8, 'linear'),
        ('Full', 'Pull-up', 2, 6, 8, 'double'),
        ('Full', 'DB incline press', 3, 6, 8, 'double'),
        ('Full', 'DB shoulder press', 3, 6, 8, 'double'),
        ('Full', 'Cable row', 3, 8, 12, 'double'),
        ('Full', 'Tricep pushdown', 3, 8, 12, 'double'),
        ('Full', 'Cable curl', 3, 8, 12, 'double'),
        ('Full', 'Decline sit-up', 3, 10, 10, null),
        ('Full', 'Decline twist', 3, 20, 20, null)
      ) as s(label, exercise, sets, rmin, rmax, rule)
      where s.label = d.label
    loop
      insert into public.plan_day_exercises
        (plan_day_id, exercise_id, position, target_sets, rep_min, rep_max, progression_rule_id)
      select v_day, e.id, x.pos, x.sets, x.rmin, x.rmax,
             case x.rule when 'double' then v_double when 'linear' then v_linear end
      from public.exercises e
      where e.owner_id is null and e.name = x.exercise;
    end loop;
  end loop;

  insert into public.plan_enrollments (plan_id, start_date, schedule_mode)
  values (v_plan, (now() at time zone 'Europe/London')::date, 'rotation');

  return v_plan;
end;
$$;

-- ---------------------------------------------------------- save workout
-- Saves a whole session in one transaction. Keyed on client_id, so a retried save
-- replaces the same workout instead of adding another. Runs as the caller (RLS applies).
create function public.save_workout(p jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
  v_day uuid := nullif(p ->> 'plan_day_id', '')::uuid;
  v_number integer;
  v_we uuid;
  ex jsonb;
  st jsonb;
begin
  if auth.uid() is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;

  select id, split_session_number into v_id, v_number from public.workouts
  where owner_id = auth.uid() and client_id = (p ->> 'client_id')::uuid;

  -- Session number counts per split day ("Upper, session 7").
  if v_id is null and v_day is not null then
    select coalesce(max(split_session_number), 0) + 1 into v_number
    from public.workouts where owner_id = auth.uid() and plan_day_id = v_day;
  end if;

  insert into public.workouts
    (client_id, performed_on, plan_day_id, enrollment_id, split_label, split_session_number, notes, source)
  values (
    (p ->> 'client_id')::uuid,
    (p ->> 'performed_on')::date,
    v_day,
    nullif(p ->> 'enrollment_id', '')::uuid,
    p ->> 'split_label',
    v_number,
    nullif(p ->> 'notes', ''),
    coalesce(p ->> 'source', 'manual')::public.workout_source
  )
  on conflict (owner_id, client_id) do update set
    performed_on = excluded.performed_on,
    plan_day_id = excluded.plan_day_id,
    enrollment_id = excluded.enrollment_id,
    split_label = excluded.split_label,
    notes = excluded.notes,
    source = excluded.source
  returning id into v_id;

  delete from public.workout_exercises where workout_id = v_id;

  for ex in select * from jsonb_array_elements(coalesce(p -> 'exercises', '[]'::jsonb))
  loop
    insert into public.workout_exercises
      (workout_id, exercise_id, position, notes, skipped, raw_text,
       next_session_intent, intent_note, suggestion_snapshot)
    values (
      v_id,
      (ex ->> 'exercise_id')::uuid,
      (ex ->> 'position')::smallint,
      nullif(ex ->> 'notes', ''),
      coalesce((ex ->> 'skipped')::boolean, false),
      nullif(ex ->> 'raw_text', ''),
      coalesce(
        (select array_agg(i::public.session_intent)
         from jsonb_array_elements_text(ex -> 'next_session_intent') i),
        '{}'),
      nullif(ex ->> 'intent_note', ''),
      ex -> 'suggestion_snapshot'
    )
    returning id into v_we;

    for st in select * from jsonb_array_elements(coalesce(ex -> 'sets', '[]'::jsonb))
    loop
      insert into public.sets
        (workout_exercise_id, set_index, load_kg, reps, duration_s, rpe, rir, set_type, note)
      values (
        v_we,
        (st ->> 'set_index')::smallint,
        (st ->> 'load_kg')::numeric,
        (st ->> 'reps')::smallint,
        (st ->> 'duration_s')::integer,
        (st ->> 'rpe')::numeric,
        (st ->> 'rir')::smallint,
        coalesce(st ->> 'set_type', 'working')::public.set_type,
        nullif(st ->> 'note', '')
      );
    end loop;
  end loop;

  return v_id;
end;
$$;

revoke execute on function public.install_starter_split() from anon, public;
revoke execute on function public.save_workout(jsonb) from anon, public;
grant execute on function public.install_starter_split() to authenticated;
grant execute on function public.save_workout(jsonb) to authenticated;
