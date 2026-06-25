-- Task Manager schema: tasks table, RLS, realtime, and a private storage bucket.

-- 1. Tasks table -----------------------------------------------------------
create table if not exists public.tasks (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  title           text not null check (char_length(title) > 0),
  description     text,
  status          text not null default 'todo'
                    check (status in ('todo', 'in_progress', 'done')),
  attachment_path text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists tasks_user_id_idx on public.tasks (user_id);

-- Default user_id to the authenticated caller so the client never has to send it.
alter table public.tasks
  alter column user_id set default auth.uid();

-- Keep updated_at fresh on every update.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- 2. Row Level Security -----------------------------------------------------
alter table public.tasks enable row level security;

drop policy if exists "Users read own tasks" on public.tasks;
create policy "Users read own tasks"
  on public.tasks for select
  using (auth.uid() = user_id);

drop policy if exists "Users insert own tasks" on public.tasks;
create policy "Users insert own tasks"
  on public.tasks for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users update own tasks" on public.tasks;
create policy "Users update own tasks"
  on public.tasks for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own tasks" on public.tasks;
create policy "Users delete own tasks"
  on public.tasks for delete
  using (auth.uid() = user_id);

-- 3. Realtime ---------------------------------------------------------------
-- Add the table to the realtime publication so the client receives changes.
alter publication supabase_realtime add table public.tasks;

-- 4. Storage: private "attachments" bucket ----------------------------------
insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', false)
on conflict (id) do nothing;

-- Storage RLS: files live under "<user_id>/..." so each user only touches
-- their own folder. storage.foldername(name)[1] is the first path segment.
drop policy if exists "Users manage own attachments" on storage.objects;
create policy "Users manage own attachments"
  on storage.objects for all
  using (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
