import type { ClienteCatalogo } from './catalogo';
import { createContext, createElement, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { ClienteAsistente } from './asistente';
import { mensajeDeError, type Repositorio } from './repositorio';

export type Estado = 'cargando' | 'listo' | 'error';

export interface ContextoApp {
  repo: Repositorio;
  asistente: ClienteAsistente;
  /** Fecha de hoy (YYYY-MM-DD). Se inyecta para poder fijarla en tests. */
  hoy: string;
  modo: 'demo' | 'nube';
  /** Productos envasados por código de barras o búsqueda (vía la API). Sin API: null. */
  catalogo?: ClienteCatalogo | null;
}

const Ctx = createContext<ContextoApp | null>(null);

export function ProveedorApp({ valor, children }: { valor: ContextoApp; children: ReactNode }) {
  return createElement(Ctx.Provider, { value: valor }, children);
}

export function useApp(): ContextoApp {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp debe usarse dentro de <ProveedorApp>.');
  return v;
}

export interface Recurso<T> {
  estado: Estado;
  datos: T | undefined;
  error: string | null;
  recargar: () => void;
  /** Actualiza los datos ya cargados (para cambios optimistas). */
  actualizar: (f: (d: T) => T) => void;
}

export function useRecurso<T>(cargar: () => Promise<T>, deps: readonly unknown[]): Recurso<T> {
  const [estado, setEstado] = useState<Estado>('cargando');
  const [datos, setDatos] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [vuelta, setVuelta] = useState(0);
  const cargarRef = useRef(cargar);
  cargarRef.current = cargar;

  useEffect(() => {
    let vivo = true;
    setEstado('cargando');
    setError(null);
    cargarRef
      .current()
      .then((d) => {
        if (!vivo) return;
        setDatos(d);
        setEstado('listo');
      })
      .catch((e: unknown) => {
        if (!vivo) return;
        setError(mensajeDeError(e));
        setEstado('error');
      });
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, vuelta]);

  return {
    estado,
    datos,
    error,
    recargar: useCallback(() => setVuelta((v) => v + 1), []),
    actualizar: useCallback((f: (d: T) => T) => setDatos((d) => (d === undefined ? d : f(d))), []),
  };
}

/**
 * Ejecuta una escritura con cambio optimista. Si falla, revierte y deja un
 * mensaje en `error` para mostrarlo en la pantalla.
 */
export function useAccion() {
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const ejecutar = useCallback(async (escribir: () => Promise<unknown>, revertir?: () => void): Promise<boolean> => {
    setError(null);
    setOcupado(true);
    try {
      await escribir();
      return true;
    } catch (e) {
      revertir?.();
      setError(mensajeDeError(e));
      return false;
    } finally {
      setOcupado(false);
    }
  }, []);
  return { error, ocupado, ejecutar, limpiarError: useCallback(() => setError(null), []) };
}
