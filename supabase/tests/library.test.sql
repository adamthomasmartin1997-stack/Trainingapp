-- Seeded library, starter split and save_workout.
begin;
select plan(18);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@example.test'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@example.test');

create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

select pg_temp.login('aaaaaaaa-0000-0000-0000-000000000001');

-- Library
select ok((select count(*) from public.exercises where owner_id is null) >= 40, 'library is seeded');
select is((select e.name from public.exercise_aliases a join public.exercises e on e.id = a.exercise_id
           where lower(a.alias) = 'incline bench'), 'DB incline press', 'Incline bench → DB incline press');
select is((select e.name from public.exercise_aliases a join public.exercises e on e.id = a.exercise_id
           where lower(a.alias) = 'lo to hi flyes'), 'Cable fly (low)', 'Lo to Hi flyes → Cable fly (low)');
select is((select load_type::text from public.exercises where name = 'Dumbbell row' and owner_id is null),
  'per_dumbbell', 'dumbbells are per hand');
select is((select count(*)::int from public.exercises e where owner_id is null
           and not exists (select 1 from public.exercise_muscles m where m.exercise_id = e.id and m.role = 'primary')),
  0, 'every seeded exercise has a primary muscle');
select is((select count(*)::int from public.progression_rules where owner_id is null), 2, 'default rules are seeded');

-- Starter split
select lives_ok($$ select public.install_starter_split() $$, 'install the starter split');
select is((select count(*)::int from public.plan_days), 3, 'three split days');
select is((select string_agg(label, ' / ' order by day_order) from public.plan_days),
  'Lower / Upper / Full', 'in rotation order');
select is((select count(*)::int from public.plan_day_exercises pde join public.plan_days d on d.id = pde.plan_day_id
           where d.label = 'Upper'), 12, 'Upper has 12 exercises');
select is((select pr.rule_type::text from public.plan_day_exercises pde
           join public.exercises e on e.id = pde.exercise_id
           join public.progression_rules pr on pr.id = pde.progression_rule_id
           where e.name = 'Deadlift'), 'linear', 'deadlift uses linear progression');
select is(public.install_starter_split(), (select id from public.plans), 'installing again returns the same plan');
select is((select count(*)::int from public.plan_enrollments), 1, 'the split is on the calendar');

-- save_workout
create temporary table payload as
select jsonb_build_object(
  'client_id', 'cccccccc-0000-0000-0000-000000000001',
  'performed_on', '2026-12-01',
  'plan_day_id', (select id from public.plan_days where label = 'Lower'),
  'split_label', 'Lower',
  'exercises', jsonb_build_array(jsonb_build_object(
    'exercise_id', (select id from public.exercises where name = 'Romanian deadlift' and owner_id is null),
    'position', 0, 'raw_text', '60kg 3x12 up weight', 'next_session_intent', jsonb_build_array('up_weight'),
    'sets', jsonb_build_array(
      jsonb_build_object('set_index', 0, 'load_kg', 60, 'reps', 12),
      jsonb_build_object('set_index', 1, 'load_kg', 60, 'reps', 12),
      jsonb_build_object('set_index', 2, 'load_kg', 60, 'reps', 12))))) as p;
grant select on payload to authenticated;

select lives_ok($$ select public.save_workout((select p from payload)) $$, 'save a session');
select lives_ok($$ select public.save_workout((select p from payload)) $$, 'save the same session again (retry)');
select is((select count(*)::int from public.workouts), 1, 'a retry does not duplicate the workout');
select is((select count(*)::int from public.sets), 3, '…or its sets');

-- A second Lower session is numbered 2.
update payload set p = jsonb_set(jsonb_set(p, '{client_id}', '"cccccccc-0000-0000-0000-000000000002"'),
  '{performed_on}', '"2026-12-08"');
select public.save_workout((select p from payload));
select is((select array_agg(split_session_number order by performed_on) from public.workouts),
  '{1,2}'::int[], 'session numbers count per split day');

select * from finish();
rollback;
