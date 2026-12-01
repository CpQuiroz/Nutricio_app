import type { Perfil, PlanAlimentacionId, Plazo, Ritmo, Sexo } from './tipos';

// Cálculo nutricional. Funciones puras: sin fechas, sin red, sin estado.
//
// Fuentes de las constantes:
// - Tasa metabólica basal: Mifflin-St Jeor (1990).
// - Factor de actividad: 1,2 (sedentario) + 0,075 por día de entrenamiento a la
//   semana. 0 días = 1,2; 4 días = 1,5; 7 días = 1,725 (rango clásico
//   sedentario → muy activo).
// - 7.700 kcal ≈ 1 kg de grasa corporal.
// - Proteína 2,0 g/kg para déficit con entrenamiento de fuerza; grasas mínimo
//   0,8 g/kg; el resto, carbohidratos.

export const PISO_KCAL: Record<Sexo, number> = { m: 1500, f: 1200 };
/** Negativo = superávit (volumen). */
export const DEFICIT_POR_RITMO: Record<Ritmo, number> = { suave: 300, moderado: 450, agresivo: 700, mantener: 0, volumen: -250 };
/** Déficit máximo seguro como fracción del gasto total. */
export const DEFICIT_MAX_FRACCION = 0.25;
export const KCAL_POR_KG_GRASA = 7700;
export const PROTEINA_G_POR_KG = 2.0;
export const GRASA_G_POR_KG = 0.8;
export const GRASA_G_POR_KG_MIN = 0.6;

export const LIMITES = {
  pesoKg: { min: 35, max: 250 },
  alturaCm: { min: 130, max: 230 },
  edad: { min: 16, max: 90 },
  diasEntreno: { min: 0, max: 7 },
} as const;

export type CodigoAviso = 'piso_kcal' | 'deficit_excesivo' | 'menor_de_edad' | 'gasto_medido_distinto';

/**
 * Gasto medido con tus datos reales (ver adaptativo.ts), aceptado en una
 * revisión semanal. Se guarda junto al gasto de la fórmula de ese momento para
 * escalarlo si después cambian tu peso o tus días de entreno.
 */
export interface AjusteGasto {
  gasto: number;
  gastoFormula: number;
  /** Fecha (YYYY-MM-DD) en que se aceptó. */
  fecha: string;
}

/** Factor máximo entre el gasto medido y el de la fórmula que se acepta usar. */
export const AJUSTE_FACTOR = { min: 0.7, max: 1.4 } as const;

export interface Aviso {
  codigo: CodigoAviso;
  texto: string;
}

export interface Plan {
  tmb: number;
  factorActividad: number;
  /** Gasto usado para el plan: el medido (si hay ajuste) o el de la fórmula. */
  gasto: number;
  /** Gasto según la fórmula Mifflin-St Jeor × actividad. */
  gastoFormula: number;
  fuenteGasto: 'formula' | 'medido';
  deficitPedido: number;
  deficitAplicado: number;
  kcalObjetivo: number;
  piso: number;
  proteinaG: number;
  grasasG: number;
  carbosG: number;
  semanas: number;
  perdidaEstimadaKg: number;
  avisos: Aviso[];
}

export function tasaMetabolicaBasal(pesoKg: number, alturaCm: number, edad: number, sexo: Sexo): number {
  return 10 * pesoKg + 6.25 * alturaCm - 5 * edad + (sexo === 'm' ? 5 : -161);
}

export function factorActividad(diasEntreno: number): number {
  const dias = Math.min(LIMITES.diasEntreno.max, Math.max(0, Math.round(diasEntreno)));
  return 1.2 + dias * 0.075;
}

export function contarDias(diasSemana: readonly boolean[]): number {
  return diasSemana.filter(Boolean).length;
}

export function ritmoPorDefecto(plazo: Plazo): Ritmo {
  return plazo === 3 ? 'moderado' : 'suave';
}

const redondear10 = (n: number) => Math.round(n / 10) * 10;

/** Gasto medido escalado al perfil actual, acotado a ±AJUSTE_FACTOR de la fórmula. */
export function gastoAjustado(ajuste: AjusteGasto, gastoFormulaActual: number): number {
  const escalado = ajuste.gastoFormula > 0 ? (ajuste.gasto * gastoFormulaActual) / ajuste.gastoFormula : gastoFormulaActual;
  return Math.min(gastoFormulaActual * AJUSTE_FACTOR.max, Math.max(gastoFormulaActual * AJUSTE_FACTOR.min, escalado));
}

export function calcularPlan(perfil: Perfil, planAlimentacion: PlanAlimentacionId = 'flexible', ajuste: AjusteGasto | null = null): Plan {
  const tmb = tasaMetabolicaBasal(perfil.pesoKg, perfil.alturaCm, perfil.edad, perfil.sexo);
  const factor = factorActividad(contarDias(perfil.diasSemana));
  const gastoFormula = tmb * factor;
  const gasto = ajuste ? gastoAjustado(ajuste, gastoFormula) : gastoFormula;
  const piso = PISO_KCAL[perfil.sexo];
  const deficitPedido = DEFICIT_POR_RITMO[perfil.ritmo];
  const deficitMax = Math.round(gasto * DEFICIT_MAX_FRACCION);
  const avisos: Aviso[] = [];

  if (ajuste && Math.abs(gasto - gastoFormula) / gastoFormula > 0.15) {
    avisos.push({
      codigo: 'gasto_medido_distinto',
      texto: `Tu gasto medido (${formatearNumero(Math.round(gasto))} kcal) difiere más de un 15 % del estimado por fórmula. Puede ser normal, pero si notas cansancio, cambios de apetito o no hay una razón clara, consulta a un profesional de la salud.`,
    });
  }

  let deficit = deficitPedido;
  if (deficit > 0 && deficit > deficitMax) {
    deficit = deficitMax;
    avisos.push({
      codigo: 'deficit_excesivo',
      texto: `Pediste un déficit de ${deficitPedido} kcal, más del 25 % de tu gasto. Lo limitamos a ${deficitMax} kcal. Para un déficit mayor, consulta a un profesional de la salud.`,
    });
  }

  let kcal = redondear10(gasto - deficit);
  if (kcal < piso) {
    kcal = piso;
    avisos.push({
      codigo: 'piso_kcal',
      texto: `Lo ajustamos al mínimo seguro de ${formatearNumero(piso)} kcal. Para comer menos que eso, consulta a un profesional de la salud.`,
    });
  }
  // Negativo = superávit (ritmo volumen).
  const deficitAplicado = deficitPedido < 0 ? Math.round(gasto - kcal) : Math.max(0, Math.round(gasto - kcal));

  if (perfil.edad < 18) {
    avisos.push({
      codigo: 'menor_de_edad',
      texto: 'Si tienes menos de 18 años, define tu plan junto a un profesional de la salud.',
    });
  }

  const { proteinaG, grasasG, carbosG } = repartirMacros(perfil.pesoKg, kcal, planAlimentacion);

  const semanas = perfil.plazoMeses === 3 ? 12 : 24;
  const perdidaEstimadaKg = Math.round(((deficitAplicado * 7 * semanas) / KCAL_POR_KG_GRASA) * 10) / 10;

  return {
    tmb: Math.round(tmb),
    factorActividad: Math.round(factor * 1000) / 1000,
    gasto: Math.round(gasto),
    gastoFormula: Math.round(gastoFormula),
    fuenteGasto: ajuste ? 'medido' : 'formula',
    deficitPedido,
    deficitAplicado,
    kcalObjetivo: kcal,
    piso,
    proteinaG,
    grasasG,
    carbosG,
    semanas,
    perdidaEstimadaKg,
    avisos,
  };
}

export type ErroresPerfil = Partial<Record<'pesoKg' | 'alturaCm' | 'edad', string>>;

export function validarPerfil(p: Pick<Perfil, 'pesoKg' | 'alturaCm' | 'edad'>): ErroresPerfil {
  const errores: ErroresPerfil = {};
  const rango = (v: number, k: keyof typeof LIMITES, nombre: string, unidad: string) => {
    const { min, max } = LIMITES[k];
    if (!Number.isFinite(v) || v < min || v > max) return `${nombre} debe estar entre ${min} y ${max} ${unidad}.`;
    return undefined;
  };
  const e1 = rango(p.pesoKg, 'pesoKg', 'El peso', 'kg');
  const e2 = rango(p.alturaCm, 'alturaCm', 'La altura', 'cm');
  const e3 = rango(p.edad, 'edad', 'La edad', 'años');
  if (e1) errores.pesoKg = e1;
  if (e2) errores.alturaCm = e2;
  if (e3) errores.edad = e3;
  return errores;
}

/** Separador de miles con punto, como se escribe en Chile ("2.300"). Sin Intl: Hermes no siempre trae locales. */
export function formatearNumero(n: number, decimales = 0): string {
  const negativo = n < 0;
  const fijo = Math.abs(n).toFixed(decimales);
  const [entero = '0', dec] = fijo.split('.');
  const conPuntos = entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (negativo ? '−' : '') + conPuntos + (dec ? ',' + dec : '');
}

export interface TotalesDia {
  kcal: number;
  proteinaG: number;
  carbosG: number;
  grasasG: number;
}

export function sumarComidas(comidas: readonly { kcal: number; proteinaG: number; carbosG: number; grasasG: number }[]): TotalesDia {
  return comidas.reduce<TotalesDia>(
    (t, c) => ({
      kcal: t.kcal + c.kcal,
      proteinaG: t.proteinaG + c.proteinaG,
      carbosG: t.carbosG + c.carbosG,
      grasasG: t.grasasG + c.grasasG,
    }),
    { kcal: 0, proteinaG: 0, carbosG: 0, grasasG: 0 },
  );
}

/** Porcentaje 0–100 para barras de progreso. */
export function porcentaje(valor: number, meta: number): number {
  if (meta <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((valor / meta) * 100)));
}

/**
 * Reparto de macros según el tipo de plan de alimentación.
 * Siempre: proteína ≥ 1,6 g/kg, grasas ≥ 0,6 g/kg, carbohidratos ≥ 0.
 */
export function repartirMacros(pesoKg: number, kcal: number, plan: PlanAlimentacionId = 'flexible'): { proteinaG: number; grasasG: number; carbosG: number } {
  const porKg = (g: number) => Math.round(pesoKg * g);
  let p: number;
  let g: number;
  let c: number | null = null;
  switch (plan) {
    case 'equilibrado':
      p = Math.max(porKg(1.8), Math.round((kcal * 0.25) / 4));
      g = Math.round((kcal * 0.3) / 9);
      break;
    case 'alta_proteina':
      p = porKg(2.3);
      g = porKg(0.8);
      break;
    case 'bajo_carbo':
      p = porKg(2.0);
      c = Math.round((kcal * 0.25) / 4);
      g = Math.round((kcal - p * 4 - c * 4) / 9);
      break;
    case 'vegetariano':
      p = porKg(1.8);
      g = Math.round((kcal * 0.3) / 9);
      break;
    default: // flexible y ayuno 16:8
      p = porKg(PROTEINA_G_POR_KG);
      g = porKg(GRASA_G_POR_KG);
  }
  p = Math.max(p, porKg(1.6));
  g = Math.max(g, porKg(GRASA_G_POR_KG_MIN));
  if (c === null) c = Math.round((kcal - p * 4 - g * 9) / 4);
  if (c < 0) {
    g = porKg(GRASA_G_POR_KG_MIN);
    c = Math.round((kcal - p * 4 - g * 9) / 4);
  }
  return { proteinaG: p, grasasG: g, carbosG: Math.max(0, c) };
}
