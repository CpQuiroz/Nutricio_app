-- Migración 7: datos importados de Health Connect (Android).
-- Variabilidad cardíaca (RMSSD) de relojes y pulseras, y % de grasa de básculas.
alter table public.recuperacion
  add column if not exists hrv_ms numeric(5,1) check (hrv_ms between 5 and 300);
alter table public.medidas
  add column if not exists grasa_bascula_pct numeric(4,1) check (grasa_bascula_pct between 3 and 70);
