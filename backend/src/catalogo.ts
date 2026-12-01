import { esCodigoValido, normalizarProductoOFF, type Producto } from '@nutri/core';

// Catálogo de productos envasados sobre Open Food Facts (gratis, abierto).
// El backend consulta en nombre de la app: así el teléfono o el navegador de
// la persona no se conecta a terceros (no comparte su IP) y podemos limitar el
// uso según las reglas de Open Food Facts (búsquedas: 10 por minuto por IP).
// Solo se envía el código de barras o el texto buscado; nunca datos personales.

export interface Catalogo {
  porCodigo(codigo: string): Promise<Producto | null>;
  buscar(texto: string): Promise<Producto[]>;
}

const UA = 'Nutri/0.1 (app de nutricion; https://github.com/CpQuiroz/Nutricio_app)';
const CAMPOS = 'code,product_name,product_name_es,generic_name,brands,serving_size,serving_quantity,nutriments';
const TIEMPO_MAX_MS = 6000;
const CACHE_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX = 1000;

export class ErrorCatalogo extends Error {
  constructor(readonly tipo: 'limite' | 'no_disponible', mensaje: string) {
    super(mensaje);
  }
}

/** Limitador de ventana deslizante (global, por instancia). */
export function limitador(maximo: number, ventanaMs: number, ahora = () => Date.now()) {
  const marcas: number[] = [];
  return () => {
    const t = ahora();
    while (marcas.length && t - marcas[0]! >= ventanaMs) marcas.shift();
    if (marcas.length >= maximo) return false;
    marcas.push(t);
    return true;
  };
}

function cache<T>() {
  const m = new Map<string, { v: T; hasta: number }>();
  return {
    leer(k: string): T | undefined {
      const e = m.get(k);
      if (!e) return undefined;
      if (e.hasta < Date.now()) return void m.delete(k);
      return e.v;
    },
    guardar(k: string, v: T) {
      if (m.size >= CACHE_MAX) m.delete(m.keys().next().value!);
      m.set(k, { v, hasta: Date.now() + CACHE_MS });
    },
  };
}

export function catalogoOpenFoodFacts(f: typeof fetch = fetch): Catalogo {
  const productos = cache<Producto | null>();
  const busquedas = cache<Producto[]>();
  const permitirBusqueda = limitador(10, 60_000);
  const permitirProducto = limitador(90, 60_000);

  const pedir = async (url: string): Promise<unknown> => {
    let r: Response;
    try {
      r = await f(url, { headers: { 'user-agent': UA, accept: 'application/json' }, signal: AbortSignal.timeout(TIEMPO_MAX_MS), redirect: 'error' });
    } catch {
      throw new ErrorCatalogo('no_disponible', 'La base de productos no respondió. Intenta de nuevo o escribe los valores a mano.');
    }
    if (r.status === 404) return null;
    if (r.status === 429) throw new ErrorCatalogo('limite', 'Hay muchas búsquedas en este momento. Intenta en un minuto.');
    if (!r.ok) throw new ErrorCatalogo('no_disponible', 'La base de productos no está disponible ahora. Intenta más tarde o escribe los valores a mano.');
    const tipo = r.headers.get('content-type') ?? '';
    if (!tipo.includes('json')) throw new ErrorCatalogo('no_disponible', 'La base de productos no está disponible ahora. Intenta más tarde o escribe los valores a mano.');
    return r.json();
  };

  return {
    async porCodigo(codigo) {
      if (!esCodigoValido(codigo)) return null;
      const enCache = productos.leer(codigo);
      if (enCache !== undefined) return enCache;
      if (!permitirProducto()) throw new ErrorCatalogo('limite', 'Hay muchas consultas en este momento. Intenta en un minuto.');
      const j = (await pedir(`https://world.openfoodfacts.org/api/v2/product/${codigo}.json?fields=${CAMPOS}`)) as { status?: number; product?: unknown } | null;
      const p = j && j.status === 1 && j.product ? normalizarProductoOFF({ ...(j.product as object), code: codigo }) : null;
      productos.guardar(codigo, p);
      return p;
    },
    async buscar(texto) {
      const clave = texto.toLowerCase();
      const enCache = busquedas.leer(clave);
      if (enCache) return enCache;
      if (!permitirBusqueda()) throw new ErrorCatalogo('limite', 'Hay muchas búsquedas en este momento. Intenta en un minuto.');
      const consultar = async (t: string) => {
        const j = (await pedir(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(t)}&page_size=20&fields=${CAMPOS}`)) as { hits?: unknown[] } | null;
        return (j?.hits ?? []).map(normalizarProductoOFF).filter((p): p is Producto => p !== null);
      };
      let lista = await consultar(texto);
      // El buscador exige todas las palabras: con 3 o más y sin resultados, reintenta una vez con las 2 primeras.
      const palabras = texto.split(/\s+/).filter(Boolean);
      if (!lista.length && palabras.length > 2 && permitirBusqueda()) lista = await consultar(palabras.slice(0, 2).join(' '));
      // Primero los completos; sin repetidos por código.
      const unicos = [...new Map(lista.map((p) => [p.codigo, p])).values()].sort((a, b) => a.faltantes.length - b.faltantes.length).slice(0, 12);
      busquedas.guardar(clave, unicos);
      return unicos;
    },
  };
}
