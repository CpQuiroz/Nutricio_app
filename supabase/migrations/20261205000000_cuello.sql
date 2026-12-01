-- Migración 6: medida de cuello, para estimar la grasa corporal con el método
-- de la Marina de EE.UU. (cintura, cuello, altura y, en mujeres, cadera).
alter table public.medidas
  add column if not exists cuello_cm numeric(4,1) check (cuello_cm between 20 and 70);
