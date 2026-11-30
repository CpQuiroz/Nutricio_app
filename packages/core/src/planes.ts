import type { Dieta, Perfil, PlanAlimentacionId, Preferencias, Restriccion } from './tipos';
import { RECETAS, type Etiqueta, type Receta } from './recetario';

// Planes de alimentación: cómo se reparten los macros (ver repartirMacros en
// nutricion.ts), qué recetas prefieren y para quién convienen.

export interface PlanAlimentacion {
  id: PlanAlimentacionId;
  nombre: string;
  resumen: string;
  reparto: string;
  paraQuien: string;
  comidasDia: 3 | 4 | 5;
  /** Puntaje extra para recetas que calzan con el plan (lo usa el generador semanal). */
  preferencia: (r: Receta) => number;
}

const fraccionCarbos = (r: Receta) => (r.carbosG * 4) / r.kcal;

export const PLANES_ALIMENTACION: PlanAlimentacion[] = [
  { id: 'flexible', nombre: 'Flexible', comidasDia: 4, reparto: 'Proteína 2 g/kg · grasas 0,8 g/kg · el resto carbohidratos',
    resumen: 'Llegas a tus calorías y proteína con lo que te gusta comer, 80 % comida simple y 20 % libre.', paraQuien: 'Si quieres resultados sin dejar tus comidas favoritas.', preferencia: () => 0 },
  { id: 'equilibrado', nombre: 'Equilibrado (mediterráneo)', comidasDia: 4, reparto: '25 % proteína · 30 % grasas saludables · 45 % carbohidratos',
    resumen: 'Pescado, legumbres, aceite de oliva, verduras y granos integrales.', paraQuien: 'Si entrenas fuerte (CrossFit, HYROX) y quieres energía estable.',
    preferencia: (r) => (r.etiquetas.includes('pescado') ? 1 : 0) + (r.ingredientes.some((x) => ['lentejas', 'garbanzos', 'porotos', 'lentejas-rojas', 'aceite-oliva'].includes(x.clave)) ? 1 : 0) },
  { id: 'alta_proteina', nombre: 'Alto en proteína', comidasDia: 4, reparto: 'Proteína 2,3 g/kg · grasas 0,8 g/kg · el resto carbohidratos',
    resumen: 'Más proteína en cada comida para cuidar el músculo y controlar el hambre.', paraQuien: 'Si quieres definir o ganar músculo, o si pasas hambre en déficit.',
    preferencia: (r) => ((r.proteinaG * 4) / r.kcal >= 0.3 ? 1.5 : 0) },
  { id: 'bajo_carbo', nombre: 'Bajo en carbohidratos', comidasDia: 3, reparto: 'Carbohidratos 25 % · proteína 2 g/kg · el resto grasas',
    resumen: 'Menos pan, arroz y pasta; más proteína, verduras y grasas buenas.', paraQuien: 'Si entrenas fuerza o artes marciales y te sientes mejor con menos harinas.',
    preferencia: (r) => (fraccionCarbos(r) < 0.3 ? 2 : fraccionCarbos(r) > 0.5 ? -1 : 0) },
  { id: 'vegetariano', nombre: 'Vegetariano proteico', comidasDia: 4, reparto: 'Proteína 1,8 g/kg · 30 % grasas · el resto carbohidratos',
    resumen: 'Legumbres, tofu, huevos y lácteos (o solo vegetal si eres vegano) para llegar a la proteína.', paraQuien: 'Si no comes carne o quieres comer menos.',
    preferencia: (r) => (r.etiquetas.includes('vegetariana') ? 2 : 0) },
  { id: 'ayuno_16_8', nombre: 'Ayuno intermitente 16:8', comidasDia: 3, reparto: 'Igual que flexible, en 3 comidas dentro de 8 horas',
    resumen: 'Comes en una ventana de 8 horas (por ejemplo, de 12:00 a 20:00) y ayunas 16.', paraQuien: 'Si tienes poca hambre en la mañana y te acomoda comer menos veces. No recomendado si tienes antecedentes de trastornos alimentarios, diabetes o estás embarazada.',
    preferencia: (r) => (r.proteinaG >= 25 ? 1 : 0) },
];

export function planPorId(id: PlanAlimentacionId): PlanAlimentacion {
  return PLANES_ALIMENTACION.find((p) => p.id === id) ?? PLANES_ALIMENTACION[0]!;
}

const EXCLUYE: Record<Restriccion, Etiqueta> = { sin_lactosa: 'lactosa', sin_gluten: 'gluten', sin_huevo: 'huevo', sin_mariscos: 'mariscos', sin_frutos_secos: 'frutos_secos' };

/** ¿Se puede comer esta receta con esa dieta y restricciones? */
export function recetaPermitida(r: Receta, dieta: Dieta, restricciones: readonly Restriccion[]): boolean {
  const e = r.etiquetas;
  if (dieta === 'vegana' && !e.includes('vegana')) return false;
  if (dieta === 'vegetariana' && !e.includes('vegetariana')) return false;
  if (dieta === 'pescetariana' && !(e.includes('vegetariana') || e.includes('pescado') || e.includes('mariscos'))) return false;
  return restricciones.every((x) => !e.includes(EXCLUYE[x]));
}

export function recetasPermitidas(pref: Pick<Preferencias, 'dieta' | 'restricciones'>): Receta[] {
  return RECETAS.filter((r) => recetaPermitida(r, pref.dieta, pref.restricciones));
}

export interface Recomendacion<T> {
  item: T;
  puntaje: number;
  razones: string[];
}

/** Ordena los planes de alimentación del más al menos recomendado, con las razones. */
export function recomendarPlanes(pref: Preferencias, perfil: Pick<Perfil, 'deporte' | 'edad'>): Recomendacion<PlanAlimentacion>[] {
  const intenso = perfil.deporte === 'hyrox' || perfil.deporte === 'crossfit';
  const r = PLANES_ALIMENTACION.map((plan) => {
    let p = plan.id === 'flexible' ? 1 : 0;
    const razones: string[] = [];
    const sumar = (n: number, razon: string) => {
      p += n;
      if (n > 0) razones.push(razon);
    };
    const vegetal = pref.dieta === 'vegana' || pref.dieta === 'vegetariana';
    switch (plan.id) {
      case 'vegetariano':
        if (vegetal) sumar(7, 'Calza con tu alimentación sin carne.');
        else p -= 2;
        break;
      case 'alta_proteina':
        if (pref.objetivo === 'ganar_musculo') sumar(4, 'Ganar músculo pide más proteína.');
        if (pref.objetivo === 'definir' || pref.objetivo === 'bajar_grasa') sumar(3, 'En déficit, la proteína alta protege tu músculo.');
        if (pref.hambre === 'mucha') sumar(2, 'La proteína es lo que más quita el hambre.');
        if (vegetal) p -= 2;
        break;
      case 'equilibrado':
        if (intenso) sumar(3, 'Tu deporte gasta mucho glucógeno: necesitas carbohidratos para rendir.');
        if (pref.objetivo === 'mantener') sumar(2, 'Es el más fácil de sostener en el tiempo.');
        if (pref.tiempoCocina === 'me_gusta') sumar(1, 'Tiene recetas caseras variadas.');
        break;
      case 'bajo_carbo':
        if (intenso) p -= 3;
        else if (pref.antojos !== 'dulce') sumar(2, 'Tu entreno no exige tantos carbohidratos y no tienes antojos de dulce.');
        if (pref.hambre === 'mucha') sumar(1, 'Comidas más saciantes.');
        break;
      case 'ayuno_16_8':
        if (pref.comidasDia === 3 && pref.hambre === 'poca') sumar(4, 'Comes 3 veces y tienes poca hambre: el ayuno te puede acomodar.');
        if (pref.objetivo === 'ganar_musculo' || perfil.edad < 18) p -= 5;
        break;
      case 'flexible':
        if (pref.tiempoCocina === 'rapido') sumar(2, 'Tienes poco tiempo para cocinar: es el más simple.');
        if (pref.antojos === 'dulce') sumar(2, 'Deja espacio para un gusto dulce sin salirte del plan.');
        break;
    }
    if (!razones.length) razones.push(plan.paraQuien);
    return { item: plan, puntaje: p, razones };
  });
  return r.sort((a, b) => b.puntaje - a.puntaje);
}
