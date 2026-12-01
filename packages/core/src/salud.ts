import { aISO, sumarDias } from './fechas';
import type { Recuperacion } from './tipos';

// Datos de Health Connect (Android) → datos de la app. Funciones puras: el
// teléfono lee los registros y estas funciones los agrupan por día local.
// Reglas: no se inventa nada, no se pisa lo que la persona anotó a mano y se
// descartan valores fuera de rango.

export interface MuestraInstante { fecha: Date; valor: number }
export interface MuestraIntervalo { inicio: Date; fin: Date; valor: number }

/** Rangos aceptados (iguales a los de la base de datos). */
export const RANGOS_SALUD = {
  pesoKg: { min: 35, max: 250 },
  grasaPct: { min: 3, max: 70 },
  pasos: { min: 0, max: 100_000 },
  suenoH: { min: 0, max: 16 },
  hrvMs: { min: 5, max: 300 },
} as const;

const dentro = (v: number, r: { min: number; max: number }) => Number.isFinite(v) && v >= r.min && v <= r.max;
const dia = (d: Date) => aISO(d);

/** Último valor de cada día (p. ej. peso o % de grasa: la última medición del día). */
export function ultimoPorDia(muestras: readonly MuestraInstante[], rango: { min: number; max: number }): Map<string, number> {
  const m = new Map<string, { t: number; v: number }>();
  for (const s of muestras) {
    if (!dentro(s.valor, rango)) continue;
    const k = dia(s.fecha);
    const prev = m.get(k);
    if (!prev || s.fecha.getTime() > prev.t) m.set(k, { t: s.fecha.getTime(), v: Math.round(s.valor * 10) / 10 });
  }
  return new Map([...m].map(([k, x]) => [k, x.v]));
}

/** Promedio de cada día (p. ej. variabilidad cardíaca de varias lecturas nocturnas). */
export function promedioPorDia(muestras: readonly MuestraInstante[], rango: { min: number; max: number }): Map<string, number> {
  const m = new Map<string, number[]>();
  for (const s of muestras) if (dentro(s.valor, rango)) m.set(dia(s.fecha), [...(m.get(dia(s.fecha)) ?? []), s.valor]);
  return new Map([...m].map(([k, xs]) => [k, Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10]));
}

/** Pasos por día (suma de intervalos, asignados al día en que terminan). */
export function pasosPorDia(intervalos: readonly MuestraIntervalo[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const s of intervalos) if (s.valor >= 0 && s.fin >= s.inicio) m.set(dia(s.fin), (m.get(dia(s.fin)) ?? 0) + s.valor);
  return new Map([...m].filter(([, v]) => dentro(v, RANGOS_SALUD.pasos)).map(([k, v]) => [k, Math.round(v)]));
}

/** Horas de sueño por noche, asignadas al día en que despertaste. */
export function suenoPorDia(sesiones: readonly Pick<MuestraIntervalo, 'inicio' | 'fin'>[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const s of sesiones) {
    const h = (s.fin.getTime() - s.inicio.getTime()) / 3_600_000;
    if (h <= 0 || h > 16) continue;
    m.set(dia(s.fin), (m.get(dia(s.fin)) ?? 0) + h);
  }
  return new Map([...m].filter(([, h]) => dentro(h, RANGOS_SALUD.suenoH)).map(([k, h]) => [k, Math.round(h * 10) / 10]));
}

/**
 * Combina lo importado con lo existente sin pisar lo anotado a mano: solo
 * completa campos vacíos. La variabilidad cardíaca solo viene de dispositivos.
 */
export function combinarRecuperacion(existente: Recuperacion | undefined, fecha: string, importado: { suenoH?: number; pasos?: number; hrvMs?: number }): Recuperacion | null {
  const base: Recuperacion = existente ?? { fecha, suenoH: null, pasos: null, energia: null, hrvMs: null };
  const nuevo: Recuperacion = {
    ...base,
    suenoH: base.suenoH ?? importado.suenoH ?? null,
    pasos: base.pasos ?? importado.pasos ?? null,
    hrvMs: importado.hrvMs ?? base.hrvMs ?? null,
  };
  const cambio = nuevo.suenoH !== base.suenoH || nuevo.pasos !== base.pasos || (nuevo.hrvMs ?? null) !== (base.hrvMs ?? null);
  return cambio ? nuevo : null;
}

/* ─────────────────── Variabilidad cardíaca para la preparación ─────────────────── */

// Se compara el ln(RMSSD) de hoy con tu propia línea base de 28 días
// (Plews y cols., Int J Sports Physiol Perform 2013): estar dentro de ±0,5
// desviaciones estándar es "normal"; muy por debajo indica más fatiga.

export const MIN_DIAS_BASE_HRV = 7;

export interface EstadoHrv {
  hoyMs: number;
  baseMs: number;
  /** Desviaciones estándar respecto de tu base (negativo = bajo lo habitual). */
  z: number;
  puntaje: number;
  texto: string;
}

export function estadoHrv(recuperacion: readonly Recuperacion[], hoy: string): EstadoHrv | null {
  const hoyMs = recuperacion.find((r) => r.fecha === hoy)?.hrvMs;
  if (hoyMs == null) return null;
  const desde = sumarDias(hoy, -28);
  const base = recuperacion.filter((r) => r.fecha >= desde && r.fecha < hoy && r.hrvMs != null).map((r) => Math.log(r.hrvMs!));
  if (base.length < MIN_DIAS_BASE_HRV) return null;
  const media = base.reduce((a, b) => a + b, 0) / base.length;
  const de = Math.sqrt(base.reduce((a, b) => a + (b - media) ** 2, 0) / Math.max(1, base.length - 1)) || 0.05;
  const z = Math.round(((Math.log(hoyMs) - media) / de) * 100) / 100;
  const puntaje = z >= -0.5 ? 100 : z <= -2 ? 20 : Math.round(100 - ((-0.5 - z) / 1.5) * 80);
  const baseMs = Math.round(Math.exp(media));
  const texto = z >= -0.5
    ? `Tu variabilidad cardíaca (${Math.round(hoyMs)} ms) está en tu rango habitual (${baseMs} ms).`
    : `Tu variabilidad cardíaca (${Math.round(hoyMs)} ms) está bajo tu rango habitual (${baseMs} ms): señal de más fatiga o estrés.`;
  return { hoyMs: Math.round(hoyMs), baseMs, z, puntaje, texto };
}
