-- Migración 5: "Mis alimentos" (alimentos y productos propios de cada persona,
-- incluidos los escaneados por código de barras). Valores por 100 g.

create table public.alimentos_propios (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre      text not null check (char_length(nombre) between 1 and 80),
  marca       text check (char_length(marca) <= 40),
  codigo      text check (codigo ~ '^([0-9]{8}|[0-9]{12,14})$'),
  kcal        integer not null check (kcal between 0 and 900),
  proteina_g  numeric(4,1) not null check (proteina_g between 0 and 100),
  carbos_g    numeric(4,1) not null check (carbos_g between 0 and 100),
  grasas_g    numeric(4,1) not null check (grasas_g between 0 and 100),
  porcion_nombre text check (char_length(porcion_nombre) <= 40),
  porcion_g   integer check (porcion_g between 1 and 2000),
  creado_en   timestamptz not null default now(),
  check (proteina_g + carbos_g + grasas_g <= 100)
);
-- Un mismo código de barras una sola vez por persona.
create unique index alimentos_propios_codigo_idx on public.alimentos_propios (user_id, codigo) where codigo is not null;
create index alimentos_propios_user_idx on public.alimentos_propios (user_id, nombre);

alter table public.alimentos_propios enable row level security;
create policy alimentos_propios_propio on public.alimentos_propios for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.alimentos_propios from anon;
grant select, insert, update, delete on public.alimentos_propios to authenticated;
