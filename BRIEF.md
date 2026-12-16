# Project Brief: Training Log & Programming App

> Brief for Claude Code. Read this in full before planning. Ask the owner (Adam) before deviating from any decision marked **Decided**.

## 1. What we're building

A phone-first web app (PWA) for logging gym lifts and runs in one place. On top of the logging sits a programming layer: custom plans and configurable progression rules that tell you when to increase weight. You log on your phone at the gym. The laptop version shows the same data with more detail and analytics.

**Problem it solves:** training data is currently spread across several notes apps, and progression decisions ("when do I add weight?") are made by hand from scattered notes.

**Users:** the owner first, then friends, with a view to selling it later. So it needs proper auth and per-user data from day one, but v1 should stay simple.

## 2. Decisions (all **Decided** unless noted)

| Area | Decision |
|---|---|
| Platform | PWA, mobile-first, installable to home screen. Responsive desktop layout with richer analytics. |
| Accounts | Multi-user with auth (email + Google sign-in is fine). Each user's data is isolated. |
| Data | Cloud database is the source of truth. Phone and laptop stay in sync. |
| Offline | Nice-to-have: save draft logs locally and sync later. Not a live tracker, so full offline mode isn't required for v1. |
| Logging model | **Log after the session, not live tracking.** Typed numbers, no rest timer. |
| Stack | Claude Code's choice. Suggested: Next.js (App Router) + TypeScript + Supabase (Postgres, Auth, Row Level Security) + Tailwind, deployed on Vercel or Netlify (owner already uses Netlify). Justify the choice briefly in the plan. |
| Run input | Manual entry in v1. Strava import in v2: design the run model so Strava activities map onto it cleanly. |
| Nutrition | **Not in v1.** Shape the data model and navigation so it can be added in v2 without a rewrite. |

## 3. V1 scope

### 3.1 Lift logging
- Log a workout: exercises, then sets of weight × reps, with optional RPE/RIR and notes.
- Exercise library: seeded common exercises plus user-created custom ones. Each exercise is tagged with primary and secondary muscle groups (needed for volume analytics) and has an equipment type and a weight increment (e.g. 2.5 kg barbell, 2 kg dumbbell, machine-specific).
- **This is a log, not a live workout tracker (Decided).** The owner enters the session after (or at the end of) the workout. No live session mode, no rest timer, no set-by-set flow.
- **Log screen requirements:**
  - Pick the split day (or the "Today" suggestion). Its exercises load as a form with one row per set.
  - **Typed numbers** via the numeric keypad for weight and reps (Decided). Tab/next moves to the next field.
  - Show **last session's sets inline** next to each exercise as a reference, plus the progression rule's **suggested** weight/reps as placeholder text (not pre-filled values).
  - Shorthand entry is a nice-to-have: a free-text field per exercise that accepts the owner's notes format (`32kg 10 9 7`, `85kg 3x8 up weight`) using the importer's parser, since that's how he already writes.
  - Quick-tap intent tags per exercise: "up weight", "up reps", "add set".
  - Add, remove or swap exercises for this session without editing the plan.
  - Offline support is nice-to-have, not essential: save drafts locally so nothing is lost on bad signal.

### 3.2 Run logging
- Manual entry: date, distance, duration, auto-calculated pace, run type (easy, tempo, intervals, long run, race, parkrun, etc.), optional RPE, HR, notes, and a splits field.
- Model it to accept Strava fields later (external ID, source, polyline nullable).

### 3.3 Programming layer: plans
Plans are **stacked**:
- **Base split**: a repeating weekly template, e.g. Lower / Upper / Full, where each day has its exercises, target sets and rep ranges, and progression rule.
- **Time-boxed blocks** layered on top or running in parallel: e.g. a 6-week hypertrophy block, or a 12-week half-marathon run plan alongside the gym split. Blocks have phases/weeks, optional deload weeks, start and end dates.
- The "Today" view resolves everything active today into one agenda: the gym day from the split or block, plus the run session from any active run plan.
- Users can create, edit and duplicate plans. Plans should be **shareable as templates** in future (see §5), so keep plan definitions separate from user logs.

### 3.4 Progression engine (core feature)
**Must be configurable per exercise (or per exercise within a plan).** The owner uses double progression, but other users will want other rules. Build it as a pluggable rule system: a rule type plus parameters, evaluated against recent history to output a suggestion for next time.

Rule types for v1:
1. **Double progression (owner's default).** Parameters: sets, rep range (min to max), increment, and optionally how many sessions must hit the top of the range. When all sets reach the top of the range, add the increment and reset to the bottom.
2. **Linear progression.** Add X kg every session or week if all prescribed reps were completed.
3. **RPE/RIR-based.** Add weight when the logged RPE is below target by a set margin.
4. **Percentage of e1RM / training max.** For block-style programmes.
5. **Deload / stall handling** (can be combined with any rule above): after N failed sessions, reduce by X%.
6. **Add-a-set (volume progression).** Increase sets up to a cap (e.g. 3 → 4) before adding weight. The owner's notes use this ("up to 4 sets").

The engine must also accept the owner's **manual intent flags** ("up weight", "up reps", "add a set") as an override that beats the rule's own suggestion for next session. Quick-tap these on the logging screen, since this is how he currently drives progression.

Requirements:
- Every suggestion shows **why** in plain English, e.g. "You hit 12/12/12 last two sessions → +2.5 kg".
- The user can always override. Overrides are logged.
- Implement the rules as pure functions with unit tests. This is the logic that matters most.

### 3.5 Laptop / desktop analytics
- **Strength progress:** e1RM and top set over time per lift, plus total volume.
- **Weekly volume per muscle group:** hard sets per muscle per week. The owner especially cares about upper chest, arms, abs and lats.
- **Running trends:** weekly distance, pace trends, long-run progression, and progress toward a target race if one is set.
- **PRs & history:** automatic PR detection (rep PRs, e1RM, run distance PBs, 5k/10k/HM), plus a searchable, filterable history log.

### 3.6 Import of existing data
The owner's history is in notes apps as unstructured text. A real sample is in **`notes-import-sample.txt`** (Oct–Dec 2026, three split days). Use it as the test fixture: the importer must parse all of it, with only the genuinely ambiguous lines flagged for review.

**Flow:** paste text, choose which split day it belongs to (Lower / Upper / Full), see a parsed preview with every uncertain field highlighted, fix anything wrong, then confirm. Paste one split block at a time. A sample block can hold more than one split, so a block header like "Upper 6-8 rep range compounded" or a new run of "Day 6…Day 1" signals a new split.

**Format observed in the sample (parser must handle all of these):**

| Pattern | Example | Meaning |
|---|---|---|
| Session header | `Day 6 01/12`, `Day 2` then `29/10` on next line, `Day 3` (no date), `Day 16/11` (no number) | Session number within that split + date DD/MM. **No year**: infer from order (newest first) and import date. Missing date → flag for review, interpolate between neighbours as a suggestion. |
| Order | Newest session first | Reverse before saving. |
| Uniform sets | `85kg 3x8` | 3 sets × 8 reps @ 85 kg |
| Per-set reps | `32kg 10 9 7`, `26kg 12 10 10` | 3 sets with those reps |
| Reps only, no set count | `8kg x12` | Assume 3 sets (default from that exercise's other sessions), flag |
| Mixed weights in one line | `32kg 12 36kg 2x12` | 1×12 @ 32 kg, then 2×12 @ 36 kg |
| Bodyweight | `Pull ups 8 7` | 2 sets, bodyweight; allow added load later |
| Timed | `Planks 3x1 min` | 3 × 60 s |
| Grouped sub-exercises | `Cable flyes` then `Hi 14kg 2x12` / `Mid…` / `Lo…` | Three exercises: Cable fly (high), (mid), (low) |
| Name only, no data | `Planks`, `Stretch`, `Face pulls`, `Abs` | Exercise done, no sets recorded (or skipped). Flag. |
| Zero load | `Hack squat 0 3x12` | Empty sled/bar: 0 kg added |
| Technique tags | `drop set` | Set modifier |
| Progression intent | `up weight`, `up reps`, `up to 10`, `up?`, `up weight Or reps`, `(up to 4 sets)`, `up` | **Owner's note to self for next session.** Store as `next_session_intent` on that exercise and use it to seed the progression rule. Don't throw it away. |
| Form/coaching notes | `keep form` | Free-text set note |
| Session notes | `No abs short on time and taken`, `No Face pulls for time`, `Add incline curls?` | Free text on the session (or a plan-change idea) |
| Block notes | `Upper 6-8 rep range compounded` | Plan-level note: this split targets 6–8 reps on compounds |
| Noise/typos | `Db Curlsl`, `Leg extension as ill` (voice dictation), stray `I`, `3x23` (confirmed typo for 3x12: flag implausible values such as reps far outside that exercise's usual range) | Fuzzy-match exercise names to the library; flag outliers rather than silently fixing |

**Exercise name aliases to seed** (all from the sample): `Leg ext` = Leg extension; `Leg curl` / `Lying leg curl` / `Lying Leg Curl`; `Lat Pulldowns` vs `Weighted Lat Pulldowns` (same exercise; "weighted" = stack weight); `Db shoulder` = DB shoulder press; `Incline press` (Upper) and `Incline bench` (Full) are both **DB incline press, per hand**. Treat them as one exercise so the history combines; `Bulgarian` = Bulgarian split squat (DB per hand); `BB elevated squat` = heel-elevated barbell squat; `Bb Bar Curl` = barbell curl; `Rope Hammer` = rope hammer curl; `Lo to Hi flyes` = cable fly (low-to-high).

**Sample structure (confirmed by owner):** the sample has 6 Lower sessions, 6 Upper sessions, and the last block is **Full** (4 entries). Some Full sessions were never written down. So the importer must **not assume session numbers are complete or in sequence**: allow gaps, and sort and number by date. `Day 16/11` is a Full session missing its number; derive the number from its date order.

**Dumbbell weights are per hand** (e.g. Db row 34 kg). Store load type per exercise (barbell total / per-dumbbell / machine stack / bodyweight).

**Parsing approach:** a deterministic tokenizer for the patterns above. Optionally use LLM-assisted parsing only as a fallback for lines it can't parse, and always show the review screen. Write unit tests against every row of the table using lines from the sample file.

## 4. Owner context (for seed data & sensible defaults)
- Current gym split: **Lower / Upper / Full**. "Full" is essentially a second upper day plus deadlifts, with compounds in a **6–8 rep range**. Splits will change over time, so don't hard-code this.
- Observed in the sample notes (use these as starting defaults, then confirm with the owner):
  - Accessories mostly sit in **8–12 reps**: reps climb from 8 to 10 to 12, then the weight goes up.
  - Increments seen: DB +2 kg per hand; heel-elevated squat +5 to +10 kg; deadlift +10 kg per session (100 → 130 kg); cable stack steps of about 4 kg (32 → 36); leg curl machine 36 → 41 → 45.
  - Each split day (Lower, Upper, Full) is numbered separately (Day 1…6). The days interleave by date, so the app must track session count **per split day** as well as by calendar.
- Priorities: upper chest, arms, abs, lats.
- Runs regularly and trains for half marathons. HM PB is 1:38, so race targets and pace work matter.
- Also plays 6-a-side football. A simple "other activity" log type (football, etc.) is nice to have, as it affects fatigue.
- UK-based: **kg and km by default**, with a units setting for others.

## 5. Groundwork for later (don't build, don't block)
- **Shareable plan templates:** publish a plan for others to copy. Plan definitions should already be user-independent.
- **Nutrition tracker (v2):** leave room in the navigation and schema.
- **Subscriptions/payments (Stripe, later):** have a `plan_tier`/entitlements concept on the user so features can be gated later.
- **Strava sync (v2).**

## 5b. Look & feel (Decided)
- **Style:** clean and minimal at the base, with light gamified touches on top. It should feel calm and fast to log, then rewarding when you progress. Not cartoonish.
- **Palette (Decided):** white background, black text, and **red as the one accent**. Red is for progress, PRs, "level up" chips, calls to action and secondary text that needs to stand out. Greys are for structure only. This matches the Gym tile on the owner's Life Dashboard. Define these as design tokens so they're easy to change:

  | Token | Light (default) | Dark |
  |---|---|---|
  | `--bg` | `#FFFFFF` | `#0E0F11` |
  | `--surface` (cards) | `#FFFFFF` with `#E2E0DA` border | `#17191C` |
  | `--surface-2` (inactive blocks) | `#F0F1F3` | `#22252A` |
  | `--ink` (text) | `#121519` | `#F2F2F2` |
  | `--ink-2` (secondary text) | `#5B6470` | `#A3AAB3` |
  | `--line` / empty bars | `#E6E7EA` | `#2C3036` |
  | `--accent` (red) | `#D92D20` | `#FF5A4E` |
  | `--accent-ink` (text on red) | `#FFFFFF` | `#121519` |

  No second accent colour. PR moments use a solid red badge with white text rather than a separate celebration colour.
- **Typography:** one clean sans (e.g. Inter / Geist), with tabular numerals for all weights, reps and paces. Numbers are the hero, so make them large and confident.
- **Gamified elements (light-touch):**
  - Weekly streak / consistency ring (sessions done vs planned this week).
  - PR moments: small badge plus an accent flash when a log beats a previous best.
  - "Level up" chips on exercises the progression engine says are due a weight increase.
  - Block progress bar (e.g. "Week 4 of 12: HM block").
  - No points, avatars or leaderboards in v1.
- **Home screen = weekly overview:** this week's sessions (done / planned) per split day and runs, weekly gym volume and running distance, streak ring, a "due to level up" list, and a big "Log session" button.
- **Mobile:** bottom tab bar (Week · Log · Plans · Progress). Large touch targets.
- **Desktop:** same tokens, with a wider multi-column analytics layout.

## 6. Non-functional
- Mobile performance: the log form must feel instant. Use optimistic UI.
- Data safety: no lost entries. Autosave log drafts locally until saved to the server.
- Row Level Security on every user table.
- Export: users can export all their data as CSV/JSON. Also useful for selling later (GDPR).
- Accessible. Light mode (white) by default to match the Life Dashboard; dark mode available for gym lighting.

## 7. Suggested build order
1. Project setup, auth, schema (users, exercises, workouts, sets, runs, plans, plan_days, blocks, progression_rules).
2. Exercise library + post-session lift logging (typed entry, last-session reference, suggestion placeholders).
3. Progression engine (pure functions + tests) wired into the logging screen.
4. Plans: base split, then blocks, then the "Today" view.
5. Run logging.
6. PWA install + local draft saving.
7. Desktop analytics.
8. Notes import (after getting sample notes from the owner).

## 8. Open questions for the owner
1. ~~Pre-fill targets?~~ Decided: suggestion shown as placeholder; owner types actual numbers.
2. ~~Sample notes~~ Provided: `notes-import-sample.txt`. Confirmed by owner: "Incline bench" on the Full day is **DB** (per hand), and `3x23` on cable curls is a typo for **3x12**. The missing dates (Lower Day 3, Upper Day 5) will be asked during import.
3. Confirm the per-lift rep ranges and increments inferred in §4. Also: how many sessions at the top of the range before increasing?
4. App name.
5. Does football / "other activity" belong in v1 or v2?

## 9. Definition of done for v1
The owner can sign in on his phone, follow his Lower/Upper/Full split with double progression suggestions, log a gym session after training with last-session reference and progression suggestions, see his week on the home screen, log runs manually, run a half-marathon block in parallel, import his old notes, and open the same account on a laptop to see strength, muscle-volume, running and PR analytics.
