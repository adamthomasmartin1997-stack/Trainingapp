# Training Log

Turns messy notes-app training logs into a structured app: your own shorthand, per-exercise progression rules, and suggestions driven by your notes-to-self. See `BRIEF.md` for the product and `CLAUDE.md` for the agreed decisions.

## Stack
Next.js 16 (App Router, TypeScript, pnpm) · Supabase (Postgres, Auth, RLS) · TanStack Query · Zod · Tailwind v4 · Vitest · pgTAP · Netlify.

> Next.js 16 renamed middleware to **proxy** (`src/proxy.ts`). Read `node_modules/next/dist/docs/` before relying on older Next.js habits (see `AGENTS.md`).

## Run it locally
Needs Node 22, pnpm and Docker.

```sh
pnpm install
pnpm db:start                 # local Supabase in Docker; prints the URL and publishable key
cp .env.example .env.local    # paste the URL and publishable key
pnpm dev                      # http://localhost:3000
```

Sign-in emails go to the local mail catcher at http://127.0.0.1:54324 (Mailpit).

## Checks
| Command | What |
|---|---|
| `pnpm test` | Vitest unit tests |
| `pnpm test:db` | pgTAP tests (RLS: one user can never see or change another's data) |
| `pnpm typecheck` / `pnpm lint` / `pnpm build` | |

## Database
- Migrations: `supabase/migrations/`. Apply locally with `pnpm db:reset`; regenerate types with `pnpm db:types` (writes `src/lib/db/database.types.ts`).
- Every user table has `owner_id` (defaults to the signed-in user) and owner-only RLS. Seeded rows (`owner_id` null) are readable by any signed-in user. Child rows use a composite `(parent_id, owner_id)` foreign key, so they can't be attached to someone else's rows. The `anon` role has no table access.
- The exercise library and default progression rules are seeded by a migration (so `db push` brings them to the hosted project too). `install_starter_split()` copies the Lower / Upper / Full split for the signed-in user; `save_workout(jsonb)` saves a whole session in one transaction and is safe to retry.
- A profile row is created for each new user by a trigger. Users can change their name and units, not `plan_tier` or `entitlements`.

## Hosted setup (owner)
1. **Supabase** (London): link and push the schema:
   `pnpm exec supabase link --project-ref <ref>` then `pnpm exec supabase db push`.
2. **Auth → Email templates:** in both "Magic link" and "Confirm signup", show the code `{{ .Token }}` instead of the link (copy `supabase/templates/otp.html`). **Auth → URL configuration:** set the Site URL to the Netlify address.
3. **Netlify:** set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Supabase → Project Settings → API keys), then deploy. `netlify.toml` has the build settings.
4. Supabase's built-in email sender is rate-limited (a few emails an hour); add your own SMTP before inviting anyone else.

## Layout
- `src/app/(app)/`: the signed-in screens (Today · History · Food · Plans · Progress).
- `src/app/login/`: email 6-digit code sign-in.
- `src/app/(app)/log/`: the log screen. `src/lib/training/`: pure logging helpers and the local draft. `src/lib/data/`: TanStack Query hooks. `src/parser/`: the shorthand parser.
- `src/lib/supabase/`: browser and server clients. `src/proxy.ts` refreshes the session and redirects signed-out visitors.
- `prototype/`: the clickable UI prototype (reference only), also served at `/prototype.html`.
