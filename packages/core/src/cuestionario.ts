import type { Deporte, Perfil, PlanAlimentacionId, Preferencias, Ritmo, SemanaBool } from './tipos';

// Cuestionario inicial: preguntas en 4 pasos. Sus respuestas definen el
// perfil, las preferencias y, con ellas, el plan de alimentación y el
// programa de entrenamiento recomendados.

export interface Opcion<T extends string | number = string> {
  id: T;
  nombre: string;
  detalle?: string;
}

export interface Pregunta {
  id: keyof Preferencias | 'deporte' | 'plazoMeses' | 'dias';
  texto: string;
  ayuda?: string;
  multiple?: boolean;
  opciones: Opcion<string | number>[];
}

export const PASOS: { id: string; titulo: string; preguntas: Pregunta[] }[] = [
  {
    id: 'objetivo', titulo: 'Tu objetivo',
    preguntas: [
      { id: 'objetivo', texto: '¿Qué quieres lograr?', opciones: [
        { id: 'definir', nombre: 'Definir', detalle: 'Bajar grasa manteniendo músculo' },
        { id: 'bajar_grasa', nombre: 'Bajar de peso', detalle: 'Prioridad: bajar grasa' },
        { id: 'mantener', nombre: 'Mantenerme', detalle: 'Rendir mejor sin cambiar el peso' },
        { id: 'ganar_musculo', nombre: 'Ganar músculo', detalle: 'Subir de peso de forma controlada' },
      ] },
      { id: 'plazoMeses', texto: '¿En qué plazo?', opciones: [{ id: 3, nombre: '3 meses' }, { id: 6, nombre: '6 meses' }] },
    ],
  },
  {
    id: 'entreno', titulo: 'Tu entrenamiento',
    preguntas: [
      { id: 'deporte', texto: '¿Qué entrenas o quieres entrenar?', opciones: [
        { id: 'crossfit', nombre: 'CrossFit' }, { id: 'hyrox', nombre: 'HYROX' }, { id: 'artes', nombre: 'Artes marciales' }, { id: 'fuerza', nombre: 'Fuerza / gimnasio' },
      ] },
      { id: 'dias', texto: '¿Cuántos días por semana puedes entrenar?', opciones: [2, 3, 4, 5, 6].map((n) => ({ id: n, nombre: String(n) })) },
      { id: 'nivel', texto: '¿Cuál es tu nivel?', opciones: [
        { id: 'principiante', nombre: 'Principiante', detalle: 'Menos de 6 meses entrenando' },
        { id: 'intermedio', nombre: 'Intermedio', detalle: '6 meses a 2 años' },
        { id: 'avanzado', nombre: 'Avanzado', detalle: 'Más de 2 años, constante' },
      ] },
      { id: 'equipo', texto: '¿Dónde entrenas?', opciones: [
        { id: 'gimnasio', nombre: 'Gimnasio o box' }, { id: 'basico', nombre: 'En casa con mancuernas o bandas' }, { id: 'sin_equipo', nombre: 'En casa sin equipo' },
      ] },
      { id: 'minutosSesion', texto: '¿Cuánto tiempo tienes por sesión?', opciones: [30, 45, 60, 75].map((n) => ({ id: n, nombre: `${n} min` })) },
      { id: 'lesiones', texto: '¿Tienes molestias o lesiones?', ayuda: 'Si tienes una lesión activa, consulta a un profesional antes de empezar.', multiple: true, opciones: [
        { id: 'rodilla', nombre: 'Rodilla' }, { id: 'espalda', nombre: 'Espalda' }, { id: 'hombro', nombre: 'Hombro' },
      ] },
    ],
  },
  {
    id: 'alimentacion', titulo: 'Tu alimentación',
    preguntas: [
      { id: 'dieta', texto: '¿Cómo comes?', opciones: [
        { id: 'omnivora', nombre: 'De todo' }, { id: 'pescetariana', nombre: 'Sin carne, con pescado' }, { id: 'vegetariana', nombre: 'Vegetariana' }, { id: 'vegana', nombre: 'Vegana' },
      ] },
      { id: 'restricciones', texto: '¿Hay algo que no puedas comer?', multiple: true, opciones: [
        { id: 'sin_lactosa', nombre: 'Lactosa' }, { id: 'sin_gluten', nombre: 'Gluten' }, { id: 'sin_huevo', nombre: 'Huevo' }, { id: 'sin_mariscos', nombre: 'Mariscos' }, { id: 'sin_frutos_secos', nombre: 'Frutos secos o maní' },
      ] },
      { id: 'comidasDia', texto: '¿Cuántas veces al día te acomoda comer?', opciones: [{ id: 3, nombre: '3' }, { id: 4, nombre: '4' }, { id: 5, nombre: '5' }] },
    ],
  },
  {
    id: 'habitos', titulo: 'Tus hábitos',
    preguntas: [
      { id: 'tiempoCocina', texto: '¿Cuánto tiempo tienes para cocinar?', opciones: [
        { id: 'rapido', nombre: 'Poco', detalle: 'Menos de 15 minutos' }, { id: 'normal', nombre: 'Lo normal' }, { id: 'me_gusta', nombre: 'Me gusta cocinar' },
      ] },
      { id: 'hambre', texto: '¿Cómo es tu hambre en el día?', opciones: [{ id: 'poca', nombre: 'Poca' }, { id: 'normal', nombre: 'Normal' }, { id: 'mucha', nombre: 'Mucha' }] },
      { id: 'antojos', texto: '¿Tienes antojos?', opciones: [{ id: 'dulce', nombre: 'De dulce' }, { id: 'salado', nombre: 'De salado' }, { id: 'ninguno', nombre: 'Casi nunca' }] },
    ],
  },
];

export const PREFERENCIAS_INICIALES: Preferencias = {
  objetivo: 'definir', dieta: 'omnivora', restricciones: [], comidasDia: 4, tiempoCocina: 'normal', hambre: 'normal', antojos: 'ninguno',
  nivel: 'intermedio', equipo: 'gimnasio', lesiones: [], minutosSesion: 60, planAlimentacion: 'flexible', programa: null, programaInicio: null,
};

export const RITMO_POR_OBJETIVO: Record<Preferencias['objetivo'], Ritmo> = { definir: 'moderado', bajar_grasa: 'agresivo', mantener: 'mantener', ganar_musculo: 'volumen' };

/** Días de la semana repartidos para N días de entreno (lunes = 0). */
export function repartirDias(n: number): SemanaBool {
  const patrones: Record<number, number[]> = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
  const dias = patrones[Math.max(1, Math.min(7, n))] ?? [0, 2, 4];
  return Array.from({ length: 7 }, (_, i) => dias.includes(i)) as SemanaBool;
}

export interface RespuestasCuestionario {
  preferencias: Preferencias;
  deporte: Deporte;
  plazoMeses: 3 | 6;
  dias: number;
  datos: Pick<Perfil, 'pesoKg' | 'alturaCm' | 'edad' | 'sexo'>;
}

/** Convierte las respuestas en perfil y preferencias listos para guardar. */
export function aplicarCuestionario(r: RespuestasCuestionario, planAlimentacion: PlanAlimentacionId, programa: string | null, hoy: string): { perfil: Perfil; preferencias: Preferencias } {
  return {
    perfil: { ...r.datos, plazoMeses: r.plazoMeses, ritmo: RITMO_POR_OBJETIVO[r.preferencias.objetivo], deporte: r.deporte, diasSemana: repartirDias(r.dias) },
    preferencias: { ...r.preferencias, planAlimentacion, programa, programaInicio: programa ? hoy : null },
  };
}
