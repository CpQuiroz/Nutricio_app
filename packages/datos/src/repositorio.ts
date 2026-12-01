import type { AlimentoPropio, NuevoAlimentoPropio, Agua, CampoMedida, Comida, Medida, Mensaje, NuevaComida, Perfil, PlanSemanal, Preferencias, Recuperacion, RegistroPeso, Sesion } from '@nutri/core';

export interface FotoProgreso {
  id: string;
  fecha: string;
  /** URL para mostrarla (firmada y temporal en Supabase). */
  url: string;
}

export interface ArchivoFoto {
  datos: Blob | ArrayBuffer;
  tipo: 'image/jpeg' | 'image/png' | 'image/webp';
  /** URL local para el modo demo (data URL en web, uri del archivo en móvil). */
  vistaPrevia: string;
}

export interface PlanGuardado {
  plan: PlanSemanal;
  comprados: string[];
}

/** Contrato de persistencia. Web y móvil hablan solo con esto. */
export interface Repositorio {
  obtenerPerfil(): Promise<Perfil | null>;
  guardarPerfil(perfil: Perfil): Promise<void>;

  /** Respuestas del cuestionario, plan de alimentación y programa elegidos. */
  obtenerPreferencias(): Promise<Preferencias | null>;
  guardarPreferencias(p: Preferencias): Promise<void>;

  listarPesos(desde: string): Promise<RegistroPeso[]>;
  /** Un registro por día: si ya hay uno en `fecha`, lo reemplaza. */
  guardarPeso(fecha: string, pesoKg: number): Promise<RegistroPeso>;
  borrarPeso(id: string): Promise<void>;

  listarComidas(desde: string, hasta: string): Promise<Comida[]>;
  agregarComida(comida: NuevaComida): Promise<Comida>;
  borrarComida(id: string): Promise<void>;

  obtenerAgua(fecha: string): Promise<Agua>;
  guardarAgua(agua: Agua): Promise<void>;

  listarSesiones(desde: string, hasta: string): Promise<Sesion[]>;
  /** Una sesión por día: inserta o actualiza la de `sesion.fecha`. */
  guardarSesion(sesion: Omit<Sesion, 'id'>): Promise<Sesion>;

  listarRecuperacion(desde: string, hasta: string): Promise<Recuperacion[]>;
  guardarRecuperacion(r: Recuperacion): Promise<void>;

  obtenerMejorasHechas(fecha: string): Promise<boolean[]>;
  guardarMejorasHechas(fecha: string, hechas: boolean[]): Promise<void>;

  listarMensajes(limite: number): Promise<Mensaje[]>;
  agregarMensaje(m: Omit<Mensaje, 'id' | 'creadoEn'>): Promise<Mensaje>;

  listarAgua(desde: string, hasta: string): Promise<Agua[]>;

  /** "Mis alimentos": propios o escaneados (valores por 100 g). */
  listarAlimentosPropios(): Promise<AlimentoPropio[]>;
  /** Inserta, o reemplaza el de igual código de barras. */
  guardarAlimentoPropio(a: NuevoAlimentoPropio): Promise<AlimentoPropio>;
  borrarAlimentoPropio(id: string): Promise<void>;

  listarMedidas(): Promise<Medida[]>;
  /** Una medición por día: reemplaza la de `fecha` si existe. */
  guardarMedida(fecha: string, valores: Record<CampoMedida, number | null> & { grasaBasculaPct?: number | null }): Promise<Medida>;
  borrarMedida(id: string): Promise<void>;

  listarFotos(): Promise<FotoProgreso[]>;
  subirFoto(fecha: string, archivo: ArchivoFoto): Promise<FotoProgreso>;
  borrarFoto(id: string): Promise<void>;

  /** Plan de la semana que empieza el lunes `semana`. */
  obtenerPlan(semana: string): Promise<PlanGuardado | null>;
  guardarPlan(semana: string, p: PlanGuardado): Promise<void>;

  /** Borra todos los datos y la cuenta. Irreversible. */
  borrarCuenta(): Promise<void>;
}

/** Error con mensaje listo para mostrar al usuario. */
export class ErrorDatos extends Error {
  constructor(
    mensaje: string,
    public readonly causa?: unknown,
  ) {
    super(mensaje);
    this.name = 'ErrorDatos';
  }
}

export function mensajeDeError(e: unknown): string {
  if (e instanceof ErrorDatos) return e.message;
  return 'No pudimos completar la acción. Revisa tu conexión e inténtalo de nuevo.';
}

export function nuevoId(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}
