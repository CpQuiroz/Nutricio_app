import type { Comida, Mejora, Perfil, PlanAlimentacionId, Recuperacion, RegistroPeso, Sesion } from './tipos';
import { calcularPlan, contarDias, formatearNumero, sumarComidas, type AjusteGasto, type Plan } from './nutricion';
import { sumarDias } from './fechas';
import { plantillaDelDia } from './rutinas';

// Motor de reglas del asistente. Determinista y gratis: produce las 3 mejoras
// del día, el reporte semanal y las respuestas a las preguntas rápidas.
// El LLM (opcional, en la API) solo se usa para preguntas abiertas.

export interface DatosSemana {
  hoy: string;
  perfil: Perfil;
  /** Comidas de los 7 días que terminan en `hoy` (incluido). */
  comidas: Comida[];
  sesiones: Sesion[];
  recuperacion: Recuperacion[];
  pesos: RegistroPeso[];
  planAlimentacion?: PlanAlimentacionId;
  /** Gasto medido aceptado en la revisión semanal. */
  ajuste?: AjusteGasto | null;
  programa?: string | null;
}

export interface ResumenSemana {
  hoy: string;
  plan: Plan;
  diasPlanificados: number;
  diasEntrenados: number;
  diasConComidas: number;
  kcalPromedio: number | null;
  proteinaPromedio: number | null;
  pctProteina: number | null;
  suenoPromedio: number | null;
  pasosPromedio: number | null;
  energiaPromedio: number | null;
  /** Diferencia entre el último peso y el de hace ~7 días. Negativo = bajó. */
  cambioPesoKg: number | null;
  hoyComidas: number;
  hoyKcal: number;
  hoyProteina: number;
  hoyEntrenoPlanificado: boolean;
  hoyEstadoSesion: Sesion['estado'] | null;
  hoySueno: number | null;
}

const promedio = (xs: number[]): number | null => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const redondear = (n: number | null, d = 0) => (n === null ? null : Math.round(n * 10 ** d) / 10 ** d);

export function resumirSemana(d: DatosSemana): ResumenSemana {
  const plan = calcularPlan(d.perfil, d.planAlimentacion, d.ajuste ?? null);
  const desde = sumarDias(d.hoy, -6);
  const enRango = (f: string) => f >= desde && f <= d.hoy;

  const comidas = d.comidas.filter((c) => enRango(c.fecha));
  const porDia = new Map<string, Comida[]>();
  for (const c of comidas) porDia.set(c.fecha, [...(porDia.get(c.fecha) ?? []), c]);
  const totalesDia = [...porDia.values()].map((cs) => sumarComidas(cs));

  const sesiones = d.sesiones.filter((s) => enRango(s.fecha));
  const rec = d.recuperacion.filter((r) => enRango(r.fecha));
  const pesos = [...d.pesos].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const ultimo = pesos.at(-1);
  const base = [...pesos].reverse().find((p) => ultimo && p.fecha <= sumarDias(ultimo.fecha, -6));

  const hoyComidas = porDia.get(d.hoy) ?? [];
  const hoyTot = sumarComidas(hoyComidas);
  const kcalProm = promedio(totalesDia.map((t) => t.kcal));
  const protProm = promedio(totalesDia.map((t) => t.proteinaG));

  return {
    hoy: d.hoy,
    plan,
    diasPlanificados: contarDias(d.perfil.diasSemana),
    diasEntrenados: sesiones.filter((s) => s.estado === 'hecha').length,
    diasConComidas: porDia.size,
    kcalPromedio: redondear(kcalProm),
    proteinaPromedio: redondear(protProm),
    pctProteina: protProm === null ? null : Math.round((protProm / plan.proteinaG) * 100),
    suenoPromedio: redondear(promedio(rec.flatMap((r) => (r.suenoH === null ? [] : [r.suenoH]))), 1),
    pasosPromedio: redondear(promedio(rec.flatMap((r) => (r.pasos === null ? [] : [r.pasos])))),
    energiaPromedio: redondear(promedio(rec.flatMap((r) => (r.energia === null ? [] : [r.energia]))), 1),
    cambioPesoKg: ultimo && base ? redondear(ultimo.pesoKg - base.pesoKg, 1) : null,
    hoyComidas: hoyComidas.length,
    hoyKcal: hoyTot.kcal,
    hoyProteina: hoyTot.proteinaG,
    hoyEntrenoPlanificado: plantillaDelDia(d.perfil.deporte, d.perfil.diasSemana, d.hoy, d.programa) !== null,
    hoyEstadoSesion: sesiones.find((s) => s.fecha === d.hoy)?.estado ?? null,
    hoySueno: rec.find((r) => r.fecha === d.hoy)?.suenoH ?? null,
  };
}

interface Candidata extends Mejora {
  peso: number;
}

/** Siempre devuelve exactamente 3 mejoras, una por área cuando es posible. */
export function mejorasDelDia(r: ResumenSemana): Mejora[] {
  const c: Candidata[] = [];
  const faltaProt = r.plan.proteinaG - r.hoyProteina;

  // Nutrición
  if (r.hoyComidas === 0) {
    c.push({ id: 'n-registrar', area: 'nutricion', peso: 90, texto: 'Registra tu primera comida del día: con eso ajusto las otras dos ideas.' });
  } else if (faltaProt >= 25) {
    const g = Math.min(40, Math.round(faltaProt / 2 / 5) * 5 || 25);
    c.push({ id: 'n-proteina', area: 'nutricion', peso: 80, texto: `Suma ${g} g de proteína en tu próxima comida para cerrar el día cerca de tu meta de ${r.plan.proteinaG} g.` });
  }
  if (r.kcalPromedio !== null && r.kcalPromedio < r.plan.kcalObjetivo - 400) {
    c.push({ id: 'n-comer-mas', area: 'nutricion', peso: 70, texto: `Esta semana comiste en promedio ${formatearNumero(r.kcalPromedio)} kcal, bastante bajo tu meta. Comer muy poco frena la recuperación: acércate a ${formatearNumero(r.plan.kcalObjetivo)} kcal.` });
  }
  if (r.kcalPromedio !== null && r.kcalPromedio > r.plan.kcalObjetivo + 300) {
    c.push({ id: 'n-porciones', area: 'nutricion', peso: 65, texto: 'Esta semana pasaste tu meta de calorías. Sirve el carbohidrato de la cena en un plato más chico y suma verduras.' });
  }
  c.push({ id: 'n-agua', area: 'nutricion', peso: 20, texto: 'Toma un vaso de agua con cada comida para llegar a 8 vasos sin pensarlo.' });

  // Recuperación
  const sueno = r.hoySueno ?? r.suenoPromedio;
  if (sueno !== null && sueno < 7) {
    c.push({ id: 'r-sueno', area: 'recuperacion', peso: 75, texto: `${r.hoySueno !== null ? 'Dormiste' : 'Esta semana promedias'} ${formatearNumero(sueno, 1)} h de sueño. Apunta a 7 horas o más esta noche: la recuperación también es entrenamiento.` });
  }
  if (r.energiaPromedio !== null && r.energiaPromedio <= 2.5) {
    c.push({ id: 'r-energia', area: 'recuperacion', peso: 70, texto: 'Tu energía viene baja. Si hoy entrenas, baja un 10 % la carga y prioriza la técnica.' });
  }
  if (r.pasosPromedio !== null && r.pasosPromedio < 7000) {
    c.push({ id: 'r-pasos', area: 'recuperacion', peso: 50, texto: `Promedias ${formatearNumero(r.pasosPromedio)} pasos. Suma una caminata de 20 minutos: ayuda al déficit sin cansarte para entrenar.` });
  }
  c.push({ id: 'r-dormir', area: 'recuperacion', peso: 25, texto: 'Duerme 7 horas o más: la recuperación también es entrenamiento.' });

  // Entreno
  if (r.hoyEntrenoPlanificado && r.hoyEstadoSesion !== 'hecha') {
    c.push({ id: 'e-movilidad', area: 'entreno', peso: 60, texto: 'Haz 5 minutos de movilidad de cadera y tobillo antes de la sesión de hoy.' });
  }
  if (r.diasEntrenados < r.diasPlanificados - 2 && r.diasPlanificados > 0) {
    c.push({ id: 'e-constancia', area: 'entreno', peso: 55, texto: `Llevas ${r.diasEntrenados} de ${r.diasPlanificados} entrenos esta semana. Una sesión corta de 30 minutos cuenta más que saltarla.` });
  }
  if (!r.hoyEntrenoPlanificado) {
    c.push({ id: 'e-descanso', area: 'entreno', peso: 40, texto: 'Hoy toca descanso: 20 minutos de caminata o movilidad suave suman sin restar recuperación.' });
  }
  c.push({ id: 'e-registrar', area: 'entreno', peso: 15, texto: 'Marca cada serie al terminarla: así ves tu progreso real semana a semana.' });

  const elegidas: Candidata[] = [];
  for (const area of ['nutricion', 'recuperacion', 'entreno'] as const) {
    const mejor = c.filter((x) => x.area === area).sort((a, b) => b.peso - a.peso)[0];
    if (mejor) elegidas.push(mejor);
  }
  return elegidas.slice(0, 3).map(({ peso: _peso, ...m }) => m);
}

export function reporteSemanal(r: ResumenSemana): string {
  if (r.diasConComidas < 3 && r.diasEntrenados === 0) {
    return 'Aún tengo pocos datos para un reporte útil. Registra comidas y entrenos durante 3 días y te lo armo.';
  }
  const partes: string[] = [];
  partes.push(`Esta semana entrenaste ${r.diasEntrenados} de ${r.diasPlanificados} días planificados.`);
  if (r.kcalPromedio !== null) {
    partes.push(`Registraste comidas ${r.diasConComidas} de 7 días y promediaste ${formatearNumero(r.kcalPromedio)} kcal (meta ${formatearNumero(r.plan.kcalObjetivo)}).`);
  }
  if (r.pctProteina !== null) partes.push(`La proteína llegó al ${r.pctProteina} % de tu meta.`);
  if (r.suenoPromedio !== null) partes.push(`Dormiste ${formatearNumero(r.suenoPromedio, 1)} h en promedio.`);
  if (r.cambioPesoKg !== null) {
    partes.push(
      r.cambioPesoKg < 0
        ? `Tu peso bajó ${formatearNumero(Math.abs(r.cambioPesoKg), 1)} kg.`
        : r.cambioPesoKg > 0
          ? `Tu peso subió ${formatearNumero(r.cambioPesoKg, 1)} kg; una semana no es tendencia, mira la próxima.`
          : 'Tu peso se mantuvo.',
    );
  }
  const prioridad = mejorasDelDia(r)[0];
  if (prioridad) partes.push(`Prioridad: ${prioridad.texto.charAt(0).toLowerCase()}${prioridad.texto.slice(1)}`);
  return partes.join(' ');
}

export type Intencion = 'mejoras' | 'reporte' | 'plan' | 'hoy';

export const PREGUNTAS_RAPIDAS: { id: Intencion; texto: string }[] = [
  { id: 'mejoras', texto: 'Mis 3 mejoras de hoy' },
  { id: 'reporte', texto: 'Reporte semanal' },
  { id: 'plan', texto: 'Ajustar mi plan' },
  { id: 'hoy', texto: 'Ejercicio de hoy' },
];

const AVISO_PROFESIONAL =
  'Eso es un tema de salud que no puedo evaluar desde la app. Consulta a un médico o nutricionista antes de cambiar tu plan.';

/** Detecta pedidos que no debe resolver la app: síntomas, lesiones, déficit extremo. */
export function detectarRiesgo(texto: string): string | null {
  const t = texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (/(dolor|lesion|mareo|desmay|pecho|embaraz|medicament|diabet|presion|hipertens|trastorno|vomit|laxante)/.test(t)) {
    return AVISO_PROFESIONAL;
  }
  if (/(ayuno de [3-9]|no comer|dejar de comer|[0-9]{1,2} ?kilos? en (una|1) semana|bajar [1-9][0-9] ?kg en (un|1) mes)/.test(t)) {
    return 'Un déficit así no es seguro y no lo puedo planificar. Para bajar más rápido que tu plan actual, consulta a un profesional de la salud.';
  }
  const kcal = t.match(/(\d{3,4}) ?(k?cal|calorias)/);
  if (kcal && Number(kcal[1]) < 1200) {
    return 'Comer menos de 1.200 kcal al día no es seguro sin supervisión. Consulta a un profesional de la salud antes de hacerlo.';
  }
  return null;
}

export function responderIntencion(intencion: Intencion, r: ResumenSemana): string {
  switch (intencion) {
    case 'mejoras': {
      const m = mejorasDelDia(r);
      return `Tus 3 mejoras de hoy: ${m.map((x) => x.texto.replace(/\.$/, '')).join('; ')}. Márcalas en Hoy cuando las cumplas.`;
    }
    case 'reporte':
      return reporteSemanal(r);
    case 'plan': {
      const base = `Tu meta es ${formatearNumero(r.plan.kcalObjetivo)} kcal con un déficit de ${r.plan.deficitAplicado} kcal.`;
      if (r.plan.avisos.length) return `${base} ${r.plan.avisos.map((a) => a.texto).join(' ')}`;
      if (r.cambioPesoKg !== null && r.cambioPesoKg >= 0) {
        return `${base} Tu peso no bajó esta semana. Si pasa 2 semanas seguidas, resta 100 kcal o suma 2.000 pasos al día antes de recortar más comida.`;
      }
      return `${base} Va bien: mantenlo 2 semanas antes de cambiar algo.`;
    }
    case 'hoy':
      return r.hoyEntrenoPlanificado
        ? 'Hoy tienes sesión. Abre Entrenar para ver los ejercicios y la técnica. Si sientes dolor agudo, detente y consulta a un profesional.'
        : 'Hoy no tienes sesión en tu plan. Descansa o haz 20 minutos de caminata o movilidad suave.';
  }
}

/** Respuesta sin LLM a una pregunta abierta: palabras clave → respuesta basada en datos. */
export function responderTexto(texto: string, r: ResumenSemana): string {
  const riesgo = detectarRiesgo(texto);
  if (riesgo) return riesgo;
  const t = texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (/(reporte|semana|resumen)/.test(t)) return responderIntencion('reporte', r);
  if (/(mejora|consejo|que hago hoy)/.test(t)) return responderIntencion('mejoras', r);
  if (/(proteina)/.test(t)) {
    return `Tu meta es ${r.plan.proteinaG} g de proteína al día (2 g por kg). Hoy llevas ${Math.round(r.hoyProteina)} g. Reparte en 3 o 4 comidas de 30 a 40 g.`;
  }
  if (/(caloria|kcal|comer|deficit)/.test(t)) return responderIntencion('plan', r);
  if (/(peso|bajo|bajar|estanc)/.test(t)) return responderIntencion('plan', r);
  if (/(entren|ejercicio|rutina|wod|hyrox|crossfit|sesion)/.test(t)) return responderIntencion('hoy', r);
  if (/(sueno|dormir|cansad|energia)/.test(t)) {
    return r.suenoPromedio === null
      ? 'Registra tu sueño y energía en Hoy durante unos días y te digo cómo afectan tu progreso.'
      : `Duermes ${formatearNumero(r.suenoPromedio, 1)} h en promedio. Bajo 7 h, el hambre sube y la fuerza baja: prioriza acostarte 30 minutos antes.`;
  }
  return 'Puedo responder sobre tus calorías, proteína, peso, entrenos y sueño con tus datos de esta semana. Prueba con una de las preguntas rápidas.';
}
