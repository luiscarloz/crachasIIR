-- Migração: voluntário pode pertencer a várias áreas (muitos-para-muitos).
-- Rode no SQL editor do Supabase DEPOIS de supabase-escala.sql.
-- A limpeza de duplicatas é feita pelo scripts/dedupe.mjs (roda via REST).

-- Junção voluntário ↔ área.
create table if not exists public.crachas_volunteer_areas (
  volunteer_id uuid not null references public.crachas_volunteers (id) on delete cascade,
  area_id      uuid not null references public.crachas_areas (id) on delete cascade,
  primary key (volunteer_id, area_id)
);

create index if not exists crachas_volunteer_areas_area_idx
  on public.crachas_volunteer_areas (area_id);

-- Backfill: cada voluntário vira membro da sua área atual (area_id legado).
-- O scripts/dedupe.mjs refaz esse backfill após limpar as duplicatas.
insert into public.crachas_volunteer_areas (volunteer_id, area_id)
  select id, area_id from public.crachas_volunteers where area_id is not null
  on conflict do nothing;
