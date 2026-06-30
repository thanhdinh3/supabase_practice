# Supabase Practice — Task Manager

A small but complete React + Supabase app for practicing the full stack:

| Feature | Where |
| --- | --- |
| **Auth** (email/password) | [src/components/Auth.tsx](src/components/Auth.tsx), [src/hooks/useAuth.ts](src/hooks/useAuth.ts) |
| **Database CRUD** | [src/hooks/useTasks.ts](src/hooks/useTasks.ts) |
| **Row Level Security** | [supabase/migrations/20260625000000_init.sql](supabase/migrations/20260625000000_init.sql) |
| **Realtime** (live updates) | `useTasks` channel subscription |
| **Storage** (file attachments) | [src/components/TaskItem.tsx](src/components/TaskItem.tsx) |
| **Edge Function** (caller JWT, RLS applies) | [supabase/functions/task-stats/index.ts](supabase/functions/task-stats/index.ts) |
| **Edge Function** (service-role, bypasses RLS) | [supabase/functions/community-stats/index.ts](supabase/functions/community-stats/index.ts) |
| **Profiles** (view/edit own) | [src/components/Profile.tsx](src/components/Profile.tsx), [src/hooks/useProfile.ts](src/hooks/useProfile.ts) |
| **User directory** (paginated, read-only) | [src/components/UsersList.tsx](src/components/UsersList.tsx), [src/hooks/useUsers.ts](src/hooks/useUsers.ts) |

## Prerequisites

- Node 18+ (you have v20)
- A Supabase project — either:
  - **Local** via the [Supabase CLI](https://supabase.com/docs/guides/cli) (recommended for practice), or
  - **Hosted** at [supabase.com](https://supabase.com)

---

## Option A — Local development (Supabase CLI)

The CLI runs the whole stack (Postgres, Auth, Storage, Realtime, Edge Runtime) in Docker.

1. **Install the CLI** (Docker Desktop must be running):
   ```bash
   brew install supabase/tap/supabase
   ```

2. **Start the stack** from the project root (applies migrations in `supabase/migrations` automatically):
   ```bash
   supabase start
   ```
   It prints local credentials. Copy them into your env file:
   ```bash
   cp .env.example .env.local
   ```
   Set `VITE_SUPABASE_URL=http://localhost:54321` and `VITE_SUPABASE_ANON_KEY=<anon key from the output>`.

3. **Serve the Edge Function** (separate terminal):
   ```bash
   supabase functions serve task-stats
   ```

4. **Run the app**:
   ```bash
   npm install
   npm run dev
   ```
   Open http://localhost:5173, sign up (email confirmation is off locally), and start adding tasks.

5. **Studio** (DB / table browser) is at http://localhost:54323.

---

## Option B — Hosted Supabase project

1. Create a project at [supabase.com](https://supabase.com).

2. **Apply the schema**: open the SQL Editor and paste the contents of
   [supabase/migrations/20260625000000_init.sql](supabase/migrations/20260625000000_init.sql), then run it.
   (Or link the CLI: `supabase link --project-ref <ref>` then `supabase db push`.)

3. **Env vars**: Project Settings → API. Copy into `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   ```
   VITE_SUPABASE_URL=https://<your-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon public key>
   ```

4. **Deploy the Edge Function**:
   ```bash
   supabase login
   supabase link --project-ref <your-ref>
   supabase functions deploy task-stats
   ```

5. **Run the app**:
   ```bash
   npm install
   npm run dev
   ```

> If you keep **email confirmations on** (hosted default), confirm via the email link before signing in. Turn it off under Authentication → Providers → Email for faster practice.

---

## How each feature works

- **Auth** — `supabase.auth.signUp / signInWithPassword`. `useAuth` listens to
  `onAuthStateChange` and exposes the current `user`/`session`.
- **CRUD + RLS** — the client never sends `user_id`; the DB column defaults to
  `auth.uid()` and RLS policies ensure each user only sees/edits their own rows.
- **Realtime** — `useTasks` opens a `postgres_changes` channel filtered to the
  user's rows; open two tabs to watch inserts/updates/deletes sync live.
- **Storage** — attachments go to the private `attachments` bucket under
  `<user_id>/<task_id>/<file>`. A storage RLS policy isolates each user's folder,
  and downloads use short-lived **signed URLs**.
- **Edge Functions — where business logic lives.** Two functions demonstrate the
  two ways to run server-side logic, and why logic belongs here rather than in SQL:
  - `task-stats` runs with the **caller's JWT**, so RLS still applies — it only ever
    sees the caller's own rows. Use this for per-user server logic.
    aggregate across *all* users (totals + a top-contributors leaderboard). The
    browser client physically cannot compute this — RLS restricts it to its own rows —
    so cross-user reads need a privileged path.

  **Why the cross-user aggregation lives in SQL, not TypeScript:** a first version
  fetched *every* task row into the function and looped in JS — fine for a demo, but it
  doesn't scale (full table transfer + memory, no index use). The optimized version
  pushes the work into a `community_stats()` Postgres function
  ([migration](supabase/migrations/20260626100000_community_stats_fn.sql)) that does
  `count` / `group by` / `limit` with a partial index and returns a tiny JSON blob.
  It's `SECURITY DEFINER` (so it reads across users, bypassing RLS) but exposes *only*
  that one safe aggregate — far less privilege than a service-role key. The Edge
  Function just forwards the caller's JWT and calls it (and the client could even call
  `supabase.rpc('community_stats')` directly, skipping the function).

  Takeaway: SQL/RLS handles **authorization + integrity + set-based data work**
  (count/group/join/paginate — let Postgres + indexes do it); **procedural business
  logic is TypeScript** in Edge Functions (or the client). Aggregation is data work, so
  it belongs in the DB — pulling all rows to count them in TS is the anti-pattern.
- **Profiles** — a `public.profiles` row mirrors each `auth.users` record (the
  client can't query `auth.users` directly). A `handle_new_user` trigger creates
  the row on signup. RLS lets any signed-in user **read** all profiles but only
  **update their own** (`auth.uid() = id`).
- **User directory** — `useUsers` pages through `profiles` with
  `.select('*', { count: 'exact' }).range(from, to)`, excluding the current user.
  Read-only: there is no insert/delete/update policy for other users' rows.

## Scripts

```bash
npm run dev      # start Vite dev server
npm run build    # typecheck + production build
npm run preview  # preview the production build
npm run lint     # tsc --noEmit
```

## Project structure

```
src/
  components/   Auth, TaskForm, TaskItem, Stats
  hooks/        useAuth, useTasks (CRUD + realtime)
  lib/          supabase client
  types/        database types (regenerate with `supabase gen types`)
supabase/
  config.toml   local stack config
  migrations/   SQL schema (tables, RLS, realtime, storage bucket)
  functions/    task-stats Edge Function (Deno)
```
