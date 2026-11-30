import type { Agua, Comida, Mensaje, NuevaComida, Perfil, Recuperacion, RegistroPeso, Sesion } from '@nutri/core';

/** Contrato de persistencia. Web y móvil hablan solo con esto. */
export interface Repositorio {
  obtenerPerfil(): Promise<Perfil | null>;
  guardarPerfil(perfil: Perfil): Promise<void>;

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
