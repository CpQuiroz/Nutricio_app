import {
  CAMPOS_MEDIDA,
  combinarRecuperacion,
  pasosPorDia,
  promedioPorDia,
  RANGOS_SALUD,
  suenoPorDia,
  sumarDias,
  ultimoPorDia,
  type MuestraInstante,
  type MuestraIntervalo,
} from '@nutri/core';
import type { Repositorio } from './repositorio';

/** Lecturas crudas de Health Connect (las obtiene el teléfono). */
export interface LecturasSalud {
  pesos: MuestraInstante[];
  grasa: MuestraInstante[];
  pasos: MuestraIntervalo[];
  sueno: Pick<MuestraIntervalo, 'inicio' | 'fin'>[];
  hrv: MuestraInstante[];
}

export interface ResumenImportacion {
  pesos: number;
  diasRecuperacion: number;
  mediciones: number;
}

export const DIAS_IMPORTACION = 30;

/**
 * Guarda lo leído de Health Connect sin pisar lo que la persona anotó a mano:
 * pesos solo en días sin peso; sueño y pasos solo si están vacíos; la
 * variabilidad cardíaca y el % de grasa de báscula vienen solo de dispositivos.
 */
export async function importarSalud(repo: Repositorio, hoy: string, l: LecturasSalud): Promise<ResumenImportacion> {
  const desde = sumarDias(hoy, -DIAS_IMPORTACION);
  const enRango = (f: string) => f >= desde && f <= hoy;
  const [pesosExistentes, recs, medidas] = await Promise.all([repo.listarPesos(desde), repo.listarRecuperacion(desde, hoy), repo.listarMedidas()]);
  const resumen: ResumenImportacion = { pesos: 0, diasRecuperacion: 0, mediciones: 0 };

  const conPeso = new Set(pesosExistentes.map((p) => p.fecha));
  for (const [fecha, kg] of ultimoPorDia(l.pesos, RANGOS_SALUD.pesoKg)) {
    if (!enRango(fecha) || conPeso.has(fecha)) continue;
    await repo.guardarPeso(fecha, kg);
    resumen.pesos++;
  }

  const pasos = pasosPorDia(l.pasos);
  const sueno = suenoPorDia(l.sueno);
  const hrv = promedioPorDia(l.hrv, RANGOS_SALUD.hrvMs);
  const dias = new Set([...pasos.keys(), ...sueno.keys(), ...hrv.keys()].filter(enRango));
  for (const fecha of [...dias].sort()) {
    const nuevo = combinarRecuperacion(recs.find((r) => r.fecha === fecha), fecha, { pasos: pasos.get(fecha), suenoH: sueno.get(fecha), hrvMs: hrv.get(fecha) });
    if (!nuevo) continue;
    await repo.guardarRecuperacion(nuevo);
    resumen.diasRecuperacion++;
  }

  for (const [fecha, pct] of ultimoPorDia(l.grasa, RANGOS_SALUD.grasaPct)) {
    if (!enRango(fecha)) continue;
    const m = medidas.find((x) => x.fecha === fecha);
    if (m?.grasaBasculaPct === pct) continue;
    const valores = Object.fromEntries(CAMPOS_MEDIDA.map((c) => [c.k, m?.[c.k] ?? null])) as Record<(typeof CAMPOS_MEDIDA)[number]['k'], number | null>;
    await repo.guardarMedida(fecha, { ...valores, grasaBasculaPct: pct });
    resumen.mediciones++;
  }
  return resumen;
}
