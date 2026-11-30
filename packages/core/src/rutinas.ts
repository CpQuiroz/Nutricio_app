import type { Deporte, SemanaBool } from './tipos';
import { indiceSemana } from './fechas';
import { PLANTILLAS_EXTRA } from './rutinas-extra';
import { programaPorId } from './programas';

export interface Ejercicio {
  nombre: string;
  objetivo: string;
  series: number;
  tecnica: string;
  /** URL de un video elegido. Si no hay, se usa una búsqueda en YouTube. */
  video?: string;
}

export interface Plantilla {
  id: string;
  deporte: Deporte;
  nombre: string;
  minutos: number;
  ejercicios: Ejercicio[];
}

export const DEPORTES: { id: Deporte; nombre: string; resumen: string }[] = [
  { id: 'crossfit', nombre: 'CrossFit', resumen: 'WOD en la mayoría de tus días + 1 día de fuerza pesada.' },
  { id: 'hyrox', nombre: 'HYROX', resumen: 'Intervalos con estaciones + 1 día de carrera a ritmo.' },
  { id: 'artes', nombre: 'Artes marciales', resumen: 'Técnica y sparring + 1 día de acondicionamiento.' },
  { id: 'fuerza', nombre: 'Fuerza', resumen: 'Fuerza por patrón de movimiento + cardio suave.' },
];

const PLANTILLAS_BASE: Plantilla[] = [
  {
    id: 'hyrox-fuerza-intervalos', deporte: 'hyrox', nombre: 'Fuerza + intervalos', minutos: 60,
    ejercicios: [
      { nombre: 'Sentadilla trasera', objetivo: '5 reps · 80 kg', series: 4, tecnica: 'Baja hasta romper el paralelo, rodillas alineadas con los pies y pecho arriba.' },
      { nombre: 'Remo con barra', objetivo: '8 reps · 60 kg', series: 3, tecnica: 'Espalda neutra, jala hacia el ombligo y pausa 1 segundo arriba.' },
      { nombre: 'Sled push', objetivo: '25 m · 90 kg', series: 4, tecnica: 'Brazos extendidos, empuja con las piernas y mantén el tronco bajo.' },
      { nombre: 'Burpee broad jump', objetivo: '20 m', series: 3, tecnica: 'Pecho al suelo en cada burpee y aterriza suave con las rodillas flexionadas.' },
      { nombre: 'Wall balls', objetivo: '15 reps · 9 kg', series: 3, tecnica: 'Sentadilla profunda y lanza el balón a 3 m usando todo el cuerpo.' },
    ],
  },
  {
    id: 'hyrox-carrera-estaciones', deporte: 'hyrox', nombre: 'Carrera + estaciones', minutos: 55,
    ejercicios: [
      { nombre: 'Carrera', objetivo: '1 km a ritmo de prueba', series: 4, tecnica: 'Ritmo que puedas sostener las 4 vueltas; respira por la nariz los primeros 200 m.' },
      { nombre: 'Remo ergómetro', objetivo: '500 m', series: 3, tecnica: 'Piernas, luego tronco, luego brazos. Vuelve en orden inverso.' },
      { nombre: 'Farmers carry', objetivo: '50 m · 2×24 kg', series: 3, tecnica: 'Hombros abajo, abdomen firme y pasos cortos.' },
      { nombre: 'Sandbag lunges', objetivo: '20 m · 20 kg', series: 3, tecnica: 'La rodilla de atrás roza el suelo; tronco erguido.' },
    ],
  },
  {
    id: 'crossfit-wod', deporte: 'crossfit', nombre: 'WOD: fuerza + metcon', minutos: 60,
    ejercicios: [
      { nombre: 'Peso muerto', objetivo: '5 reps · 100 kg', series: 4, tecnica: 'Barra pegada a las piernas, espalda neutra y empuja el suelo con los pies.' },
      { nombre: 'Thrusters', objetivo: '10 reps · 40 kg', series: 3, tecnica: 'Sentadilla frontal completa y usa el impulso de piernas para empujar arriba.' },
      { nombre: 'Pull-ups', objetivo: '8 reps', series: 3, tecnica: 'Desde brazos extendidos hasta el mentón sobre la barra.' },
      { nombre: 'Double unders', objetivo: '50 reps', series: 3, tecnica: 'Muñecas, no brazos; salto bajo y constante.' },
    ],
  },
  {
    id: 'crossfit-gimnasticos', deporte: 'crossfit', nombre: 'Gimnásticos + engine', minutos: 50,
    ejercicios: [
      { nombre: 'Handstand push-up', objetivo: '6 reps', series: 4, tecnica: 'Cabeza forma un triángulo con las manos; baja controlado.' },
      { nombre: 'Toes to bar', objetivo: '10 reps', series: 3, tecnica: 'Balanceo desde los hombros, pies a la barra con abdomen.' },
      { nombre: 'Assault bike', objetivo: '1 min fuerte', series: 5, tecnica: 'Empuja y tira con brazos; 1 minuto de descanso entre series.' },
    ],
  },
  {
    id: 'artes-tecnica-sparring', deporte: 'artes', nombre: 'Técnica + sparring', minutos: 75,
    ejercicios: [
      { nombre: 'Shadow boxing', objetivo: '3 min', series: 3, tecnica: 'Guardia arriba, mentón abajo y muévete después de cada combinación.' },
      { nombre: 'Combinaciones en saco', objetivo: '3 min', series: 4, tecnica: 'Gira la cadera en cada golpe y vuelve a la guardia.' },
      { nombre: 'Sparring técnico', objetivo: '3 min', series: 4, tecnica: 'Intensidad al 50 %: el objetivo es la técnica, no ganar.' },
    ],
  },
  {
    id: 'artes-acondicionamiento', deporte: 'artes', nombre: 'Acondicionamiento', minutos: 45,
    ejercicios: [
      { nombre: 'Sprints', objetivo: '30 s', series: 6, tecnica: 'Al 90 % y camina 90 s entre series.' },
      { nombre: 'Kettlebell swing', objetivo: '15 reps · 24 kg', series: 4, tecnica: 'Bisagra de cadera, no sentadilla; brazos solo guían.' },
      { nombre: 'Plancha', objetivo: '45 s', series: 3, tecnica: 'Glúteos apretados y cuerpo en línea recta.' },
    ],
  },
  {
    id: 'fuerza-inferior', deporte: 'fuerza', nombre: 'Tren inferior', minutos: 60,
    ejercicios: [
      { nombre: 'Sentadilla trasera', objetivo: '6 reps · 85 kg', series: 4, tecnica: 'Baja hasta romper el paralelo, rodillas alineadas con los pies y pecho arriba.' },
      { nombre: 'Peso muerto rumano', objetivo: '8 reps · 70 kg', series: 3, tecnica: 'Rodillas apenas flexionadas; baja la barra pegada a las piernas.' },
      { nombre: 'Zancada búlgara', objetivo: '10 reps por pierna', series: 3, tecnica: 'Pie de atrás en el banco, tronco ligeramente inclinado.' },
    ],
  },
  {
    id: 'fuerza-superior', deporte: 'fuerza', nombre: 'Tren superior', minutos: 60,
    ejercicios: [
      { nombre: 'Press banca', objetivo: '6 reps · 70 kg', series: 4, tecnica: 'Escápulas juntas, barra al esternón y pies firmes.' },
      { nombre: 'Dominadas', objetivo: '8 reps', series: 3, tecnica: 'Desde brazos extendidos hasta el mentón sobre la barra.' },
      { nombre: 'Press militar', objetivo: '8 reps · 40 kg', series: 3, tecnica: 'Glúteos y abdomen firmes; la barra pasa cerca de la cara.' },
    ],
  },
];

export const PLANTILLAS: Plantilla[] = [...PLANTILLAS_BASE, ...PLANTILLAS_EXTRA];

/** Video de técnica: el elegido para el ejercicio o una búsqueda en YouTube. */
export function urlVideo(ej: Pick<Ejercicio, 'nombre' | 'video'>): string {
  return ej.video ?? `https://www.youtube.com/results?search_query=${encodeURIComponent(`técnica ${ej.nombre}`)}`;
}

export function plantillaPorId(id: string): Plantilla | undefined {
  return PLANTILLAS.find((p) => p.id === id);
}

/**
 * Sesión que toca en `fecha` según el deporte y los días planificados.
 * Rota entre las plantillas del deporte por orden del día de entreno en la semana.
 * Devuelve `null` si ese día no está planificado.
 */
export function plantillaDelDia(deporte: Deporte, diasSemana: SemanaBool, fecha: string, programaId?: string | null): Plantilla | null {
  const idx = indiceSemana(fecha);
  if (!diasSemana[idx]) return null;
  const programa = programaId ? programaPorId(programaId) : undefined;
  const delDeporte = programa ? programa.sesiones.map((id) => plantillaPorId(id)).filter((p): p is Plantilla => !!p) : PLANTILLAS.filter((p) => p.deporte === deporte);
  const orden = diasSemana.slice(0, idx).filter(Boolean).length;
  return delDeporte[orden % delDeporte.length] ?? null;
}

export function seriesVacias(plantilla: Plantilla): boolean[][] {
  return plantilla.ejercicios.map((e) => Array<boolean>(e.series).fill(false));
}
