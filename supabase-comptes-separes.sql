-- Chantiers SBE : chaque compte a ses propres données (lycées, dossiers, planning, équipe…)
-- À coller une seule fois dans Supabase → SQL Editor → New query → Run
-- IMPORTANT : à lancer AVANT de créer le compte du collègue.
-- Toutes les données actuelles sont rattachées au compte qui existe déjà.

do $$
declare n int; u uuid;
begin
  select count(*) into n from auth.users;
  if n <> 1 then
    raise exception 'Il faut exactement 1 compte pour lancer ce script (trouvé : %). Supprimez le compte du collègue, lancez le script, puis recréez-le.', n;
  end if;
  select id into u from auth.users limit 1;

  alter table public.docs add column if not exists owner uuid;
  update public.docs set owner = u where owner is null;
  alter table public.docs alter column owner set default auth.uid();
  alter table public.docs alter column owner set not null;

  alter table public.docs drop constraint if exists docs_pkey;
  alter table public.docs add primary key (owner, coll, id);
end $$;

-- Chaque compte ne voit et ne modifie que ses propres données
drop policy if exists "connectes" on public.docs;
drop policy if exists "proprietaire" on public.docs;
create policy "proprietaire" on public.docs
  for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

-- Photos et documents : chacun ne peut supprimer que ses propres fichiers
drop policy if exists "fichiers suppression" on storage.objects;
create policy "fichiers suppression" on storage.objects
  for delete to authenticated using (bucket_id = 'fichiers' and owner = auth.uid());
