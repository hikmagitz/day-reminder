-- Day Reminder, étape 2 : notifications même quand l'app est fermée.
-- À lancer après 01-schema.sql et après avoir créé la fonction "dr-push".
-- Comme l'étape 1, ce script n'ajoute que des objets "dr_".

create extension if not exists pg_cron;
create extension if not exists pg_net;

begin;

-- Clés d'envoi et secret du minuteur : lisibles par le serveur seulement.
create table if not exists public.dr_push_config (
  id boolean primary key default true check (id),
  cron_secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  vapid_public text,
  vapid_private jsonb
);
alter table public.dr_push_config enable row level security;
revoke all on public.dr_push_config from anon, authenticated;
grant all on public.dr_push_config to service_role;
insert into public.dr_push_config (id) values (true) on conflict (id) do nothing;

-- Évite d'envoyer deux fois le même rappel.
create table if not exists public.dr_push_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.dr_push_log enable row level security;
revoke all on public.dr_push_log from anon, authenticated;
grant all on public.dr_push_log to service_role;

commit;

-- Une vérification par minute, et un ménage quotidien du journal.
select cron.schedule('dr-push-every-minute', '* * * * *', $$
  select net.http_post(
    url := 'https://fcleluicsvlphoiommfw.supabase.co/functions/v1/dr-push',
    headers := jsonb_build_object('Content-Type', 'application/json',
                                  'x-dr-secret', (select cron_secret from public.dr_push_config)),
    body := '{}'::jsonb
  )
  where exists (select 1 from public.dr_push_subscriptions);
$$);
select cron.schedule('dr-push-clean-log', '17 3 * * *',
  $$delete from public.dr_push_log where sent_at < now() - interval '40 days'$$);

notify pgrst, 'reload schema';
