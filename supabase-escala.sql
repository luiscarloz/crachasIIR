-- Migração: gestão de escala por área + perfis de acesso + check-in por culto.
-- Rode no SQL editor do Supabase (projeto crachás: ooezolhjmehsfgrwzlka).
-- É idempotente — pode rodar mais de uma vez sem erro.

-- ---------------------------------------------------------------------------
-- 1) Usuários do sistema (admin geral, líderes de área e balcão).
--    Senha guardada como hash bcrypt (gerado pelo scripts/seed-users.mjs).
-- ---------------------------------------------------------------------------
create table if not exists public.crachas_users (
  id            uuid primary key default gen_random_uuid(),
  username      text not null unique,
  password_hash text not null,
  role          text not null check (role in ('admin', 'leader', 'balcao')),
  area_id       uuid references public.crachas_areas (id) on delete set null,
  name          text,
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);

create index if not exists crachas_users_area_idx on public.crachas_users (area_id);

-- ---------------------------------------------------------------------------
-- 2) Áreas: slug para o link público (/escala/<slug>) e dados do líder
--    (exibidos na página pública da área).
-- ---------------------------------------------------------------------------
alter table public.crachas_areas
  add column if not exists slug           text,
  add column if not exists leader_name     text,
  add column if not exists leader_whatsapp text;

-- slug único quando preenchido.
create unique index if not exists crachas_areas_slug_key
  on public.crachas_areas (slug)
  where slug is not null;

-- ---------------------------------------------------------------------------
-- 3) Cultos / horários (criados pelo admin). turno: 'manha' ou 'noite'.
--    call_time = horário de chamada, usado pra calcular atraso.
-- ---------------------------------------------------------------------------
create table if not exists public.crachas_services (
  id         uuid primary key default gen_random_uuid(),
  date       date not null,
  turno      text not null check (turno in ('manha', 'noite')),
  label      text not null,
  call_time  time,
  created_at timestamptz not null default now(),
  unique (date, turno)
);

create index if not exists crachas_services_date_idx on public.crachas_services (date);

-- ---------------------------------------------------------------------------
-- 4) Escala (líder escala voluntário da sua área num culto).
-- ---------------------------------------------------------------------------
create table if not exists public.crachas_schedule (
  id           uuid primary key default gen_random_uuid(),
  service_id   uuid not null references public.crachas_services (id) on delete cascade,
  volunteer_id uuid not null references public.crachas_volunteers (id) on delete cascade,
  area_id      uuid references public.crachas_areas (id) on delete set null,
  created_by   uuid references public.crachas_users (id) on delete set null,
  created_at   timestamptz not null default now(),
  unique (service_id, volunteer_id)
);

create index if not exists crachas_schedule_service_idx on public.crachas_schedule (service_id);
create index if not exists crachas_schedule_area_idx on public.crachas_schedule (area_id);

-- ---------------------------------------------------------------------------
-- 5) Check-ins passam a referenciar o culto (service_id) e marcar avulsos.
--    service_type/date continuam existindo p/ os registros antigos.
-- ---------------------------------------------------------------------------
alter table public.crachas_checkins
  add column if not exists service_id uuid references public.crachas_services (id) on delete set null,
  add column if not exists is_walkin  boolean not null default false;

create index if not exists crachas_checkins_service_idx on public.crachas_checkins (service_id);
