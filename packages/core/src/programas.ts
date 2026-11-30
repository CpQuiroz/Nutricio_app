import type { Deporte, Equipo, Nivel, Perfil, Preferencias } from './tipos';
import type { Recomendacion } from './planes';

// Programas de entrenamiento: plantillas de varias semanas que rotan sesiones.

export interface Programa {
  id: string;
  nombre: string;
  deporte: Deporte | null;
  niveles: Nivel[];
  equipo: Equipo;
  /** Días por semana recomendados. */
  dias: { min: number; max: number };
  semanas: number;
  bajoImpacto: boolean;
  sesiones: string[];
  descripcion: string;
  progresion: string;
}

export const PROGRAMAS: Programa[] = [
  { id: 'hyrox-12', nombre: 'HYROX: fuerza y motor', deporte: 'hyrox', niveles: ['intermedio', 'avanzado'], equipo: 'gimnasio', dias: { min: 3, max: 5 }, semanas: 12, bajoImpacto: false,
    sesiones: ['hyrox-fuerza-intervalos', 'hyrox-carrera-estaciones'], descripcion: 'Alterna fuerza con intervalos y estaciones de prueba (sled, wall balls, remo, carrera).',
    progresion: 'Cada 2 semanas suma 2,5 kg a los básicos o una vuelta de carrera; la semana 4, 8 y 12 baja el volumen un 30 %.' },
  { id: 'crossfit-12', nombre: 'CrossFit: fuerza + metcon', deporte: 'crossfit', niveles: ['intermedio', 'avanzado'], equipo: 'gimnasio', dias: { min: 3, max: 5 }, semanas: 12, bajoImpacto: false,
    sesiones: ['crossfit-wod', 'crossfit-gimnasticos'], descripcion: 'Un día de fuerza con metcon y otro de gimnásticos y engine, en rotación.',
    progresion: 'Registra tu carga en cada levantamiento; súbela cuando completes todas las series con buena técnica.' },
  { id: 'artes-8', nombre: 'Artes marciales: técnica y acondicionamiento', deporte: 'artes', niveles: ['principiante', 'intermedio', 'avanzado'], equipo: 'basico', dias: { min: 3, max: 4 }, semanas: 8, bajoImpacto: false,
    sesiones: ['artes-tecnica-sparring', 'artes-acondicionamiento'], descripcion: 'Técnica y sparring controlado, más un día de potencia y resistencia.',
    progresion: 'Suma un round o 2 sprints cada 2 semanas.' },
  { id: 'fuerza-12', nombre: 'Fuerza: tren superior / inferior', deporte: 'fuerza', niveles: ['intermedio', 'avanzado'], equipo: 'gimnasio', dias: { min: 4, max: 4 }, semanas: 12, bajoImpacto: false,
    sesiones: ['fuerza-inferior', 'fuerza-superior'], descripcion: 'Dos días de piernas y dos de torso por semana.',
    progresion: 'Progresión doble: cuando completes el rango alto de repeticiones, sube la carga.' },
  { id: 'principiante-8', nombre: 'Primeros pasos en el gimnasio', deporte: null, niveles: ['principiante'], equipo: 'gimnasio', dias: { min: 2, max: 4 }, semanas: 8, bajoImpacto: false,
    sesiones: ['cc-principiante'], descripcion: 'Cuerpo completo con mancuernas para aprender los movimientos básicos.',
    progresion: 'Semanas 1 a 4: aprende la técnica con poco peso. Semanas 5 a 8: sube el peso cuando las 10 repeticiones salgan fáciles.' },
  { id: 'casa-8', nombre: 'Entrena en casa sin equipo', deporte: null, niveles: ['principiante', 'intermedio'], equipo: 'sin_equipo', dias: { min: 3, max: 5 }, semanas: 8, bajoImpacto: false,
    sesiones: ['casa-cuerpo-completo', 'casa-cardio-bajo-impacto'], descripcion: 'Fuerza con tu peso corporal y cardio, sin salir de casa.',
    progresion: 'Cada semana suma 2 repeticiones o 10 segundos a cada ejercicio.' },
  { id: 'bajo-impacto-8', nombre: 'Bajo impacto: cuida tus articulaciones', deporte: null, niveles: ['principiante', 'intermedio', 'avanzado'], equipo: 'basico', dias: { min: 2, max: 4 }, semanas: 8, bajoImpacto: true,
    sesiones: ['bajo-impacto-fuerza', 'casa-cardio-bajo-impacto'], descripcion: 'Sin saltos ni carga alta sobre la espalda, para rodillas, espalda u hombros sensibles.',
    progresion: 'Sube la carga solo si el ejercicio no genera dolor durante ni al día siguiente. Ante dolor, consulta a un profesional.' },
];

export function programaPorId(id: string): Programa | undefined {
  return PROGRAMAS.find((p) => p.id === id);
}

const RANGO_EQUIPO: Record<Equipo, number> = { sin_equipo: 0, basico: 1, gimnasio: 2 };

/** Programas que la persona puede hacer, del más al menos recomendado, con las razones. */
export function recomendarProgramas(perfil: Pick<Perfil, 'deporte' | 'diasSemana'>, pref: Pick<Preferencias, 'nivel' | 'equipo' | 'lesiones' | 'minutosSesion'>): Recomendacion<Programa>[] {
  const dias = perfil.diasSemana.filter(Boolean).length;
  return PROGRAMAS.filter((p) => RANGO_EQUIPO[p.equipo] <= RANGO_EQUIPO[pref.equipo])
    .map((p) => {
      let puntaje = 0;
      const razones: string[] = [];
      const sumar = (n: number, r: string) => {
        puntaje += n;
        razones.push(r);
      };
      if (pref.lesiones.length) {
        if (p.bajoImpacto) sumar(8, `Pensado para cuidar ${pref.lesiones.map((l) => (l === 'espalda' ? 'la espalda' : l === 'rodilla' ? 'las rodillas' : 'los hombros')).join(' y ')}.`);
        else puntaje -= 5;
      }
      if (p.deporte === perfil.deporte) sumar(5, 'Es tu deporte principal.');
      else if (p.deporte) puntaje -= 3; // programa de otro deporte
      if (pref.nivel === 'principiante' && p.niveles.length === 1 && p.niveles[0] === 'principiante') sumar(2, 'Diseñado para empezar desde cero.');
      if (p.niveles.includes(pref.nivel)) sumar(3, `Para nivel ${pref.nivel}.`);
      else puntaje -= 3;
      if (dias >= p.dias.min && dias <= p.dias.max) sumar(2, `Calza con tus ${dias} días por semana.`);
      if (pref.equipo === 'sin_equipo' && p.equipo === 'sin_equipo') sumar(2, 'No necesitas equipamiento.');
      if (pref.minutosSesion <= 30 && p.id === 'casa-8') sumar(1, 'Sesiones cortas.');
      return { item: p, puntaje, razones };
    })
    .sort((a, b) => b.puntaje - a.puntaje);
}

/** Semana del programa (1…n) según la fecha de inicio. */
export function semanaDelPrograma(inicio: string | null, hoy: string, semanas: number): number {
  if (!inicio) return 1;
  const dias = Math.floor((Date.parse(hoy) - Date.parse(inicio)) / 86400000);
  return Math.min(semanas, Math.max(1, Math.floor(dias / 7) + 1));
}
