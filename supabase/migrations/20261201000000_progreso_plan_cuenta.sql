-- Migración 2: progreso (medidas y fotos), plan de comidas, lista de compras,
-- marcas personales (cargas por ejercicio) y borrado de cuenta.

-- ─── Cargas por ejercicio en cada sesión (para marcas personales) ──
alter table public.sesiones
  add column cargas jsonb not null default '[]'::jsonb check (jsonb_typeof(cargas) = 'array');

-- ─── Medidas corporales ────────────────────────────────────────
create table public.medidas (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  fecha     date not null,
  cintura_cm numeric(4,1) check (cintura_cm between 40 and 200),
  cadera_cm  numeric(4,1) check (cadera_cm between 40 and 200),
  pecho_cm   numeric(4,1) check (pecho_cm between 40 and 200),
  brazo_cm   numeric(4,1) check (brazo_cm between 15 and 70),
  muslo_cm   numeric(4,1) check (muslo_cm between 25 and 100),
  unique (user_id, fecha)
);

-- ─── Fotos de progreso (archivo en Storage, metadatos acá) ─────
create table public.fotos_progreso (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  fecha     date not null,
  -- ruta dentro del bucket: <user_id>/<id>.jpg
  ruta      text not null unique check (char_length(ruta) <= 200),
  creado_en timestamptz not null default now()
);
create index fotos_progreso_user_fecha_idx on public.fotos_progreso (user_id, fecha desc);

-- ─── Plan de comidas semanal y lista de compras ────────────────
create table public.plan_comidas (
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  semana    date not null, -- lunes de la semana
  -- matriz 7 días × 4 momentos con ids de receta o null
  plan      jsonb not null check (jsonb_typeof(plan) = 'array'),
  -- claves de ingredientes ya comprados
  comprados text[] not null default '{}',
  actualizado_en timestamptz not null default now(),
  primary key (user_id, semana)
);

-- ─── RLS ───────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['medidas', 'fotos_progreso', 'plan_comidas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',
      t || '_propio', t
    );
  end loop;
end $$;
revoke all on public.medidas, public.fotos_progreso, public.plan_comidas from anon;

-- ─── Storage: bucket privado, cada usuario solo en su carpeta ──
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-progreso', 'fotos-progreso', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy fotos_progreso_leer on storage.objects for select to authenticated
  using (bucket_id = 'fotos-progreso' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy fotos_progreso_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos-progreso' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy fotos_progreso_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'fotos-progreso' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ─── Borrar mi cuenta ──────────────────────────────────────────
-- Requisito de App Store y Google Play: borrar la cuenta desde la app.
-- Borra el usuario de auth; todas las tablas caen por ON DELETE CASCADE.
-- Las fotos de Storage las borra el cliente ANTES de llamar a esta función
-- (Storage no se puede vaciar desde SQL de forma soportada).
create or replace function public.borrar_mi_cuenta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Sin sesión' using errcode = '28000';
  end if;
  delete from auth.users where id = uid;
end;
$$;
revoke all on function public.borrar_mi_cuenta() from public, anon;
grant execute on function public.borrar_mi_cuenta() to authenticated;
