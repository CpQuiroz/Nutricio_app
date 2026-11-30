-- Migración 3: preferencias del cuestionario y nuevos ritmos (mantener, volumen).

create table public.preferencias (
  user_id        uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  -- respuestas del cuestionario, plan de alimentación y programa elegidos (ver Preferencias en core)
  datos          jsonb not null check (jsonb_typeof(datos) = 'object'),
  actualizado_en timestamptz not null default now()
);
alter table public.preferencias enable row level security;
create policy preferencias_propio on public.preferencias for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.preferencias from anon;

alter table public.perfiles drop constraint if exists perfiles_ritmo_check;
alter table public.perfiles add constraint perfiles_ritmo_check
  check (ritmo in ('suave', 'moderado', 'agresivo', 'mantener', 'volumen'));
