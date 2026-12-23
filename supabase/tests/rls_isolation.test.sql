-- Cross-user isolation: user B must never read or change user A's data.
begin;
select plan(31);

-- Two users; the trigger gives each a profile.
insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@example.test', '{}'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@example.test', '{"display_name":"Bee"}');

select is((select count(*)::int from public.profiles
           where id in ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002')),
  2, 'trigger creates a profile per user');
select is((select display_name from public.profiles where id = 'bbbbbbbb-0000-0000-0000-000000000002'),
  'Bee', 'display_name comes from sign-up metadata');

-- A seeded exercise (owner_id null), as the step 2 seed will add.
insert into public.exercises (id, owner_id, name, equipment, load_type, default_increment_kg)
values ('eeeeeeee-0000-0000-0000-000000000001', null, 'Seeded press', 'dumbbell', 'per_dumbbell', 2);

create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- ---------------------------------------------------------- as user A
select pg_temp.login('aaaaaaaa-0000-0000-0000-000000000001');

insert into public.exercises (id, name, equipment, load_type)
values ('eeeeeeee-0000-0000-0000-00000000000a', 'A curl', 'cable', 'machine_stack');
insert into public.plans (id, name, kind, domain)
values ('11111111-0000-0000-0000-00000000000a', 'A split', 'split', 'gym');
insert into public.plan_days (id, plan_id, day_order, label)
values ('22222222-0000-0000-0000-00000000000a', '11111111-0000-0000-0000-00000000000a', 1, 'Lower');
insert into public.workouts (id, client_id, performed_on, plan_day_id)
values ('33333333-0000-0000-0000-00000000000a', gen_random_uuid(), '2026-12-01',
        '22222222-0000-0000-0000-00000000000a');
insert into public.workout_exercises (id, workout_id, exercise_id, position, next_session_intent)
values ('44444444-0000-0000-0000-00000000000a', '33333333-0000-0000-0000-00000000000a',
        'eeeeeeee-0000-0000-0000-000000000001', 0, '{up_weight}');
insert into public.sets (workout_exercise_id, set_index, load_kg, reps)
values ('44444444-0000-0000-0000-00000000000a', 0, 32, 10);
insert into public.runs (id, performed_on, distance_m, duration_s)
values ('55555555-0000-0000-0000-00000000000a', '2026-12-02', 5000, 1500);

select is((select owner_id from public.workouts where id = '33333333-0000-0000-0000-00000000000a'),
  'aaaaaaaa-0000-0000-0000-000000000001'::uuid, 'owner_id defaults to the signed-in user');
select is((select pace_s_per_km from public.runs where id = '55555555-0000-0000-0000-00000000000a'),
  300, 'pace is generated from distance and duration');
select is((select count(*)::int from public.exercises where owner_id is not null), 1, 'A sees their own custom exercise');

select throws_ok(
  $$ insert into public.workouts (client_id, performed_on, owner_id)
     values (gen_random_uuid(), '2026-12-01', 'bbbbbbbb-0000-0000-0000-000000000002') $$,
  '42501', null, 'A cannot insert a row owned by B');

-- Retried save with the same client_id is rejected, not duplicated.
select throws_ok(
  $$ insert into public.workouts (client_id, performed_on)
     select client_id, performed_on from public.workouts where id = '33333333-0000-0000-0000-00000000000a' $$,
  '23505', null, 'client_id is unique per user');

-- ---------------------------------------------------------- as user B
select pg_temp.login('bbbbbbbb-0000-0000-0000-000000000002');

select is((select count(*)::int from public.profiles), 1, 'B sees only their own profile');
select is((select count(*)::int from public.workouts), 0, 'B sees none of A''s workouts');
select is((select count(*)::int from public.workout_exercises), 0, 'B sees none of A''s workout exercises');
select is((select count(*)::int from public.sets), 0, 'B sees none of A''s sets');
select is((select count(*)::int from public.runs), 0, 'B sees none of A''s runs');
select is((select count(*)::int from public.plans), 0, 'B sees none of A''s plans');
select is((select count(*)::int from public.plan_days), 0, 'B sees none of A''s plan days');
select is((select count(*)::int from public.exercises where owner_id is not null), 0, 'B does not see A''s custom exercise');
select is((select count(*)::int from public.muscle_groups), 19, 'muscle groups are readable');

-- Writes to A's rows affect nothing.
update public.workouts set notes = 'hacked';
delete from public.runs;
update public.exercises set name = 'hacked';
update public.profiles set display_name = 'hacked'
  where id = 'aaaaaaaa-0000-0000-0000-000000000001';

-- Attaching to A's rows fails (the composite owner keys).
select throws_ok(
  $$ insert into public.workout_exercises (workout_id, exercise_id, position)
     values ('33333333-0000-0000-0000-00000000000a', 'eeeeeeee-0000-0000-0000-000000000001', 0) $$,
  '23503', null, 'B cannot add an exercise to A''s workout');
select throws_ok(
  $$ insert into public.sets (workout_exercise_id, set_index, reps)
     values ('44444444-0000-0000-0000-00000000000a', 1, 10) $$,
  '23503', null, 'B cannot add a set to A''s workout exercise');
select throws_ok(
  $$ insert into public.plan_days (plan_id, day_order, label)
     values ('11111111-0000-0000-0000-00000000000a', 2, 'Upper') $$,
  '23503', null, 'B cannot add a day to A''s plan');
select throws_ok(
  $$ insert into public.workouts (client_id, performed_on, plan_day_id)
     values (gen_random_uuid(), '2026-12-03', '22222222-0000-0000-0000-00000000000a') $$,
  '23503', null, 'B cannot link a workout to A''s plan day');

-- B's own workout cannot use A's private exercise.
insert into public.workouts (id, client_id, performed_on)
values ('33333333-0000-0000-0000-00000000000b', gen_random_uuid(), '2026-12-03');
select throws_ok(
  $$ insert into public.workout_exercises (workout_id, exercise_id, position)
     values ('33333333-0000-0000-0000-00000000000b', 'eeeeeeee-0000-0000-0000-00000000000a', 0) $$,
  '42501', null, 'B cannot log A''s custom exercise');
select lives_ok(
  $$ insert into public.workout_exercises (workout_id, exercise_id, position)
     values ('33333333-0000-0000-0000-00000000000b', 'eeeeeeee-0000-0000-0000-000000000001', 0) $$,
  'B can log a seeded exercise');
select lives_ok(
  $$ insert into public.exercise_aliases (exercise_id, alias)
     values ('eeeeeeee-0000-0000-0000-000000000001', 'Incline press') $$,
  'B can add their own alias to a seeded exercise');
select throws_ok(
  $$ insert into public.exercise_muscles (exercise_id, muscle_group_id, role)
     values ('eeeeeeee-0000-0000-0000-000000000001', 'chest', 'primary') $$,
  '23503', null, 'B cannot change muscles of a seeded exercise');

-- Profiles: own settings yes, billing fields no.
select lives_ok($$ update public.profiles set weight_unit = 'lb' $$, 'B can change their units');
select throws_ok($$ update public.profiles set plan_tier = 'pro' $$,
  '42501', null, 'B cannot change their plan tier');
select throws_ok($$ update public.profiles set entitlements = '{"all":true}' $$,
  '42501', null, 'B cannot grant themselves entitlements');

-- ------------------------------------------------- back to A: untouched
select pg_temp.login('aaaaaaaa-0000-0000-0000-000000000001');
select is((select notes from public.workouts where id = '33333333-0000-0000-0000-00000000000a'),
  null, 'A''s workout was not changed by B');
select is((select count(*)::int from public.runs), 1, 'A''s run was not deleted by B');
select is((select display_name from public.profiles), 'a', 'A''s profile was not changed by B');

-- ------------------------------------------------------- anon: nothing
reset role;
set local role anon;
select throws_ok($$ select count(*) from public.exercises $$, '42501', null, 'anon cannot read tables');

select * from finish();
rollback;
