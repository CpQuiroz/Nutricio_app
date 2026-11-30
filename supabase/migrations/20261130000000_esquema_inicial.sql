-- App Nutrición y Entrenamiento — esquema inicial.
-- App personal (un usuario = sus datos). Aislamiento por RLS: cada fila
-- pertenece a `user_id` y solo su dueño la lee o escribe.
-- Correr en un proyecto Supabase NUEVO (no en los de Bitácora).

create extension if not exists pgcrypto;

-- ─── Perfil y metas ─────────────────────────────────────────────
create table public.perfiles (
  user_id      uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  peso_kg      numeric(5,1) not null check (peso_kg between 35 and 250),
  altura_cm    int          not null check (altura_cm between 130 and 230),
  edad         int          not null check (edad between 16 and 90),
  sexo         text         not null check (sexo in ('m', 'f')),
  plazo_meses  int          not null check (plazo_meses in (3, 6)),
  ritmo        text         not null default 'moderado' check (ritmo in ('suave', 'moderado', 'agresivo')),
  deporte      text         not null check (deporte in ('crossfit', 'hyrox', 'artes', 'fuerza')),
  -- lunes..domingo; la cantidad de `true` = días de entrenamiento por semana
  dias_semana  boolean[]    not null default '{t,f,t,t,f,t,f}' check (cardinality(dias_semana) = 7),
  actualizado_en timestamptz not null default now()
);

create table public.registros_peso (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  fecha     date not null,
  peso_kg   numeric(5,1) not null check (peso_kg between 35 and 250),
  creado_en timestamptz not null default now(),
  unique (user_id, fecha)
);

-- ─── Alimentación ───────────────────────────────────────────────
create table public.comidas (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  fecha      date not null,
  momento    text not null check (momento in ('desayuno', 'almuerzo', 'cena', 'snack')),
  nombre     text not null check (char_length(nombre) between 1 and 120),
  kcal       int  not null check (kcal between 0 and 5000),
  proteina_g numeric(5,1) not null default 0 check (proteina_g between 0 and 500),
  carbos_g   numeric(5,1) not null default 0 check (carbos_g between 0 and 800),
  grasas_g   numeric(5,1) not null default 0 check (grasas_g between 0 and 400),
  creado_en  timestamptz not null default now()
);
create index comidas_user_fecha_idx on public.comidas (user_id, fecha);

create table public.agua (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  fecha   date not null,
  vasos   int  not null check (vasos between 0 and 20),
  primary key (user_id, fecha)
);

-- ─── Entrenamiento ──────────────────────────────────────────────
create table public.sesiones (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  fecha        date not null,
  estado       text not null check (estado in ('pendiente', 'hecha', 'descanso')),
  plantilla_id text not null check (char_length(plantilla_id) <= 60),
  -- matriz ejercicio × serie de booleanos; la forma la define la plantilla
  series       jsonb not null default '[]'::jsonb check (jsonb_typeof(series) = 'array'),
  actualizado_en timestamptz not null default now(),
  unique (user_id, fecha)
);

-- ─── Recuperación (sueño, pasos, energía) ───────────────────────
create table public.recuperacion (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  fecha   date not null,
  sueno_h numeric(3,1) check (sueno_h between 0 and 16),
  pasos   int          check (pasos between 0 and 100000),
  energia int          check (energia between 1 and 5),
  primary key (user_id, fecha)
);

-- ─── Asistente ──────────────────────────────────────────────────
create table public.mejoras_dia (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  fecha   date not null,
  hechas  boolean[] not null default '{f,f,f}' check (cardinality(hechas) = 3),
  primary key (user_id, fecha)
);

create table public.mensajes (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  rol       text not null check (rol in ('usuario', 'asistente')),
  texto     text not null check (char_length(texto) between 1 and 4000),
  creado_en timestamptz not null default now()
);
create index mensajes_user_creado_idx on public.mensajes (user_id, creado_en desc);

-- ─── RLS: cada usuario ve y escribe solo lo suyo ────────────────
-- `(select auth.uid())` se evalúa una vez por consulta (recomendación de Supabase).
do $$
declare t text;
begin
  foreach t in array array['perfiles', 'registros_peso', 'comidas', 'agua', 'sesiones', 'recuperacion', 'mejoras_dia', 'mensajes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',
      t || '_propio', t
    );
  end loop;
end $$;

-- El rol anónimo no necesita nada: sin sesión no hay datos.
revoke all on public.perfiles, public.registros_peso, public.comidas, public.agua, public.sesiones,
  public.recuperacion, public.mejoras_dia, public.mensajes from anon;
