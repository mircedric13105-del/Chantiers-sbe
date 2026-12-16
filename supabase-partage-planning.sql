-- Chantiers SBE : partage du planning entre conducteurs (lecture seule)
-- À coller une seule fois dans Supabase → SQL Editor → New query → Run
-- Chacun choisit ensuite dans l'appli (Planning → Plannings des collègues) avec qui il partage.
-- Le collègue voit seulement : techniciens, interventions planifiées, congés. Rien d'autre.

create table if not exists public.partages (
  owner uuid not null default auth.uid(),
  email text not null,
  nom text,
  primary key (owner, email)
);
grant select, insert, update, delete on public.partages to authenticated;
alter table public.partages enable row level security;

drop policy if exists "mes partages" on public.partages;
create policy "mes partages" on public.partages
  for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists "partages recus" on public.partages;
create policy "partages recus" on public.partages
  for select to authenticated using (lower(email) = lower(auth.jwt() ->> 'email'));

drop policy if exists "planning partage" on public.docs;
create policy "planning partage" on public.docs
  for select to authenticated using (
    coll in ('techs', 'affect', 'conges')
    and exists (
      select 1 from public.partages p
      where p.owner = docs.owner and lower(p.email) = lower(auth.jwt() ->> 'email')
    )
  );
