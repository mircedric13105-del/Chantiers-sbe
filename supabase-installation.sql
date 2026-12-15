-- Chantiers SBE : à coller une seule fois dans Supabase → SQL Editor → New query → Run

-- 1. Table unique qui contient toutes les données de l'application
create table if not exists public.docs (
  coll text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (coll, id)
);

-- 2. Seules les personnes connectées peuvent lire et écrire
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.docs to authenticated;
alter table public.docs enable row level security;
drop policy if exists "connectes" on public.docs;
create policy "connectes" on public.docs
  for all to authenticated using (true) with check (true);

-- 3. Mise à jour en direct entre le PC et les téléphones
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;

-- 4. Dossier de stockage des photos et documents
insert into storage.buckets (id, name, public)
values ('fichiers', 'fichiers', true)
on conflict (id) do nothing;

drop policy if exists "fichiers envoi" on storage.objects;
create policy "fichiers envoi" on storage.objects
  for insert to authenticated with check (bucket_id = 'fichiers');
drop policy if exists "fichiers suppression" on storage.objects;
create policy "fichiers suppression" on storage.objects
  for delete to authenticated using (bucket_id = 'fichiers');
