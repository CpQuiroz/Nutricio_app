import { useState } from 'react';
import {
  buscarAlimentos,
  buscarPropios,
  esCodigoValido,
  propioAProducto,
  validarAlimento,
  type AlimentoBase,
  type AlimentoPropio,
  type BorradorAlimento,
  type ErroresAlimento,
  type Producto,
} from '@nutri/core';
import { useAccion, useApp, useRecurso } from './react';
import { mensajeDeError } from './repositorio';

/* ─────────────── Buscador de alimentos: base + mis alimentos + productos ─────────────── */

const deBase = (a: AlimentoBase): Producto => ({ ...a, origen: 'base', marca: null, codigo: null, faltantes: [] });

type EstadoRed = { estado: 'inactivo' | 'buscando' | 'listo' | 'error'; error: string | null };

export function useBuscadorAlimentos() {
  const { repo, catalogo } = useApp();
  const accion = useAccion();
  const r = useRecurso(() => repo.listarAlimentosPropios(), [repo]);
  const propios = r.datos ?? [];
  const [red, setRed] = useState<EstadoRed>({ estado: 'inactivo', error: null });
  const [enInternet, setEnInternet] = useState<Producto[]>([]);

  /** Resultados inmediatos, sin red: primero mis alimentos, después la base. */
  const locales = (q: string): Producto[] => {
    if (q.trim().length < 2) return [];
    return [...buscarPropios(propios, q, 5).map(propioAProducto), ...buscarAlimentos(q, 8).map(deBase)];
  };

  const buscarEnInternet = async (q: string) => {
    if (!catalogo || q.trim().length < 2) return;
    setRed({ estado: 'buscando', error: null });
    try {
      setEnInternet(await catalogo.buscar(q.trim()));
      setRed({ estado: 'listo', error: null });
    } catch (e) {
      setEnInternet([]);
      setRed({ estado: 'error', error: mensajeDeError(e) });
    }
  };

  /** Busca un código de barras: primero en mis alimentos, después en la base de productos. */
  const buscarCodigo = async (codigo: string): Promise<{ producto: Producto | null; error: string | null }> => {
    const c = codigo.replace(/\D/g, '');
    if (!esCodigoValido(c)) return { producto: null, error: 'El código de barras tiene 8, 12, 13 o 14 dígitos.' };
    const propio = propios.find((a) => a.codigo === c);
    if (propio) return { producto: propioAProducto(propio), error: null };
    if (!catalogo) return { producto: null, error: 'La búsqueda por código necesita tu cuenta en la nube. Puedes guardar el producto a mano en Mis alimentos.' };
    try {
      return { producto: await catalogo.porCodigo(c), error: null };
    } catch (e) {
      return { producto: null, error: mensajeDeError(e) };
    }
  };

  /** Valida y guarda en Mis alimentos. Devuelve los errores (vacío si se guardó). */
  const guardarPropio = async (b: BorradorAlimento): Promise<{ errores: ErroresAlimento; guardado: AlimentoPropio | null }> => {
    const { errores, valor } = validarAlimento(b);
    if (!valor) return { errores, guardado: null };
    let guardado: AlimentoPropio | null = null;
    await accion.ejecutar(async () => {
      guardado = await repo.guardarAlimentoPropio(valor);
      r.actualizar((lista) => [...lista.filter((x) => x.id !== guardado!.id), guardado!].sort((a, b) => a.nombre.localeCompare(b.nombre)));
    });
    return { errores: {}, guardado };
  };

  const borrarPropio = (id: string) => {
    const previa = propios;
    r.actualizar((lista) => lista.filter((x) => x.id !== id));
    void accion.ejecutar(() => repo.borrarAlimentoPropio(id), () => r.actualizar(() => previa));
  };

  return {
    estado: r.estado,
    error: r.error,
    recargar: r.recargar,
    propios,
    locales,
    buscarEnInternet,
    enInternet,
    red: red.estado,
    errorRed: red.error,
    limpiarInternet: () => { setEnInternet([]); setRed({ estado: 'inactivo', error: null }); },
    internetDisponible: !!catalogo,
    buscarCodigo,
    guardarPropio,
    borrarPropio,
    ocupado: accion.ocupado,
    errorAccion: accion.error,
    limpiarError: accion.limpiarError,
  };
}
