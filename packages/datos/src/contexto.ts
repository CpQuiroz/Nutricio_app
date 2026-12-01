import { resumirSemana, sumarDias, type Perfil, type ResumenSemana } from '@nutri/core';
import type { Repositorio } from './repositorio';

/** Junta los datos de los últimos 7 días que necesita el motor de reglas. */
export async function cargarResumen(repo: Repositorio, perfil: Perfil, hoy: string): Promise<ResumenSemana> {
  const desde = sumarDias(hoy, -6);
  const [comidas, sesiones, recuperacion, pesos, pref] = await Promise.all([
    repo.listarComidas(desde, hoy),
    repo.listarSesiones(desde, hoy),
    repo.listarRecuperacion(desde, hoy),
    repo.listarPesos(sumarDias(hoy, -14)),
    repo.obtenerPreferencias(),
  ]);
  return resumirSemana({ hoy, perfil, comidas, sesiones, recuperacion, pesos, planAlimentacion: pref?.planAlimentacion, ajuste: pref?.ajuste ?? null, programa: pref?.programa });
}

export const PERFIL_INICIAL: Perfil = {
  pesoKg: 75,
  alturaCm: 172,
  edad: 30,
  sexo: 'm',
  plazoMeses: 3,
  ritmo: 'moderado',
  deporte: 'crossfit',
  diasSemana: [true, false, true, true, false, true, false],
};
