-- Day Reminder, mise à jour : voix enregistrée sur les cartes.
-- À lancer après 03-flashcards-messages.sql. N'efface aucune donnée, et peut être relancé.

begin;

alter table public.dr_cards add column if not exists audio_path text check (char_length(audio_path) <= 200);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dr-audio', 'dr-audio', false, 2097152, array['audio/mp4', 'audio/webm', 'audio/ogg'])
on conflict (id) do nothing;

drop policy if exists dr_audio_select on storage.objects;
drop policy if exists dr_audio_insert on storage.objects;
drop policy if exists dr_audio_delete on storage.objects;
create policy dr_audio_select on storage.objects for select to authenticated
  using (bucket_id = 'dr-audio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy dr_audio_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'dr-audio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy dr_audio_delete on storage.objects for delete to authenticated
  using (bucket_id = 'dr-audio' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;

notify pgrst, 'reload schema';
