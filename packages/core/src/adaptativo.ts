import { sumarDias } from './fechas';
import { calcularPlan, formatearNumero, KCAL_POR_KG_GRASA, PISO_KCAL, type AjusteGasto, type Plan } from './nutricion';
import type { Comida, Perfil, PlanAlimentacionId, RegistroPeso } from './tipos';

// Plan adaptativo: estima tu gasto real de calorías con lo que comes y cómo
// cambia tu peso, y propone ajustar la meta una vez por semana.
//
// Método (balance energético):
//   gasto ≈ ingesta promedio − (cambio de peso de tendencia × 7.700 kcal) / días
// - El peso se suaviza con una media móvil exponencial (α = 0,1 por pesaje),
//   como en "The Hacker's Diet": separa la tendencia del ruido de agua y sal.
//   Si pasan varios días entre pesajes, el peso del nuevo pesaje equivale al
//   de esos días acumulados (1 − 0,9^días), para no quedar rezagada.
// - Solo cuentan días con registro razonablemente completo; si faltan datos o
//   el resultado no es plausible, NO se propone nada y se explica por qué.
// - El resultado se mezcla con la fórmula según cuántos datos hay (confianza).
// - El cambio de meta por semana se limita, y el plan final pasa por los
//   mismos límites de seguridad de calcularPlan (mínimo 1.500/1.200 kcal,
//   déficit ≤ 25 %).

export const ALFA_TENDENCIA = 0.1;
/** Ventana de análisis en días (excluye hoy, que está incompleto). */
export const VENTANA_DIAS = 21;
export const MIN_DIAS_REGISTRADOS = 10;
export const MIN_PESAJES = 3;
export const MIN_DIAS_ENTRE_PESAJES = 10;
/** Límite plausible del gasto observado respecto de la fórmula. */
export const RANGO_PLAUSIBLE = { min: 0.65, max: 1.5 } as const;
/** Cambio máximo de meta por revisión semanal. */
export const PASO_MAX_KCAL = 250;
/** Diferencia mínima para proponer un cambio. */
export const CAMBIO_MIN_KCAL = 50;
export const DIAS_ENTRE_REVISIONES = 7;

export interface PuntoTendencia {
  fecha: string;
  /** Peso registrado ese día (null si no hubo pesaje). */
  pesoKg: number | null;
  tendencia: number;
}

/** Serie diaria desde el primer pesaje hasta `hasta` (o el último pesaje). */
export function tendenciaPeso(pesos: readonly Pick<RegistroPeso, 'fecha' | 'pesoKg'>[], hasta?: string): PuntoTendencia[] {
  const orden = [...pesos].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const primero = orden[0];
  if (!primero) return [];
  const porFecha = new Map(orden.map((p) => [p.fecha, p.pesoKg]));
  const fin = hasta ?? orden.at(-1)!.fecha;
  const serie: PuntoTendencia[] = [];
  let t = primero.pesoKg;
  let dias = 1;
  for (let f = primero.fecha; f <= fin; f = sumarDias(f, 1)) {
    const w = porFecha.get(f) ?? null;
    if (w !== null) {
      t = t + (1 - (1 - ALFA_TENDENCIA) ** dias) * (w - t);
      dias = 1;
    } else dias++;
    serie.push({ fecha: f, pesoKg: w, tendencia: Math.round(t * 100) / 100 });
  }
  return serie;
}

export type EstadoEstimacion = 'ok' | 'faltan_datos' | 'inconsistente';
export type Confianza = 'baja' | 'media' | 'alta';

export interface EstimacionGasto {
  estado: EstadoEstimacion;
  /** Explicación en palabras simples (siempre presente). */
  motivo: string;
  desde: string;
  hasta: string;
  diasRegistrados: number;
  diasIncompletos: number;
  pesajes: number;
  ingestaPromedio: number | null;
  /** Cambio de la tendencia de peso en la ventana (kg; negativo = bajó). */
  cambioTendenciaKg: number | null;
  gastoFormula: number;
  gastoObservado: number | null;
  /** Gasto final (observado mezclado con fórmula según confianza); null si no hay estimación. */
  gasto: number | null;
  confianza: Confianza | null;
}

export interface DatosEstimacion {
  hoy: string;
  perfil: Perfil;
  comidas: readonly Pick<Comida, 'fecha' | 'kcal'>[];
  pesos: readonly Pick<RegistroPeso, 'fecha' | 'pesoKg'>[];
}

const redondear10 = (n: number) => Math.round(n / 10) * 10;

/** Un día cuenta como registrado si tiene al menos este total (evita días a medio anotar). */
export function umbralDiaCompleto(perfil: Perfil): number {
  return Math.max(800, Math.round(PISO_KCAL[perfil.sexo] * 0.6));
}

export function estimarGasto(d: DatosEstimacion): EstimacionGasto {
  const hasta = sumarDias(d.hoy, -1);
  const desde = sumarDias(d.hoy, -VENTANA_DIAS);
  const gastoFormula = calcularPlan(d.perfil).gasto;
  const base = { desde, hasta, gastoFormula, gastoObservado: null, gasto: null, confianza: null } as const;

  const porDia = new Map<string, number>();
  for (const c of d.comidas) if (c.fecha >= desde && c.fecha <= hasta) porDia.set(c.fecha, (porDia.get(c.fecha) ?? 0) + c.kcal);
  const umbral = umbralDiaCompleto(d.perfil);
  const completos = [...porDia.values()].filter((k) => k >= umbral);
  const diasIncompletos = porDia.size - completos.length;
  const ingestaPromedio = completos.length ? Math.round(completos.reduce((a, b) => a + b, 0) / completos.length) : null;

  const pesosVentana = d.pesos.filter((p) => p.fecha >= desde && p.fecha <= hasta).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const comun = { ...base, diasRegistrados: completos.length, diasIncompletos, pesajes: pesosVentana.length, ingestaPromedio };

  const faltan: string[] = [];
  if (completos.length < MIN_DIAS_REGISTRADOS) faltan.push(`registra tus comidas completas al menos ${MIN_DIAS_REGISTRADOS} días (llevas ${completos.length} de los últimos ${VENTANA_DIAS})`);
  const primerPesaje = pesosVentana[0];
  const ultimoPesaje = pesosVentana.at(-1);
  const spanPesajes = primerPesaje && ultimoPesaje ? diasEntre(primerPesaje.fecha, ultimoPesaje.fecha) : 0;
  if (pesosVentana.length < MIN_PESAJES || spanPesajes < MIN_DIAS_ENTRE_PESAJES) {
    faltan.push(`pésate al menos ${MIN_PESAJES} veces repartidas en ${MIN_DIAS_ENTRE_PESAJES} días o más (llevas ${pesosVentana.length})`);
  }
  if (faltan.length || !primerPesaje || !ultimoPesaje || ingestaPromedio === null) {
    return { ...comun, estado: 'faltan_datos', cambioTendenciaKg: null, motivo: `Para medir tu gasto real: ${faltan.join('; ')}.` };
  }

  // Tendencia calculada con todo el historial (no solo la ventana) para que el inicio no dependa de un pesaje suelto.
  const serie = tendenciaPeso(d.pesos.filter((p) => p.fecha <= hasta), hasta);
  const tInicio = serie.find((p) => p.fecha === primerPesaje.fecha)?.tendencia ?? primerPesaje.pesoKg;
  const tFin = serie.find((p) => p.fecha === ultimoPesaje.fecha)?.tendencia ?? ultimoPesaje.pesoKg;
  const cambio = Math.round((tFin - tInicio) * 100) / 100;
  const observado = Math.round(ingestaPromedio - (cambio * KCAL_POR_KG_GRASA) / spanPesajes);

  if (observado < gastoFormula * RANGO_PLAUSIBLE.min || observado > gastoFormula * RANGO_PLAUSIBLE.max) {
    return {
      ...comun,
      estado: 'inconsistente',
      cambioTendenciaKg: cambio,
      gastoObservado: observado,
      motivo: `El cálculo da ${formatearNumero(observado)} kcal, muy lejos de lo esperable para ti (${formatearNumero(gastoFormula)} kcal). Lo más común es que falten comidas por anotar o que el peso cambie por agua. No ajustamos nada: sigue registrando y lo revisamos la próxima semana.`,
    };
  }

  // Confianza: cuánto de la ventana tiene datos (comidas y pesajes).
  const coberturaComidas = Math.min(1, completos.length / VENTANA_DIAS);
  const coberturaPeso = Math.min(1, pesosVentana.length / 7);
  const peso = Math.round(coberturaComidas * coberturaPeso * 100) / 100;
  const confianza: Confianza = peso >= 0.75 ? 'alta' : peso >= 0.45 ? 'media' : 'baja';
  const gasto = redondear10(peso * observado + (1 - peso) * gastoFormula);

  return {
    ...comun,
    estado: 'ok',
    cambioTendenciaKg: cambio,
    gastoObservado: observado,
    gasto,
    confianza,
    motivo: `Comiste en promedio ${formatearNumero(ingestaPromedio)} kcal en ${completos.length} días registrados y tu peso de tendencia ${cambio === 0 ? 'se mantuvo' : `${cambio < 0 ? 'bajó' : 'subió'} ${formatearNumero(Math.abs(cambio), 2)} kg`} en ${spanPesajes} días. Eso indica un gasto de unas ${formatearNumero(observado)} kcal.`,
  };
}

export function diasEntre(a: string, b: string): number {
  let n = 0;
  for (let f = a; f < b; f = sumarDias(f, 1)) n++;
  return n;
}

export type EstadoRevision = 'no_toca' | 'sin_datos' | 'sin_cambio' | 'propuesta';

export interface RevisionSemanal {
  estado: EstadoRevision;
  estimacion: EstimacionGasto;
  planActual: Plan;
  /** Plan con el ajuste propuesto (solo en estado "propuesta"). */
  planPropuesto: Plan | null;
  /** Ajuste a guardar en preferencias si la persona acepta. */
  ajustePropuesto: AjusteGasto | null;
  diferenciaKcal: number;
  /** Fecha desde la que se puede hacer la próxima revisión (en estado "no_toca"). */
  proximaRevision: string | null;
  texto: string;
}

export interface DatosRevision extends DatosEstimacion {
  planAlimentacion?: PlanAlimentacionId;
  ajuste?: AjusteGasto | null;
  ultimaRevision?: string | null;
}

export function revisionSemanal(d: DatosRevision): RevisionSemanal {
  const ajusteActual = d.ajuste ?? null;
  const planActual = calcularPlan(d.perfil, d.planAlimentacion, ajusteActual);
  const estimacion = estimarGasto(d);
  const proxima = d.ultimaRevision ? sumarDias(d.ultimaRevision, DIAS_ENTRE_REVISIONES) : null;
  const vacia = { estimacion, planActual, planPropuesto: null, ajustePropuesto: null, diferenciaKcal: 0 };

  if (proxima && d.hoy < proxima) {
    return { ...vacia, estado: 'no_toca', proximaRevision: proxima, texto: `Tu próxima revisión semanal es el ${proxima}.` };
  }
  if (estimacion.estado !== 'ok' || estimacion.gasto === null) {
    return { ...vacia, estado: 'sin_datos', proximaRevision: null, texto: estimacion.motivo };
  }

  // Paso acotado: el gasto que usa el plan no se mueve más de PASO_MAX_KCAL por semana.
  const gastoActual = planActual.gasto;
  const objetivo = Math.min(gastoActual + PASO_MAX_KCAL, Math.max(gastoActual - PASO_MAX_KCAL, estimacion.gasto));
  const ajustePropuesto: AjusteGasto = { gasto: objetivo, gastoFormula: estimacion.gastoFormula, fecha: d.hoy };
  const planPropuesto = calcularPlan(d.perfil, d.planAlimentacion, ajustePropuesto);
  const diferenciaKcal = planPropuesto.kcalObjetivo - planActual.kcalObjetivo;

  if (Math.abs(diferenciaKcal) < CAMBIO_MIN_KCAL) {
    return {
      ...vacia,
      estado: 'sin_cambio',
      ajustePropuesto,
      proximaRevision: null,
      texto: `${estimacion.motivo} Tu meta actual (${formatearNumero(planActual.kcalObjetivo)} kcal) ya calza con tu gasto: no hace falta cambiarla.`,
    };
  }
  const recortado = objetivo !== estimacion.gasto ? ` Subimos o bajamos como máximo ${PASO_MAX_KCAL} kcal por semana para que el cambio sea gradual.` : '';
  return {
    estimacion,
    planActual,
    planPropuesto,
    ajustePropuesto,
    diferenciaKcal,
    estado: 'propuesta',
    proximaRevision: null,
    texto: `${estimacion.motivo} Te proponemos ${diferenciaKcal > 0 ? 'subir' : 'bajar'} tu meta de ${formatearNumero(planActual.kcalObjetivo)} a ${formatearNumero(planPropuesto.kcalObjetivo)} kcal.${recortado}`,
  };
}
