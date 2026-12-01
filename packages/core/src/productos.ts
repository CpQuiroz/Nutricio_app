import type { AlimentoBase } from './alimentos-base';

// Productos envasados (Open Food Facts) y alimentos propios del usuario.
// Todo se expresa por 100 g (o 100 ml) para usar la misma calculadora que la
// base de alimentos. Si un dato falta o no es plausible NO se inventa: el
// producto queda "incompleto" y la persona completa los valores.
//
// Open Food Facts: base abierta (licencia ODbL); hay que citar la fuente.

export const FUENTE_OPEN_FOOD_FACTS = 'Open Food Facts (openfoodfacts.org, licencia ODbL)';

export type OrigenAlimento = 'base' | 'propio' | 'openfoodfacts';

export interface Producto extends AlimentoBase {
  origen: OrigenAlimento;
  marca: string | null;
  /** Código de barras (EAN/UPC), solo dígitos. */
  codigo: string | null;
  /** Campos que faltan o no son plausibles: la persona debe revisarlos antes de usar. */
  faltantes: ('kcal' | 'proteinaG' | 'carbosG' | 'grasasG')[];
}

export const LIMITES_POR_100G = { kcal: 900, macro: 100 } as const;

/** EAN-8, UPC-A (12), EAN-13 o GTIN-14. */
export function esCodigoValido(codigo: string): boolean {
  return /^\d{8}$|^\d{12,14}$/.test(codigo);
}

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v.replace(',', '.')) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : null;
};
const texto = (v: unknown, max = 80): string | null => {
  if (typeof v !== 'string') return null;
  // Sin caracteres de control; espacios normalizados.
  const t = v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return t ? t.slice(0, max) : null;
};

/**
 * Convierte un producto de Open Food Facts (respuesta de /api/v2/product o un
 * resultado de búsqueda) a nuestro formato. Devuelve null si no tiene nombre
 * o código válido.
 */
export function normalizarProductoOFF(p: unknown): Producto | null {
  if (!p || typeof p !== 'object') return null;
  const o = p as Record<string, unknown>;
  const codigo = typeof o.code === 'string' ? o.code.replace(/\D/g, '') : '';
  const nombre = texto(o.product_name_es) ?? texto(o.product_name) ?? texto(o.generic_name);
  if (!nombre || !esCodigoValido(codigo)) return null;

  const marcas = Array.isArray(o.brands) ? o.brands.map(String) : typeof o.brands === 'string' ? o.brands.split(',') : [];
  const marca = texto(marcas[0]?.replace(/^[a-z]{2}:/, ''), 40);

  const n = (o.nutriments && typeof o.nutriments === 'object' ? o.nutriments : {}) as Record<string, unknown>;
  let kcal = num(n['energy-kcal_100g']);
  if (kcal === null) {
    const kj = num(n['energy-kj_100g']) ?? num(n.energy_100g);
    kcal = kj === null ? null : kj / 4.184;
  }
  const valores = {
    kcal,
    proteinaG: num(n.proteins_100g),
    carbosG: num(n.carbohydrates_100g),
    grasasG: num(n.fat_100g),
  };
  const faltantes: Producto['faltantes'] = [];
  for (const k of ['kcal', 'proteinaG', 'carbosG', 'grasasG'] as const) {
    const v = valores[k];
    const max = k === 'kcal' ? LIMITES_POR_100G.kcal : LIMITES_POR_100G.macro;
    if (v === null || v < 0 || v > max) faltantes.push(k);
  }
  // Coherencia: las calorías no pueden ser muy distintas a 4·P + 4·C + 9·G (tolerancia por fibra, alcohol y redondeos).
  if (!faltantes.length) {
    const estimadas = 4 * valores.proteinaG! + 4 * valores.carbosG! + 9 * valores.grasasG!;
    if (Math.abs(estimadas - valores.kcal!) > Math.max(40, valores.kcal! * 0.35)) faltantes.push('kcal');
  }

  const cantidad = num(o.serving_quantity);
  const tamano = texto(o.serving_size, 40);
  const porcion = cantidad !== null && cantidad > 0 && cantidad <= 2000 ? { nombre: tamano ?? `${Math.round(cantidad)} g`, gramos: Math.round(cantidad) } : { nombre: '100 g', gramos: 100 };
  const r1 = (v: number | null) => (v === null ? 0 : Math.round(v * 10) / 10);

  return {
    id: `off-${codigo}`,
    origen: 'openfoodfacts',
    nombre,
    marca,
    codigo,
    kcal: Math.round(valores.kcal ?? 0),
    proteinaG: r1(valores.proteinaG),
    carbosG: r1(valores.carbosG),
    grasasG: r1(valores.grasasG),
    porcion,
    faltantes,
  };
}

/* ─────────────────────────── Alimentos propios ─────────────────────────── */

export interface AlimentoPropio {
  id: string;
  nombre: string;
  marca: string | null;
  codigo: string | null;
  kcal: number;
  proteinaG: number;
  carbosG: number;
  grasasG: number;
  porcionNombre: string | null;
  porcionG: number | null;
}

export type NuevoAlimentoPropio = Omit<AlimentoPropio, 'id'>;

export interface BorradorAlimento {
  nombre: string;
  marca: string;
  codigo: string;
  kcal: string;
  proteinaG: string;
  carbosG: string;
  grasasG: string;
  porcionNombre: string;
  porcionG: string;
}

export const BORRADOR_ALIMENTO_VACIO: BorradorAlimento = { nombre: '', marca: '', codigo: '', kcal: '', proteinaG: '', carbosG: '', grasasG: '', porcionNombre: '', porcionG: '' };

export type ErroresAlimento = Partial<Record<keyof BorradorAlimento, string>>;

const aNumero = (v: string): number | null => (v.trim() === '' ? null : num(v.trim()));

export function validarAlimento(b: BorradorAlimento): { errores: ErroresAlimento; valor: NuevoAlimentoPropio | null } {
  const errores: ErroresAlimento = {};
  const nombre = texto(b.nombre);
  if (!nombre) errores.nombre = 'Escribe el nombre.';
  const codigo = b.codigo.replace(/\s/g, '');
  if (codigo && !esCodigoValido(codigo)) errores.codigo = 'El código de barras tiene 8, 12, 13 o 14 dígitos.';
  const campos = { kcal: aNumero(b.kcal), proteinaG: aNumero(b.proteinaG), carbosG: aNumero(b.carbosG), grasasG: aNumero(b.grasasG) };
  for (const k of ['kcal', 'proteinaG', 'carbosG', 'grasasG'] as const) {
    const v = campos[k];
    const max = k === 'kcal' ? LIMITES_POR_100G.kcal : LIMITES_POR_100G.macro;
    if (v === null) errores[k] = 'Completa este valor (por 100 g).';
    else if (v < 0 || v > max) errores[k] = `Usa un valor entre 0 y ${max}.`;
  }
  if (!errores.proteinaG && !errores.carbosG && !errores.grasasG && campos.proteinaG! + campos.carbosG! + campos.grasasG! > 100) {
    errores.grasasG = 'Proteína + carbos + grasas no pueden sumar más de 100 g por cada 100 g.';
  }
  const porcionG = aNumero(b.porcionG);
  if (b.porcionG.trim() && (porcionG === null || porcionG <= 0 || porcionG > 2000)) errores.porcionG = 'Usa entre 1 y 2.000 g.';
  if (Object.keys(errores).length) return { errores, valor: null };
  return {
    errores,
    valor: {
      nombre: nombre!,
      marca: texto(b.marca, 40),
      codigo: codigo || null,
      kcal: Math.round(campos.kcal!),
      proteinaG: Math.round(campos.proteinaG! * 10) / 10,
      carbosG: Math.round(campos.carbosG! * 10) / 10,
      grasasG: Math.round(campos.grasasG! * 10) / 10,
      porcionNombre: porcionG ? (texto(b.porcionNombre, 40) ?? `${Math.round(porcionG)} g`) : null,
      porcionG: porcionG ? Math.round(porcionG) : null,
    },
  };
}

export function propioAProducto(a: AlimentoPropio): Producto {
  return {
    id: `propio-${a.id}`,
    origen: 'propio',
    nombre: a.nombre,
    marca: a.marca,
    codigo: a.codigo,
    kcal: a.kcal,
    proteinaG: a.proteinaG,
    carbosG: a.carbosG,
    grasasG: a.grasasG,
    porcion: a.porcionG ? { nombre: a.porcionNombre ?? `${a.porcionG} g`, gramos: a.porcionG } : { nombre: '100 g', gramos: 100 },
    faltantes: [],
  };
}

/** Borrador para guardar un producto (p. ej. escaneado) como alimento propio, con los valores que tenga. */
export function productoABorrador(p: Producto): BorradorAlimento {
  const v = (k: Producto['faltantes'][number]) => (p.faltantes.includes(k) ? '' : String(p[k]));
  return {
    nombre: p.nombre,
    marca: p.marca ?? '',
    codigo: p.codigo ?? '',
    kcal: v('kcal'),
    proteinaG: v('proteinaG'),
    carbosG: v('carbosG'),
    grasasG: v('grasasG'),
    porcionNombre: p.porcion.gramos === 100 && p.porcion.nombre === '100 g' ? '' : p.porcion.nombre,
    porcionG: p.porcion.gramos === 100 && p.porcion.nombre === '100 g' ? '' : String(p.porcion.gramos),
  };
}

const normalizar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/** Filtra alimentos propios por nombre o marca (sin tildes ni mayúsculas). */
export function buscarPropios(lista: readonly AlimentoPropio[], q: string, limite = 8): AlimentoPropio[] {
  const palabras = normalizar(q).split(/\s+/).filter(Boolean);
  if (!palabras.length) return lista.slice(0, limite);
  return lista.filter((a) => palabras.every((p) => normalizar(`${a.nombre} ${a.marca ?? ''}`).includes(p))).slice(0, limite);
}
