-- Migração: registro de entrada na igreja (substitui o caderno de papel da portaria).
-- A pessoa lê o QR code na entrada → iirbrasil.com.br/entrada → digita o nome.
-- Rode no SQL editor do Supabase (projeto crachás: ooezolhjmehsfgrwzlka).
-- É idempotente — pode rodar mais de uma vez sem erro.

create table if not exists public.crachas_entradas (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 2 and 80),
  entered_at  timestamptz not null default now(),
  -- dia no fuso de Brasília, pra filtrar "quem entrou hoje" sem conta de fuso
  date        date not null default (now() at time zone 'America/Sao_Paulo')::date
);

create index if not exists crachas_entradas_date_idx
  on public.crachas_entradas (date, entered_at desc);

-- Acesso só pelo servidor (service role). Sem policies = anon/auth não leem nem escrevem.
alter table public.crachas_entradas enable row level security;
