# SCHEMA.md — Schéma SQL Supabase (PostgreSQL)

## Conventions
- `jour_semaine` utilise la norme ISO 8601 : `1 = Lundi`, `2 = Mardi`, `3 = Mercredi`, `4 = Jeudi`, `5 = Vendredi`, `6 = Samedi`, `7 = Dimanche`.
- Les utilisateurs s'authentifient via `auth.users` (géré par Supabase Auth). La table `public.etudiants` est remplie automatiquement par le trigger `on_auth_user_created`.
- `citations` est en lecture seule pour les utilisateurs authentifiés (`select`).

## Script complet (à exécuter dans Supabase SQL Editor)

```sql
create table public.etudiants (
  id uuid primary key references auth.users(id) on delete cascade,
  nom text not null check (char_length(trim(nom)) > 0),
  created_at timestamptz not null default now()
);

create table public.matieres (
  id bigint generated always as identity primary key,
  etudiant_id uuid not null references public.etudiants(id) on delete cascade,
  nom text not null check (char_length(trim(nom)) > 0),
  couleur text not null default '#5E81AC',
  unique (etudiant_id, nom)
);

create table public.emplois (
  id bigint generated always as identity primary key,
  etudiant_id uuid not null references public.etudiants(id) on delete cascade,
  matiere_id bigint not null references public.matieres(id) on delete cascade,
  jour_semaine smallint not null check (jour_semaine between 1 and 7),
  heure_debut time not null,
  heure_fin time not null,
  salle text,
  check (heure_fin > heure_debut)
);

create table public.controles (
  id bigint generated always as identity primary key,
  etudiant_id uuid not null references public.etudiants(id) on delete cascade,
  matiere_id bigint not null references public.matieres(id) on delete cascade,
  titre text not null check (char_length(trim(titre)) > 0),
  date_controle date not null,
  coefficient numeric(4,2) not null default 1 check (coefficient > 0)
);

create table public.revisions (
  id bigint generated always as identity primary key,
  etudiant_id uuid not null references public.etudiants(id) on delete cascade,
  matiere_id bigint not null references public.matieres(id) on delete cascade,
  controle_id bigint references public.controles(id) on delete set null,
  date_revision date not null,
  heure_debut time not null,
  heure_fin time not null,
  statut text not null default 'prevu' check (statut in ('prevu', 'termine')),
  priorite text not null default 'moyenne' check (priorite in ('basse', 'moyenne', 'haute')),
  check (heure_fin > heure_debut)
);

create table public.citations (
  id bigint generated always as identity primary key,
  texte text not null unique check (char_length(trim(texte)) > 0),
  auteur text not null default 'Anonyme'
);

create index idx_matieres_etudiant on public.matieres (etudiant_id);
create index idx_emplois_etudiant_jour on public.emplois (etudiant_id, jour_semaine);
create index idx_emplois_matiere on public.emplois (matiere_id);
create index idx_controles_etudiant_date on public.controles (etudiant_id, date_controle);
create index idx_controles_matiere on public.controles (matiere_id);
create index idx_revisions_etudiant_date on public.revisions (etudiant_id, date_revision);
create index idx_revisions_matiere on public.revisions (matiere_id);
create index idx_revisions_controle on public.revisions (controle_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$ begin insert into public.etudiants (id, nom) values ( new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'nom'), ''), split_part(new.email, '@', 1)) ); return new; end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.etudiants enable row level security;
alter table public.matieres enable row level security;
alter table public.emplois enable row level security;
alter table public.controles enable row level security;
alter table public.revisions enable row level security;
alter table public.citations enable row level security;

create policy "etudiants_select_own"
  on public.etudiants for select
  using (auth.uid() = id);

create policy "etudiants_update_own"
  on public.etudiants for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "matieres_all_own"
  on public.matieres for all
  using (auth.uid() = etudiant_id)
  with check (auth.uid() = etudiant_id);

create policy "emplois_select_own"
  on public.emplois for select
  using (auth.uid() = etudiant_id);

create policy "emplois_delete_own"
  on public.emplois for delete
  using (auth.uid() = etudiant_id);

create policy "emplois_insert_own"
  on public.emplois for insert
  with check (
    auth.uid() = etudiant_id
    and exists (
      select 1 from public.matieres m
      where m.id = matiere_id and m.etudiant_id = auth.uid()
    )
  );

create policy "emplois_update_own"
  on public.emplois for update
  using (auth.uid() = etudiant_id)
  with check (
    auth.uid() = etudiant_id
    and exists (
      select 1 from public.matieres m
      where m.id = matiere_id and m.etudiant_id = auth.uid()
    )
  );

create policy "controles_select_own"
  on public.controles for select
  using (auth.uid() = etudiant_id);

create policy "controles_delete_own"
  on public.controles for delete
  using (auth.uid() = etudiant_id);

create policy "controles_insert_own"
  on public.controles for insert
  with check (
    auth.uid() = etudiant_id
    and exists (
      select 1 from public.matieres m
      where m.id = matiere_id and m.etudiant_id = auth.uid()
    )
  );

create policy "controles_update_own"
  on public.controles for update
  using (auth.uid() = etudiant_id)
  with check (
    auth.uid() = etudiant_id
    and exists (
      select 1 from public.matieres m
      where m.id = matiere_id and m.etudiant_id = auth.uid()
    )
  );

create policy "revisions_select_own"
  on public.revisions for select
  using (auth.uid() = etudiant_id);

create policy "revisions_delete_own"
  on public.revisions for delete
  using (auth.uid() = etudiant_id);

create policy "revisions_insert_own"
  on public.revisions for insert
  with check (
    auth.uid() = etudiant_id
    and exists (
      select 1 from public.matieres m
      where m.id = matiere_id and m.etudiant_id = auth.uid()
    )
    and (
      controle_id is null
      or exists (
        select 1 from public.controles c
        where c.id = controle_id and c.etudiant_id = auth.uid()
      )
    )
  );

create policy "revisions_update_own"
  on public.revisions for update
  using (auth.uid() = etudiant_id)
  with check (
    auth.uid() = etudiant_id
    and exists (
      select 1 from public.matieres m
      where m.id = matiere_id and m.etudiant_id = auth.uid()
    )
    and (
      controle_id is null
      or exists (
        select 1 from public.controles c
        where c.id = controle_id and c.etudiant_id = auth.uid()
      )
    )
  );

create policy "citations_read_authenticated"
  on public.citations for select
  to authenticated
  using (true);

insert into public.citations (texte, auteur) values
  ('La constance bat toujours l''intensite ponctuelle.', 'Anonyme'),
  ('Ce que tu structures aujourd''hui t''evite la panique de demain.', 'Anonyme'),
  ('Concentre-toi sur la prochaine heure de travail, pas sur toute la montagne.', 'Anonyme'),
  ('Une session de quarante-cinq minutes sans distraction vaut trois heures dispersees.', 'Anonyme'),
  ('Comprendre un concept prend moins de temps que de le memoriser sans le saisir.', 'Anonyme'),
  ('La clarte d''un plan supprime la moitie de la charge mentale.', 'Anonyme'),
  ('Commence meme imparfaitement : l''elan vient apres l''action.', 'Anonyme'),
  ('Reviser tot transforme un examen subi en simple verification.', 'Anonyme'),
  ('Proteger son attention est la competence la plus rentable d''un etudiant.', 'Anonyme'),
  ('Chaque petit creneau termine renforce ta confiance pour le suivant.', 'Anonyme')
on conflict (texte) do nothing;