import { sumarDias } from './fechas';
import { formatearNumero } from './nutricion';
import { plantillaPorId } from './rutinas';
import { estadoHrv } from './salud';
import type { Recuperacion, Sesion } from './tipos';

// Preparación diaria: una guía de qué tan fuerte entrenar hoy, con datos que
// la app ya tiene (sin pulsera). NO es lo mismo que el puntaje de una pulsera
// como WHOOP, que mide variabilidad cardíaca; esto es una aproximación.
//
// Componentes y su base:
// - Sueño de anoche: adultos 7–9 h (AASM/Sleep Research Society 2015).
// - Energía percibida 1–5: cuestionarios de bienestar usados en deporte
//   (p. ej. índice de Hooper).
// - Carga de entrenamiento: relación carga aguda/crónica (7 días vs. promedio
//   semanal de 28 días). Zona de menor riesgo ≈ 0,8–1,3; sobre 1,5 el riesgo de
//   lesión sube (Gabbett, Br J Sports Med 2016). Carga = minutos de la sesión ×
//   fracción de series hechas.
// - Variabilidad cardíaca (si llega de un reloj vía Health Connect): ln(RMSSD)
//   de hoy frente a tu base de 28 días (Plews y cols. 2013). Ver salud.ts.
// Puntaje = sueño (53 %) y energía (47 %) de hoy (con VFC: 40/30/30), multiplicado por el factor de
// carga (100 % en la zona segura, menos si la carga se dispara).
// Con menos datos, el puntaje usa los componentes disponibles (y lo dice).

export type NivelPreparacion = 'alta' | 'media' | 'baja';

export interface Factor {
  id: 'sueno' | 'energia' | 'carga' | 'hrv';
  nombre: string;
  /** 0–100 */
  puntaje: number;
  texto: string;
}

export interface Preparacion {
  estado: 'ok' | 'sin_datos';
  /** 0–100 (null sin datos). */
  puntaje: number | null;
  nivel: NivelPreparacion | null;
  titulo: string;
  recomendacion: string;
  factores: Factor[];
  /** Relación carga aguda/crónica (null si no hay 3 semanas de historial). */
  ratioCarga: number | null;
  faltan: string[];
}

/** Peso de cada componente del estado de hoy; la carga actúa aparte, solo como factor de riesgo. */
const PESOS = { sueno: 0.53, energia: 0.47 } as const;
/** Con variabilidad cardíaca de un reloj o pulsera (Health Connect). */
const PESOS_CON_HRV = { sueno: 0.4, energia: 0.3, hrv: 0.3 } as const;

/** Minutos efectivos de una sesión: minutos de la plantilla × fracción de series hechas. */
export function cargaSesion(s: Sesion): number {
  if (s.estado !== 'hecha') return 0;
  const minutos = plantillaPorId(s.plantillaId)?.minutos ?? 45;
  const total = s.series.flat().length;
  const hechas = s.series.flat().filter(Boolean).length;
  return Math.round(minutos * (total ? hechas / total : 1));
}

export function puntajeSueno(h: number): number {
  if (h >= 7 && h <= 9) return 100;
  if (h > 9) return Math.max(70, 100 - (h - 9) * 15);
  // Bajo 7 h baja rápido: 6 h ≈ 70, 5 h ≈ 40, 4 h o menos ≈ 10.
  return Math.max(10, Math.round(100 - (7 - h) * 30));
}

export function puntajeRatio(r: number): number {
  if (r >= 0.8 && r <= 1.3) return 100;
  if (r < 0.8) return Math.max(70, Math.round(100 - (0.8 - r) * 75)); // poca carga: descansado, no es riesgo
  if (r <= 1.5) return Math.round(100 - ((r - 1.3) / 0.2) * 40); // 1,3 → 100; 1,5 → 60
  return Math.max(15, Math.round(60 - (r - 1.5) * 90));
}

export function calcularPreparacion(d: { hoy: string; recuperacion: readonly Recuperacion[]; sesiones: readonly Sesion[] }): Preparacion {
  const hoyRec = d.recuperacion.find((r) => r.fecha === d.hoy);
  const factores: Factor[] = [];
  const faltan: string[] = [];

  if (hoyRec?.suenoH != null) {
    const h = hoyRec.suenoH;
    factores.push({ id: 'sueno', nombre: 'Sueño', puntaje: puntajeSueno(h), texto: h >= 7 ? `Dormiste ${formatearNumero(h, 1)} h: dentro de lo recomendado (7 a 9 h).` : `Dormiste ${formatearNumero(h, 1)} h: menos de las 7 h recomendadas.` });
  } else faltan.push('las horas que dormiste anoche');

  if (hoyRec?.energia != null) {
    const e = Math.min(5, Math.max(1, hoyRec.energia));
    factores.push({ id: 'energia', nombre: 'Energía', puntaje: Math.round(((e - 1) / 4) * 100), texto: `Te sientes con energía ${e} de 5.` });
  } else faltan.push('tu energía de hoy');

  const hrv = estadoHrv(d.recuperacion, d.hoy);
  if (hrv) factores.push({ id: 'hrv', nombre: 'Variabilidad cardíaca', puntaje: hrv.puntaje, texto: hrv.texto });

  // Carga: 7 días previos (sin hoy) vs. promedio semanal de los 28 días previos.
  const ayer = sumarDias(d.hoy, -1);
  const en = (desde: string) => d.sesiones.filter((s) => s.fecha >= desde && s.fecha <= ayer).reduce((a, s) => a + cargaSesion(s), 0);
  const aguda = en(sumarDias(d.hoy, -7));
  const cronica28 = en(sumarDias(d.hoy, -28));
  const tieneHistorial = d.sesiones.some((s) => s.estado === 'hecha' && s.fecha <= sumarDias(d.hoy, -21));
  let ratioCarga: number | null = null;
  if (tieneHistorial && cronica28 > 0) {
    ratioCarga = Math.round((aguda / (cronica28 / 4)) * 100) / 100;
    const p = puntajeRatio(ratioCarga);
    const texto = ratioCarga > 1.5
      ? `Esta semana entrenaste bastante más que tu promedio (${formatearNumero(ratioCarga, 2)} veces): sube el riesgo de lesión.`
      : ratioCarga > 1.3 ? `Esta semana entrenaste algo más que tu promedio (${formatearNumero(ratioCarga, 2)} veces).`
      : ratioCarga < 0.8 ? 'Esta semana entrenaste menos que tu promedio: estás descansado.' : 'Tu carga de esta semana está en línea con tu promedio.';
    factores.push({ id: 'carga', nombre: 'Carga de entreno', puntaje: p, texto });
  } else faltan.push('3 semanas de sesiones marcadas en Entrenar (para comparar tu carga)');

  const conHoy = factores.filter((f) => f.id !== 'carga');
  if (!conHoy.length) {
    return { estado: 'sin_datos', puntaje: null, nivel: null, titulo: 'Registra cómo amaneciste', recomendacion: `Para calcular tu preparación de hoy registra ${faltan.slice(0, 2).join(' y ')} en Recuperación (pantalla Hoy).`, factores, ratioCarga, faltan };
  }
  // Estado de hoy (sueño y energía), y la carga solo resta: entrenar "normal" no compensa dormir mal.
  const pesos: Record<string, number> = hrv ? PESOS_CON_HRV : PESOS;
  const sumaPesos = conHoy.reduce((a, f) => a + (pesos[f.id] ?? 0), 0);
  const base = conHoy.reduce((a, f) => a + f.puntaje * (pesos[f.id] ?? 0), 0) / sumaPesos;
  const carga = factores.find((f) => f.id === 'carga');
  let puntaje = Math.round(carga ? (base * carga.puntaje) / 100 : base);
  // Una carga muy alta limita el puntaje aunque hayas dormido bien.
  if (ratioCarga !== null && ratioCarga > 1.5) puntaje = Math.min(puntaje, 60);
  const nivel: NivelPreparacion = puntaje >= 67 ? 'alta' : puntaje >= 34 ? 'media' : 'baja';
  const recomendacion = {
    alta: 'Puedes entrenar según lo planificado.',
    media: 'Entrena, pero más suave: baja la intensidad o haz alrededor de un tercio menos de series.',
    baja: 'Hoy conviene descanso activo: caminar, movilidad o técnica liviana. Si te sientes mal, descansa.',
  }[nivel];
  const titulo = { alta: 'Preparación alta', media: 'Preparación media', baja: 'Preparación baja' }[nivel];
  return { estado: 'ok', puntaje, nivel, titulo, recomendacion, factores, ratioCarga, faltan };
}
