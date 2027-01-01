-- Day Reminder, étape 1 : tables, sécurité et stockage photo.
--
-- Ce script n'ajoute que des objets dont le nom commence par "dr_" ou "dr-".
-- Il ne modifie aucune table, aucun compte et aucun réglage des autres
-- applications de ce projet Supabase, et ne pose aucun trigger sur auth.users.
-- On peut le relancer sans perdre de données.

begin;

create table if not exists public.dr_profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 80),
  lang text not null default 'fr' check (lang in ('fr', 'en', 'ar')),
  theme text not null default 'auto' check (theme in ('auto', 'light', 'dark')),
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  timezone text not null default 'UTC' check (char_length(timezone) <= 64),
  morning_time time default '08:00',
  monthly_budget numeric(12, 2) check (monthly_budget >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.dr_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  color smallint not null default 1 check (color between 1 and 8),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.dr_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid,
  title text not null check (char_length(title) between 1 and 200),
  notes text not null default '' check (char_length(notes) <= 2000),
  start_day date not null,
  end_day date,
  at_time time,
  duration_min integer check (duration_min between 1 and 1440),
  repeat text not null default 'none' check (repeat in ('none', 'daily', 'weekly', 'monthly')),
  weekdays smallint[] not null default '{}' check (weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  remind_min integer check (remind_min between 0 and 1440),
  points smallint not null default 1 check (points between 1 and 3),
  archived_on date,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (project_id, user_id) references public.dr_projects (id, user_id) on delete set null (project_id)
);

create table if not exists public.dr_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id uuid not null,
  day date not null,
  points smallint not null check (points between 1 and 3),
  created_at timestamptz not null default now(),
  unique (task_id, day),
  foreign key (task_id, user_id) references public.dr_tasks (id, user_id) on delete cascade
);

create table if not exists public.dr_birthdays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  month smallint not null check (month between 1 and 12),
  day smallint not null check (day between 1 and 31),
  year smallint check (year between 1900 and 2200),
  remind_days smallint not null default 7 check (remind_days between 0 and 60),
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);

create table if not exists public.dr_words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author text not null check (char_length(author) between 1 and 80),
  body text not null check (char_length(body) between 1 and 600),
  created_at timestamptz not null default now()
);

create table if not exists public.dr_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  path text not null check (char_length(path) <= 200),
  kind text not null default 'drawing' check (kind in ('drawing', 'gift')),
  author text not null default '' check (char_length(author) <= 80),
  caption text not null default '' check (char_length(caption) <= 300),
  day date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.dr_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('expense', 'income')),
  amount numeric(12, 2) not null check (amount > 0),
  category text not null check (char_length(category) <= 40),
  note text not null default '' check (char_length(note) <= 300),
  day date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.dr_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

create index if not exists dr_projects_user on public.dr_projects (user_id);
create index if not exists dr_tasks_user on public.dr_tasks (user_id);
create index if not exists dr_tasks_project on public.dr_tasks (project_id, user_id);
create index if not exists dr_completions_user_day on public.dr_completions (user_id, day);
create index if not exists dr_completions_task on public.dr_completions (task_id, user_id);
create index if not exists dr_birthdays_user on public.dr_birthdays (user_id);
create index if not exists dr_words_user on public.dr_words (user_id);
create index if not exists dr_photos_user on public.dr_photos (user_id);
create index if not exists dr_transactions_user_day on public.dr_transactions (user_id, day);

-- Chaque personne ne voit et ne modifie que ses propres lignes.
do $$
declare t text;
begin
  foreach t in array array['dr_profiles', 'dr_projects', 'dr_tasks', 'dr_completions', 'dr_birthdays',
                           'dr_words', 'dr_photos', 'dr_transactions', 'dr_push_subscriptions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('drop policy if exists dr_own_rows on public.%I', t);
    execute format('create policy dr_own_rows on public.%I for all to authenticated
                    using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- Photos : un espace privé, un dossier par personne.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dr-photos', 'dr-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists dr_photos_select on storage.objects;
drop policy if exists dr_photos_insert on storage.objects;
drop policy if exists dr_photos_delete on storage.objects;
create policy dr_photos_select on storage.objects for select to authenticated
  using (bucket_id = 'dr-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy dr_photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'dr-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy dr_photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'dr-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;

notify pgrst, 'reload schema';
