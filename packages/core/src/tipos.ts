import type { AjusteGasto } from './nutricion';
// Tipos de dominio compartidos por web, móvil y API.
// Las fechas de calendario son strings `YYYY-MM-DD` en hora local del usuario.

export type Sexo = 'm' | 'f';
export type Plazo = 3 | 6;
/** suave/moderado/agresivo = déficit; mantener = 0; volumen = superávit para ganar músculo. */
export type Ritmo = 'suave' | 'moderado' | 'agresivo' | 'mantener' | 'volumen';
export type Deporte = 'crossfit' | 'hyrox' | 'artes' | 'fuerza';
export type Momento = 'desayuno' | 'almuerzo' | 'cena' | 'snack';
export type EstadoSesion = 'pendiente' | 'hecha' | 'descanso';
export type AreaMejora = 'nutricion' | 'recuperacion' | 'entreno';

/** Días de la semana empezando en lunes (índice 0) hasta domingo (6). */
export type SemanaBool = [boolean, boolean, boolean, boolean, boolean, boolean, boolean];

export interface Perfil {
  pesoKg: number;
  alturaCm: number;
  edad: number;
  sexo: Sexo;
  plazoMeses: Plazo;
  ritmo: Ritmo;
  deporte: Deporte;
  /** Qué días entrena. La cantidad de `true` es "días de entrenamiento por semana". */
  diasSemana: SemanaBool;
}

export interface RegistroPeso {
  id: string;
  fecha: string;
  pesoKg: number;
}

export interface Comida {
  id: string;
  fecha: string;
  momento: Momento;
  nombre: string;
  kcal: number;
  proteinaG: number;
  carbosG: number;
  grasasG: number;
}

export type NuevaComida = Omit<Comida, 'id'>;

export interface Agua {
  fecha: string;
  vasos: number;
}

export interface Sesion {
  id: string;
  fecha: string;
  estado: EstadoSesion;
  plantillaId: string;
  /** Una fila por ejercicio, una columna por serie: `true` = hecha. */
  series: boolean[][];
  /** Carga usada por ejercicio en kg (para marcas personales). */
  cargas?: (number | null)[];
}

export interface Recuperacion {
  fecha: string;
  suenoH: number | null;
  pasos: number | null;
  /** 1 (agotado) a 5 (con mucha energía). */
  energia: number | null;
  /** Variabilidad cardíaca (RMSSD, ms) de un reloj o pulsera vía Health Connect. */
  hrvMs?: number | null;
}

export interface Mensaje {
  id: string;
  rol: 'usuario' | 'asistente';
  texto: string;
  creadoEn: string;
}

export interface Mejora {
  id: string;
  area: AreaMejora;
  texto: string;
}

/* ─── Preferencias (cuestionario) ─── */

export type Objetivo = 'definir' | 'bajar_grasa' | 'mantener' | 'ganar_musculo';
export type Dieta = 'omnivora' | 'pescetariana' | 'vegetariana' | 'vegana';
export type Restriccion = 'sin_lactosa' | 'sin_gluten' | 'sin_huevo' | 'sin_mariscos' | 'sin_frutos_secos';
export type Nivel = 'principiante' | 'intermedio' | 'avanzado';
export type Equipo = 'gimnasio' | 'basico' | 'sin_equipo';
export type Lesion = 'rodilla' | 'espalda' | 'hombro';
export type PlanAlimentacionId = 'equilibrado' | 'alta_proteina' | 'bajo_carbo' | 'vegetariano' | 'flexible' | 'ayuno_16_8';

export interface Preferencias {
  objetivo: Objetivo;
  dieta: Dieta;
  restricciones: Restriccion[];
  comidasDia: 3 | 4 | 5;
  tiempoCocina: 'rapido' | 'normal' | 'me_gusta';
  hambre: 'poca' | 'normal' | 'mucha';
  antojos: 'dulce' | 'salado' | 'ninguno';
  nivel: Nivel;
  equipo: Equipo;
  lesiones: Lesion[];
  minutosSesion: 30 | 45 | 60 | 75;
  planAlimentacion: PlanAlimentacionId;
  programa: string | null;
  /** Fecha (YYYY-MM-DD) en que empezó el programa actual. */
  programaInicio: string | null;
  /** Gasto medido aceptado en la revisión semanal (null = usar la fórmula). */
  ajuste?: AjusteGasto | null;
  /** Última revisión semanal vista (aceptada o mantenida), YYYY-MM-DD. */
  ultimaRevision?: string | null;
}
