-- Workbook PDL "O Líder Diante do Espelho" — respostas.
-- Rode no SQL editor do Supabase. Idempotente.

create table if not exists public.pdl_workbook_responses (
  id          uuid primary key default gen_random_uuid(),
  name        text,
  area        text,
  total       int,
  answers     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists pdl_workbook_created_idx
  on public.pdl_workbook_responses (created_at desc);
