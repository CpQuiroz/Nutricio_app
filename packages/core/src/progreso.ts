import type { Sesion } from './tipos';
import { plantillaPorId } from './rutinas';

// Marcas personales y medidas corporales.

export interface Marca {
  ejercicio: string;
  cargaKg: number;
  fecha: string;
}

/**
 * Mejor carga registrada por ejercicio. Solo cuentan sesiones con al menos una
 * serie hecha de ese ejercicio: anotar una carga sin hacer la serie no es marca.
 */
export function calcularMarcas(sesiones: readonly Sesion[]): Marca[] {
  const mejor = new Map<string, Marca>();
  for (const s of sesiones) {
    const p = plantillaPorId(s.plantillaId);
    if (!p) continue;
    p.ejercicios.forEach((ej, i) => {
      const carga = s.cargas?.[i];
      const hizoAlguna = s.series[i]?.some(Boolean) ?? false;
      if (carga === null || carga === undefined || !hizoAlguna || carga <= 0) return;
      const previa = mejor.get(ej.nombre);
      if (!previa || carga > previa.cargaKg || (carga === previa.cargaKg && s.fecha < previa.fecha)) {
        mejor.set(ej.nombre, { ejercicio: ej.nombre, cargaKg: carga, fecha: s.fecha });
      }
    });
  }
  return [...mejor.values()].sort((a, b) => b.fecha.localeCompare(a.fecha) || a.ejercicio.localeCompare(b.ejercicio, 'es'));
}

/** ¿La carga de hoy supera la mejor marca anterior (de días previos)? */
export function esNuevaMarca(ejercicio: string, carga: number | null | undefined, sesionesPrevias: readonly Sesion[]): boolean {
  if (!carga || carga <= 0) return false;
  const previa = calcularMarcas(sesionesPrevias).find((m) => m.ejercicio === ejercicio);
  return !previa || carga > previa.cargaKg;
}

export type CampoMedida = 'cinturaCm' | 'caderaCm' | 'pechoCm' | 'brazoCm' | 'musloCm' | 'cuelloCm';

export interface Medida {
  id: string;
  fecha: string;
  cinturaCm: number | null;
  caderaCm: number | null;
  pechoCm: number | null;
  brazoCm: number | null;
  musloCm: number | null;
  /** Para estimar la grasa corporal (método de la Marina de EE.UU.). */
  cuelloCm: number | null;
  /** % de grasa medido por una báscula (vía Health Connect), si existe. */
  grasaBasculaPct?: number | null;
}

export const CAMPOS_MEDIDA: { k: CampoMedida; nombre: string; min: number; max: number }[] = [
  { k: 'cinturaCm', nombre: 'Cintura', min: 40, max: 200 },
  { k: 'caderaCm', nombre: 'Cadera', min: 40, max: 200 },
  { k: 'pechoCm', nombre: 'Pecho', min: 40, max: 200 },
  { k: 'brazoCm', nombre: 'Brazo', min: 15, max: 70 },
  { k: 'musloCm', nombre: 'Muslo', min: 25, max: 100 },
  { k: 'cuelloCm', nombre: 'Cuello', min: 20, max: 70 },
];

export function validarMedida(valores: Partial<Record<CampoMedida, string>>): { errores: Partial<Record<CampoMedida, string>>; vacia: boolean } {
  const errores: Partial<Record<CampoMedida, string>> = {};
  let vacia = true;
  for (const c of CAMPOS_MEDIDA) {
    const t = (valores[c.k] ?? '').trim();
    if (!t) continue;
    vacia = false;
    const n = Number(t.replace(',', '.'));
    if (!Number.isFinite(n) || n < c.min || n > c.max) errores[c.k] = `Usa un valor entre ${c.min} y ${c.max} cm.`;
  }
  return { errores, vacia };
}

/** Diferencia de cada medida entre la primera y la última registrada. */
export function cambiosMedidas(medidas: readonly Medida[]): { k: CampoMedida; nombre: string; actual: number; cambio: number | null }[] {
  const orden = [...medidas].sort((a, b) => a.fecha.localeCompare(b.fecha));
  return CAMPOS_MEDIDA.flatMap((c) => {
    const con = orden.filter((m) => m[c.k] !== null);
    const ultima = con.at(-1);
    if (!ultima) return [];
    const primera = con[0]!;
    const actual = ultima[c.k]!;
    return [{ k: c.k, nombre: c.nombre, actual, cambio: con.length > 1 ? Math.round((actual - primera[c.k]!) * 10) / 10 : null }];
  });
}
