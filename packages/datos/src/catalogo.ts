import type { Producto } from '@nutri/core';
import { ErrorDatos } from './repositorio';

/** Productos envasados (Open Food Facts) a través de nuestra API: la app no se conecta directo a terceros. */
export interface ClienteCatalogo {
  porCodigo(codigo: string): Promise<Producto | null>;
  buscar(texto: string): Promise<Producto[]>;
}

export function catalogoHttp(urlBase: string, token: () => Promise<string | null>): ClienteCatalogo {
  const base = urlBase.replace(/\/$/, '');
  const pedir = async <T>(ruta: string): Promise<T> => {
    const t = await token();
    if (!t) throw new ErrorDatos('Tu sesión expiró. Vuelve a ingresar.');
    let res: Response;
    try {
      res = await fetch(`${base}${ruta}`, { headers: { authorization: `Bearer ${t}` } });
    } catch (e) {
      throw new ErrorDatos('No pudimos conectarnos. Revisa tu conexión o escribe los valores a mano.', e);
    }
    const cuerpo = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) throw new ErrorDatos(cuerpo.error ?? 'La búsqueda de productos no está disponible ahora. Escribe los valores a mano.');
    return cuerpo;
  };
  return {
    porCodigo: async (codigo) => (await pedir<{ producto: Producto | null }>(`/alimentos/codigo/${encodeURIComponent(codigo)}`)).producto,
    buscar: async (texto) => (await pedir<{ productos: Producto[] }>(`/alimentos/buscar?q=${encodeURIComponent(texto)}`)).productos,
  };
}
