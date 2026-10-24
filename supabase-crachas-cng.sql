-- Migração para o CNG (Conferência Nova Geração) + WhatsApp.
-- Rode no SQL editor do Supabase (projeto crachás: ooezolhjmehsfgrwzlka).

-- 1) WhatsApp do voluntário (facilita cobrar o check-out dos atrasados).
alter table public.crachas_volunteers
  add column if not exists whatsapp text;

-- 2) Libera o service_type para além dos dois cultos de domingo, para que
--    as sessões do CNG (vindas da escala de voluntários) possam ser gravadas.
alter table public.crachas_checkins
  drop constraint if exists crachas_checkins_service_type_check;
