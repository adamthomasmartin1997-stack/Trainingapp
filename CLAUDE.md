# CLAUDE.md: Training Log app

Read `BRIEF.md` for the full product brief. This file records the decisions agreed with the owner (Adam) on top of it. Ask before deviating from anything here or marked **Decided** in the brief.

## Product framing
- The core job is **logging and tracking**: turning messy notes-app training logs into a structured app. It is not about performance scores.
- The differentiator is **personalisation**:
  - the owner's own shorthand (`32kg 10 9 7`, `up weight`) works everywhere;
  - progression rules are configurable per exercise;
  - the owner's notes-to-self ("up weight", "up to 4 sets") drive suggestions.
- **No "total kg lifted" headline stat** (owner: meaningless). Home stats should reflect tracking, e.g. "lifts moved up vs last time", sessions done vs planned, run distance. Weekly *hard sets per muscle* stays in analytics.
- Prefer stats that come from the user's own log over generic fitness metrics. Making home stats user-selectable is a candidate personalisation feature.

## Stack (agreed)
| Layer | Choice |
|---|---|
| App | Next.js (App Router) + TypeScript, pnpm |
| Data (now) | **Owner decision (Dec 2026): for now the app is just for the owner, on Netlify only, with no Supabase and no sign-in.** Data is stored on the device (localStorage, `src/lib/data/store.ts`) with a backup file (save/load on the Plans tab). Past history isn't needed. |
| DB / auth (later) | Supabase (Postgres, Auth, RLS, one London project; email 6-digit code sign-in) is kept in the repo, switched off: `supabase/` migrations + pgTAP tests, `src/lib/supabase/`. Switch back when syncing or other users are wanted; a backup file can be imported into it. |
| Data access | Hooks in `src/lib/data/hooks.ts` over the device store, with **TanStack Query** so screens refresh after changes |
| Validation | Zod (forms + progression rule params) |
| Styling | Tailwind v4, design tokens as CSS variables |
| Tests | Vitest (engine, parser), pgTAP (RLS), Playwright smoke (log flow) |
| Hosting | **Netlify** |

## Conventions
- Store weight in **kg** and distance in **metres**; convert only for display (user setting).
- Workouts use a `performed_on` **date** (logged after the session), not a timestamp.
- Dumbbell loads are **per hand** (`load_type = per_dumbbell`).
- Every user table has RLS ("owner only"). Seeded global rows (`owner_id is null`) are readable by any signed-in user.
- Plan definitions are kept separate from user logs, so plans can be shared as templates later.
- The progression engine and notes parser are **pure TypeScript** (`src/engine/`, `src/parser/`), with no I/O, and are unit-tested.

## Schema (summary)
- `profiles`: id = auth user, display_name, weight_unit, distance_unit, plan_tier (default `free`), entitlements json.
- `muscle_groups` (fixed list incl. chest_upper, lats, biceps, triceps, abs).
- `exercises`:
  - owner_id (null = seeded), name, equipment, `load_type` (barbell_total | per_dumbbell | machine_stack | bodyweight | bodyweight_plus), `measure` (weight_reps | reps | time), default_increment_kg, archived_at.
  - Linked tables: `exercise_muscles` (role primary|secondary) and `exercise_aliases` (seeded from the brief's alias list).
- `progression_rules`: owner_id, name, rule_type (double | linear | rpe | percent_tm | add_set), params json, stall json (optional deload modifier).
- `user_exercise_settings`: per-user default rule, rep range and increment override per exercise.
- Rule resolution order: plan_day_exercise rule → user_exercise_settings → double progression default.
- Plans:
  - `plans` (kind split|block, domain gym|run|mixed, notes, length_weeks, visibility, copied_from_plan_id)
  - `plan_weeks` (phase, is_deload)
  - `plan_days` (week_number null = repeats)
  - `plan_day_exercises` (target_sets, rep_min, rep_max, target_rpe, progression_rule_id)
  - `plan_day_runs`
  - `plan_enrollments` (plan on the user's calendar: start/end, schedule_mode rotation|weekday)
- Logs:
  - `workouts`:
    - performed_on, enrollment_id, plan_day_id, split_label, split_session_number, notes, source (manual|shorthand|import);
    - `client_id` is unique, so a retried save can't create a duplicate.
  - `workout_exercises`:
    - position, notes, skipped, raw_text;
    - `next_session_intent[]` (up_weight | up_reps | add_set), intent_note;
    - `suggestion_snapshot` json: what the engine suggested and why; overrides are derived by comparing it with what was logged.
  - `sets`: set_index, load_kg (0 = empty sled, null = bodyweight), reps, duration_s, rpe, rir, set_type (working|drop|warmup), note.
  - `runs`:
    - performed_on, distance_m, duration_s, generated pace_s_per_km, run_type, rpe, avg/max HR, splits json, notes;
    - Strava-ready fields: source, external_id (unique per user+source), polyline (nullable);
    - plan_day_run_id.
- Deferred, as additive tables later: import_batches (step 8), PR cache (step 7), other activities (v2). Nutrition is prototyped (Food tab) but its schema and build step are not decided yet.

## Progression engine
- `suggest(rule, history, prescription) → { load, reps, sets, kind, levelUp, why }`.
- `why` is a plain-English reason, e.g. "You hit 12/12/12 last time → +4 kg, back to 8".
- **Manual intent flags beat the rule.**
- Double progression default:
  - sessions at the top of the range required before adding weight = **1** (configurable);
  - reps climb in steps of 2 (8 → 10 → 12).
- Mixed loads last session (e.g. 32 kg ×12 then 36 kg 2×12) → suggest all sets at the top load.
- The suggestion source is the **last time this exercise was done on the same split day**. Other recent sessions of that exercise are shown for reference. (Prototype choice: confirm with the owner.)

## Look & feel (agreed via prototype)
- Reference: `prototype/app.dc.html`, which is the "Prototype v2 · navy & orange" board on the canvas (private to the owner): https://claude.ai/artifact/BbUpU1tuaEMWWQ74YUrJhg. It replaces the earlier white-and-blue "style C" board.
- **Layout = "Today first"**: the home tab is today's session, not a dashboard.
  - week strip, with marks for gym and runs (filled = done, outline = planned);
  - navy hero card with a striped top edge: the next session, its top targets with ↑ for level-ups, and a big "Log this session" button;
  - stat tiles (lifts moved up, level-ups due, run km), a food card, then "coming up".
- **Logging = one exercise per screen**: last time vs target with the reason; big numeric set inputs; a shorthand line; intent tags; PR badges; a save summary with suggestions for next time.
- **Style = "Kit", navy & orange**, on a white background:
  - surfaces `#FFFFFF`, soft fill `#F3F5F9`, lines `#DDE2EA`, text and navy `#0A1B3D`, muted `#56627A`, faint `#A0A9BA`;
  - **orange `#C2410C`** = primary actions, the selected tab, level-ups;
  - **peach `#FDBA74`** = PRs, runs and highlights on navy (text on it `#3B1405`);
  - **green `#15803D`** = weight went up (History arrows); orange arrow = reps went up;
  - fonts: **Bebas Neue** for headings and numbers, **DM Sans** for body text, with tabular numerals;
  - corners 8–10 px; small square chips; a diagonal orange/navy stripe as the brand mark.
- Tab bar: Today · History · Food · Plans · Progress.
- History shows only an arrow per lift that went up vs the last time it was done (green = heavier, orange = more reps at the same weight), not the intent notes.
- Food: the goal (lean gain / maintain / cut) is set once in a goal sheet and stays until changed. Targets come from the profile: Mifflin-St Jeor maintenance × activity, ± goal offset, ±150 kcal on training vs rest days, protein 2 g/kg (2.2 on a cut), fibre 30 g. They update when a new bodyweight is logged. Or the user picks "I know my calories" and enters a daily number, used as-is (still ±150 on training vs rest days); bodyweight then only sets protein.
- Colours must stay tokens: the prototype tried cobalt, volt, forest, claret and red alternatives.

## Build plan (steps 1–3)
1. **Setup, auth, schema:**
   - Next.js/TS/Tailwind/Vitest scaffold, tokens, theme, tab shell;
   - SQL migrations + RLS + profile-creation trigger + generated types;
   - pgTAP cross-user isolation tests;
   - email OTP sign-in, protected routes;
   - Netlify config.
   - Owner: creates the Supabase project and Netlify site.
2. **Exercise library + logging after the session:**
   - seed exercises, muscles, increments, load types and aliases, plus a screen to create custom exercises;
   - seed the owner's Lower/Upper/Full split as plan data;
   - log screen:
     - pick a split day; inputs open the numeric keypad;
     - last session shown inline, suggestion as placeholder text;
     - intent tags; add/remove/swap an exercise or set;
     - optimistic save, local draft autosave;
   - stretch: line-level shorthand parser with tests per brief pattern.
3. **Progression engine:**
   - pure rule functions (double, linear, RPE, %TM, add-set, stall/deload) + intent override, with Vitest tests built from the sample notes;
   - wired into the log screen (placeholders, why, level-up chips, suggestion snapshot).

## Open questions (product)
- Per-lift rep ranges and increments (prototype assumed 8–12 Lower/Upper, 6–8 Full compounds; DB +2/hand, cables ~4 kg, barbell 2.5 kg, deadlift linear +10 kg).
- App name.
- Football / "other activity" in v1 or v2.
- Food tracking: which build step; food data source (own list vs a food database); whether maintenance should later adjust from the logged weight trend.
- Suggestion source when an exercise appears on several split days (see the engine section).

## Workflow
- Develop on branch `claude/lucid-euler-k111to`. Don't open PRs unless asked.
- The UI prototype lives in `prototype/` for reference only. Keep other scratch work out of the repo unless asked.
- The standalone prototype is `public/prototype.html` (served at `/prototype.html`, no sign-in), built by `node prototype/build-standalone.mjs`. Rebuild it whenever `prototype/app.dc.html` changes.
- Step 1 is built (see README): Next.js 16 app shell, tokens, email-code sign-in, schema + RLS with pgTAP tests. Next.js 16 notes: middleware is now `src/proxy.ts`; read `node_modules/next/dist/docs/` before using unfamiliar APIs (AGENTS.md). Cache Components is off: data loads in the browser through supabase-js.
- Step 2 is built: seeded exercise library (41 exercises, muscles, aliases from the sample) and two global progression rules in migration `20261221000001_library.sql`; `install_starter_split()` copies the Lower/Upper/Full split into the user's plans; `save_workout(jsonb)` saves a session atomically, keyed on client_id, numbering sessions per split day. Log screen at `/log` (one exercise per screen, last time inline as placeholders, shorthand line, intent tags, add/swap/skip/remove, draft kept in localStorage). History arrows, Plans view, exercise library with custom exercises at `/plans/exercises`. Shorthand line parser in `src/parser/`. Step 3 (progression engine) replaces the "last time" placeholders with real suggestions.
- Step 3 is built: progression engine in `src/engine/` (`suggest`, `resolveRule`, `buildPrescription`): double (default), linear, RPE, %TM, add-set, stall → deload, and intent flags that beat the rule, tested against lines from the sample notes. `src/lib/training/suggestions.ts` feeds it the log (same split day first). The log screen shows "Target today" with the reason and a Level up chip, uses the target as placeholders, has "Use target", and saves `suggestion_snapshot`; the save summary shows "Next time"; Today shows targets, ↑ and "Level-ups due". There's no UI yet to choose a rule per exercise (rules come from the plan or `user_exercise_settings`); RPE isn't entered in the log screen yet.
- Starter split defaults (open question, confirm with the owner): accessories 3 × 8–12 double progression; Full-day compounds 6–8; deadlift 3 × 5–8 linear; cable flyes 2 sets each; decline sit-ups 3 × 10, twists 3 × 20.
- On-device storage replaced Supabase for now (owner decision): no env vars, no sign-in, no proxy. The seeded library, rules and starter split ship as `src/lib/data/seed.json` (exported from the migration's seed). The Supabase schema and tests stay in `supabase/` for later; `pnpm test:db` still runs them against the local stack.
- Next (owner request): upload notes so the app gets the owner's weekly schedule, gym split, runs and cardio, linked to days; take the latest weight per lift as the starting point (no older history); run and cardio logging. Waiting on a sample of how the owner writes runs, cardio and the schedule.
