-- Day Reminder, mise à jour : messages programmés sur l'accueil, et flashcards.
-- À lancer après 01-schema.sql. N'efface aucune donnée, et peut être relancé.

begin;

-- Messages : quand les afficher. Ceux qui existent déjà s'affichent tous les jours, toute la journée.
alter table public.dr_words
  add column if not exists repeat text not null default 'daily' check (repeat in ('none', 'daily', 'weekly', 'monthly')),
  add column if not exists weekdays smallint[] not null default '{}' check (weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  add column if not exists start_day date not null default current_date,
  add column if not exists end_day date,
  add column if not exists from_time time,
  add column if not exists to_time time;
alter table public.dr_words drop constraint if exists dr_words_author_check;
alter table public.dr_words add constraint dr_words_author_check check (char_length(author) <= 80);

create table if not exists public.dr_decks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  color smallint not null default 1 check (color between 1 and 8),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.dr_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  deck_id uuid not null,
  front text not null check (char_length(front) between 1 and 1000),
  back text not null check (char_length(back) between 1 and 1000),
  level smallint not null default 0 check (level between 0 and 6),
  due_day date not null default current_date,
  created_at timestamptz not null default now(),
  foreign key (deck_id, user_id) references public.dr_decks (id, user_id) on delete cascade
);
create index if not exists dr_decks_user on public.dr_decks (user_id);
create index if not exists dr_cards_user on public.dr_cards (user_id);
create index if not exists dr_cards_deck on public.dr_cards (deck_id, user_id);

do $$
declare t text;
begin
  foreach t in array array['dr_decks', 'dr_cards'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('drop policy if exists dr_own_rows on public.%I', t);
    execute format('create policy dr_own_rows on public.%I for all to authenticated
                    using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

commit;

notify pgrst, 'reload schema';
