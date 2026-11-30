-- Migración 4: permisos explícitos para usuarios con sesión.
-- Los proyectos nuevos de Supabase ya no dan permisos por defecto a las tablas
-- de public; sin esto, la API responde "permission denied". RLS sigue
-- limitando cada fila a su dueño. Idempotente.
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.perfiles, public.registros_peso, public.comidas, public.agua, public.sesiones,
  public.recuperacion, public.mejoras_dia, public.mensajes, public.medidas,
  public.fotos_progreso, public.plan_comidas, public.preferencias
to authenticated;
grant usage, select on all sequences in schema public to authenticated;
