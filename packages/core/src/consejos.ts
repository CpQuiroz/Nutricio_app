import type { Preferencias } from './tipos';
import type { ResumenSemana } from './asistente';
import { formatearNumero } from './nutricion';

// Consejos de alimentación, salud, descanso y estado físico. Cada uno tiene
// una condición: los que calzan con los datos de la persona salen primero.

export type AreaConsejo = 'alimentacion' | 'salud' | 'descanso' | 'entreno';

export interface Consejo {
  id: string;
  area: AreaConsejo;
  titulo: string;
  texto: string;
  /** Por qué se lo mostramos (solo si es personalizado). */
  motivo?: string;
}

interface Regla {
  consejo: Omit<Consejo, 'motivo'>;
  aplica?: (r: ResumenSemana | null, p: Preferencias | null) => string | null;
}

const REGLAS: Regla[] = [
  { consejo: { id: 'proteina-repartida', area: 'alimentacion', titulo: 'Reparte la proteína', texto: 'Apunta a 30 a 40 g de proteína en cada comida principal. Repartida en el día, el cuerpo la aprovecha mejor que concentrada en la cena.' },
    aplica: (r) => (r?.pctProteina !== null && r?.pctProteina !== undefined && r.pctProteina < 85 ? `Esta semana llegaste al ${r.pctProteina} % de tu proteína.` : null) },
  { consejo: { id: 'verduras-mitad', area: 'alimentacion', titulo: 'La mitad del plato, verduras', texto: 'Llenar medio plato con verduras suma volumen y fibra con pocas calorías: comes lo mismo y quedas satisfecho.' },
    aplica: (_r, p) => (p?.hambre === 'mucha' ? 'Nos dijiste que pasas hambre.' : null) },
  { consejo: { id: 'no-comer-poco', area: 'alimentacion', titulo: 'Comer muy poco frena el progreso', texto: 'Si comes mucho menos que tu meta, el cuerpo baja el gasto y pierdes músculo. Mejor un déficit moderado y constante.' },
    aplica: (r) => (r?.kcalPromedio && r.kcalPromedio < r.plan.kcalObjetivo - 400 ? `Promediaste ${formatearNumero(r.kcalPromedio)} kcal, bajo tu meta de ${formatearNumero(r.plan.kcalObjetivo)}.` : null) },
  { consejo: { id: 'antojo-dulce', area: 'alimentacion', titulo: 'Planifica el dulce', texto: 'Si te gusta el dulce, deja 150 kcal al día para algo que disfrutes (2 cuadritos de chocolate 70 %, fruta con yogur). Planificado no rompe el plan.' },
    aplica: (_r, p) => (p?.antojos === 'dulce' ? 'Nos dijiste que tienes antojos de dulce.' : null) },
  { consejo: { id: 'carbos-entreno', area: 'alimentacion', titulo: 'Carbohidratos cerca del entreno', texto: 'Come la mayor parte del arroz, papa o avena en la comida antes o después de entrenar: ahí rinden más.' },
    aplica: (r) => (r?.hoyEntrenoPlanificado ? 'Hoy tienes sesión.' : null) },
  { consejo: { id: 'cocina-lote', area: 'alimentacion', titulo: 'Cocina una vez, come tres', texto: 'El domingo cocina arroz, legumbres y una proteína para 3 días. Con poco tiempo, eso evita pedir comida.' },
    aplica: (_r, p) => (p?.tiempoCocina === 'rapido' ? 'Tienes poco tiempo para cocinar.' : null) },
  { consejo: { id: 'b12', area: 'salud', titulo: 'Vitamina B12 si no comes carne', texto: 'Con alimentación vegana necesitas un suplemento de B12. Consulta a un profesional para la dosis y para revisar hierro y omega 3.' },
    aplica: (_r, p) => (p?.dieta === 'vegana' ? 'Tu alimentación es vegana.' : null) },
  { consejo: { id: 'agua', area: 'salud', titulo: 'Hidratación', texto: 'Un vaso de agua con cada comida y uno por cada 30 minutos de entreno. La orina clara es buena señal.' } },
  { consejo: { id: 'alcohol', area: 'salud', titulo: 'Alcohol y resultados', texto: 'El alcohol suma calorías, empeora el sueño y la recuperación. Si tomas, que sea poco y no la noche antes de entrenar fuerte.' } },
  { consejo: { id: 'chequeo', area: 'salud', titulo: 'Chequeo médico', texto: 'Antes de un cambio grande de peso o de entreno, un control con exámenes básicos te da tranquilidad y una línea base.' } },
  { consejo: { id: 'sueno-7', area: 'descanso', titulo: 'Duerme 7 horas o más', texto: 'Con poco sueño sube el hambre y baja la fuerza. Acuéstate a la misma hora y deja el celular 30 minutos antes.' },
    aplica: (r) => (r?.suenoPromedio !== null && r?.suenoPromedio !== undefined && r.suenoPromedio < 7 ? `Duermes ${formatearNumero(r.suenoPromedio, 1)} h en promedio.` : null) },
  { consejo: { id: 'energia-baja', area: 'descanso', titulo: 'Escucha la energía baja', texto: 'Varios días con poca energía piden bajar la carga una semana o comer un poco más. Descansar también es progresar.' },
    aplica: (r) => (r?.energiaPromedio !== null && r?.energiaPromedio !== undefined && r.energiaPromedio <= 2.5 ? 'Tu energía viene baja.' : null) },
  { consejo: { id: 'pasos', area: 'entreno', titulo: '8.000 pasos al día', texto: 'Caminar ayuda al déficit sin cansarte para entrenar. Súmalos en trayectos cortos y llamadas.' },
    aplica: (r) => (r?.pasosPromedio !== null && r?.pasosPromedio !== undefined && r.pasosPromedio < 7000 ? `Promedias ${formatearNumero(r.pasosPromedio)} pasos.` : null) },
  { consejo: { id: 'constancia', area: 'entreno', titulo: 'Corto antes que nada', texto: 'Una sesión de 20 minutos vale más que saltarte el entreno. La constancia gana a la intensidad.' },
    aplica: (r) => (r && r.diasPlanificados > 0 && r.diasEntrenados < r.diasPlanificados - 1 ? `Llevas ${r.diasEntrenados} de ${r.diasPlanificados} entrenos.` : null) },
  { consejo: { id: 'tecnica', area: 'entreno', titulo: 'Técnica antes que carga', texto: 'Mira el video de cada ejercicio y graba una serie con el celular. Sube el peso solo cuando la técnica sea limpia.' },
    aplica: (_r, p) => (p?.nivel === 'principiante' ? 'Estás empezando.' : null) },
  { consejo: { id: 'dolor', area: 'entreno', titulo: 'Dolor no es progreso', texto: 'Molestia muscular al día siguiente es normal; dolor agudo en una articulación no. Si aparece, para y consulta a un profesional.' },
    aplica: (_r, p) => (p?.lesiones.length ? 'Nos contaste de una molestia o lesión.' : null) },
  { consejo: { id: 'calentamiento', area: 'entreno', titulo: 'Calienta 5 minutos', texto: 'Movilidad de cadera, tobillo y hombros más 2 series livianas del primer ejercicio reducen el riesgo de lesión.' } },
];

/** Consejos ordenados: primero los personalizados (con motivo), después los generales. */
export function consejosPara(r: ResumenSemana | null, p: Preferencias | null): Consejo[] {
  const personal: Consejo[] = [];
  const general: Consejo[] = [];
  for (const regla of REGLAS) {
    const motivo = regla.aplica ? regla.aplica(r, p) : null;
    if (motivo) personal.push({ ...regla.consejo, motivo });
    else if (!regla.aplica) general.push(regla.consejo);
    else general.push(regla.consejo);
  }
  return [...personal, ...general];
}

export const NOMBRE_AREA: Record<AreaConsejo, string> = { alimentacion: 'Alimentación', salud: 'Salud', descanso: 'Descanso', entreno: 'Estado físico' };
