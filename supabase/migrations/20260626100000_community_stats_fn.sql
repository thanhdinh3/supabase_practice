-- Optimized community stats: do the aggregation INSIDE Postgres instead of
-- pulling every task row into the Edge Function and looping in TypeScript.
--
-- This is the nuance to the "business logic in TS, not SQL" rule:
--   * Aggregation (count / group by / order / limit) is DATA work — Postgres does
--     it with indexes and returns only a tiny result. That belongs in SQL.
--   * Procedural/orchestration logic still belongs in TS (Edge Functions).
--
-- The function is SECURITY DEFINER so it can read across all users (bypassing
-- RLS) — but it exposes ONLY this one safe, read-only aggregate. That is far less
-- privilege than handing the whole service-role key to an Edge Function.

-- Partial index makes the "completed tasks per user" grouping fast at scale:
-- it only indexes rows we actually aggregate (status = 'done').
create index if not exists tasks_done_user_idx
  on public.tasks (user_id)
  where status = 'done';

create or replace function public.community_stats()
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  with totals as (
    select
      (select count(*) from profiles)                  as total_users,
      count(*)                                          as total_tasks,
      count(*) filter (where status = 'done')           as total_completed
    from tasks
  ),
  top as (
    -- nullif(..,'') so a blank full_name falls through to email (empty string
    -- is not NULL, so plain coalesce would keep it).
    select coalesce(nullif(p.full_name, ''), p.email, 'Unnamed user') as name,
           c.completed
    from (
      select user_id, count(*) as completed
      from tasks
      where status = 'done'
      group by user_id
      order by count(*) desc
      limit 5
    ) c
    join profiles p on p.id = c.user_id
  )
  select jsonb_build_object(
    'totalUsers',     (select total_users     from totals),
    'totalTasks',     (select total_tasks     from totals),
    'totalCompleted', (select total_completed from totals),
    'leaderboard',    coalesce(
      (select jsonb_agg(jsonb_build_object('name', name, 'completed', completed)) from top),
      '[]'::jsonb
    )
  );
$$;

-- Any signed-in user may call it; the function itself is the privilege boundary.
grant execute on function public.community_stats() to authenticated;
