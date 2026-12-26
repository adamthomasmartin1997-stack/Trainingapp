# Training Log

Turns messy notes-app training logs into a structured app: your own shorthand, per-exercise progression rules, and suggestions driven by your notes-to-self. See `BRIEF.md` for the product and `CLAUDE.md` for the agreed decisions.

## Stack
Next.js 16 (App Router, TypeScript, pnpm) · TanStack Query · Zod · Tailwind v4 · Vitest · Netlify. Data is stored on the device (no server, no sign-in); Supabase is kept in `supabase/` for later.

> Read `node_modules/next/dist/docs/` before relying on older Next.js habits (see `AGENTS.md`).

## Run it locally
Needs Node 22 and pnpm.

```sh
pnpm install
pnpm dev                      # http://localhost:3000
```

Everything you log is kept in the browser's storage. Plans → Your data saves or loads a backup file.

## Checks
| Command | What |
|---|---|
| `pnpm test` | Vitest unit tests |
| `pnpm test:db` | pgTAP tests for the (currently unused) Supabase schema; needs Docker |
| `pnpm typecheck` / `pnpm lint` / `pnpm build` | |

## Supabase schema (switched off for now)
- Migrations: `supabase/migrations/`. Apply locally with `pnpm db:reset`; regenerate types with `pnpm db:types` (writes `src/lib/db/database.types.ts`).
- Every user table has `owner_id` (defaults to the signed-in user) and owner-only RLS. Seeded rows (`owner_id` null) are readable by any signed-in user. Child rows use a composite `(parent_id, owner_id)` foreign key, so they can't be attached to someone else's rows. The `anon` role has no table access.
- The exercise library and default progression rules are seeded by a migration (so `db push` brings them to the hosted project too). `install_starter_split()` copies the Lower / Upper / Full split for the signed-in user; `save_workout(jsonb)` saves a whole session in one transaction and is safe to retry.
- A profile row is created for each new user by a trigger. Users can change their name and units, not `plan_tier` or `entitlements`.

## Deploy (owner)
Netlify: connect the repo and deploy. No environment variables are needed. On iPhone, open the site in Safari and use Share → Add to Home Screen, so the data isn't cleared by Safari.

## Layout
- `src/app/(app)/`: the screens (Today · History · Food · Plans · Progress).
- `src/app/(app)/log/`: the log screen. `src/lib/training/`: pure logging helpers and the local draft. `src/lib/data/`: the on-device store (`store.ts`, `seed.json`) and TanStack Query hooks. `src/parser/`: the shorthand parser.
- `src/lib/supabase/`: Supabase clients, unused until the server comes back.
- `prototype/`: the clickable UI prototype (reference only), also served at `/prototype.html`.
