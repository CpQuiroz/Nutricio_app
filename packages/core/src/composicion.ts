import type { Medida } from './progreso';
import type { RegistroPeso, Sexo } from './tipos';

// Composición corporal estimada con el método de la Marina de EE.UU.
// (Hodgdon y Beckett, 1984): cintura, cuello, altura y, en mujeres, cadera.
// Error típico frente a DEXA de ±3 a 4 puntos de % de grasa: es una
// estimación para ver la tendencia, no un diagnóstico.
//
// Hombres:  %G = 86,010·log10(cintura − cuello) − 70,041·log10(altura) + 36,76
// Mujeres:  %G = 163,205·log10(cintura + cadera − cuello) − 97,684·log10(altura) − 78,387
// (medidas en pulgadas)

export const MARGEN_ERROR_GRASA = 4;

export interface Composicion {
  fecha: string;
  grasaPct: number;
  /** Solo si hay un peso cercano (±7 días). */
  pesoKg: number | null;
  grasaKg: number | null;
  magraKg: number | null;
}

const pulg = (cm: number) => cm / 2.54;

export function grasaMarina(d: { sexo: Sexo; alturaCm: number; cinturaCm: number; cuelloCm: number; caderaCm?: number | null }): number | null {
  const altura = pulg(d.alturaCm);
  let pct: number;
  if (d.sexo === 'm') {
    const dif = pulg(d.cinturaCm) - pulg(d.cuelloCm);
    if (dif <= 0) return null;
    pct = 86.01 * Math.log10(dif) - 70.041 * Math.log10(altura) + 36.76;
  } else {
    if (!d.caderaCm) return null;
    const suma = pulg(d.cinturaCm) + pulg(d.caderaCm) - pulg(d.cuelloCm);
    if (suma <= 0) return null;
    pct = 163.205 * Math.log10(suma) - 97.684 * Math.log10(altura) - 78.387;
  }
  // Fuera de este rango la fórmula no es confiable (medidas mal tomadas).
  if (!Number.isFinite(pct) || pct < 3 || pct > 60) return null;
  return Math.round(pct * 10) / 10;
}

/** Qué medidas faltan para estimar la grasa corporal. */
export function faltanParaComposicion(sexo: Sexo, m: Pick<Medida, 'cinturaCm' | 'cuelloCm' | 'caderaCm'> | null): string[] {
  const f: string[] = [];
  if (!m?.cinturaCm) f.push('cintura');
  if (!m?.cuelloCm) f.push('cuello');
  if (sexo === 'f' && !m?.caderaCm) f.push('cadera');
  return f;
}

/** Serie de composición por cada medición completa, con el peso más cercano (±7 días). */
export function serieComposicion(d: { sexo: Sexo; alturaCm: number; medidas: readonly Medida[]; pesos: readonly Pick<RegistroPeso, 'fecha' | 'pesoKg'>[] }): Composicion[] {
  const dias = (a: string, b: string) => Math.abs((Date.parse(a) - Date.parse(b)) / 86_400_000);
  return [...d.medidas]
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .flatMap((m) => {
      if (!m.cinturaCm || !m.cuelloCm) return [];
      const g = grasaMarina({ sexo: d.sexo, alturaCm: d.alturaCm, cinturaCm: m.cinturaCm, cuelloCm: m.cuelloCm, caderaCm: m.caderaCm });
      if (g === null) return [];
      const cercano = [...d.pesos].filter((p) => dias(p.fecha, m.fecha) <= 7).sort((a, b) => dias(a.fecha, m.fecha) - dias(b.fecha, m.fecha))[0];
      const pesoKg = cercano?.pesoKg ?? null;
      const grasaKg = pesoKg === null ? null : Math.round(pesoKg * g) / 100;
      return [{ fecha: m.fecha, grasaPct: g, pesoKg, grasaKg: grasaKg === null ? null : Math.round(grasaKg * 10) / 10, magraKg: pesoKg === null || grasaKg === null ? null : Math.round((pesoKg - grasaKg) * 10) / 10 }];
    });
}
