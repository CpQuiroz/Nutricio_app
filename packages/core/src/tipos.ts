// Tipos de dominio compartidos por web, móvil y API.
// Las fechas de calendario son strings `YYYY-MM-DD` en hora local del usuario.

export type Sexo = 'm' | 'f';
export type Plazo = 3 | 6;
export type Ritmo = 'suave' | 'moderado' | 'agresivo';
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
