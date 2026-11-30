import type { Momento } from './tipos';

// Recetas base para el plan semanal. Valores por porción, aproximados.
// Los ingredientes llevan una clave estable para sumar la lista de compras.

import { RECETAS, type Categoria, type Etiqueta, type Ingrediente, type Receta } from './recetario';

export { RECETAS, type Categoria, type Etiqueta, type Ingrediente, type Receta };

export const CATEGORIAS: { id: Categoria; nombre: string }[] = [
  { id: 'proteinas', nombre: 'Carnes, pescados, huevos y tofu' },
  { id: 'lacteos', nombre: 'Lácteos y bebidas vegetales' },
  { id: 'granos', nombre: 'Granos y legumbres' },
  { id: 'frutas_verduras', nombre: 'Frutas y verduras' },
  { id: 'despensa', nombre: 'Despensa' },
];

export const MOMENTOS_ORDEN: Momento[] = ['desayuno', 'almuerzo', 'cena', 'snack'];

export interface CeldaPlan {
  receta: string;
  /** Multiplicador de la porción base: 0,75 a 2 en pasos de 0,25. */
  porciones: number;
}

/** plan[día 0..6][momento 0..3] = receta y porciones, o null. */
export type PlanSemanal = (CeldaPlan | null)[][];

export const PORCIONES_MIN = 0.75;
export const PORCIONES_MAX = 2;

export function recetaPorId(id: string | null | undefined): Receta | undefined {
  return id ? RECETAS.find((r) => r.id === id) : undefined;
}

export function planVacio(): PlanSemanal {
  return Array.from({ length: 7 }, () => [null, null, null, null]);
}

/** Momentos de cada día según cuántas comidas hace la persona. */
export function momentosDelDia(comidasDia: 3 | 4 | 5 = 4): Momento[] {
  if (comidasDia === 3) return ['desayuno', 'almuerzo', 'cena'];
  if (comidasDia === 5) return ['desayuno', 'snack', 'almuerzo', 'snack', 'cena'];
  return ['desayuno', 'almuerzo', 'cena', 'snack'];
}

export interface OpcionesPlan {
  /** Recetas que se pueden usar (ya filtradas por dieta y restricciones). Por defecto, todas. */
  recetas?: Receta[];
  comidasDia?: 3 | 4 | 5;
  /** Puntaje extra por receta (p. ej. preferir rápidas o bajas en carbohidratos). */
  preferencia?: (r: Receta) => number;
}

/**
 * Arma un plan de 7 días que se acerque a la meta de kcal y proteína diaria,
 * variando recetas (cada una se repite como máximo 2 veces en la semana) y
 * escalando las porciones del día en cuartos (¾ a 2). Determinista.
 */
export function generarPlanSemanal(meta: { kcal: number; proteinaG: number }, opciones: OpcionesPlan = {}): PlanSemanal {
  const recetas = opciones.recetas ?? RECETAS;
  const momentos = momentosDelDia(opciones.comidasDia);
  const pref = opciones.preferencia ?? (() => 0);
  const por = momentos.map((m) => recetas.filter((r) => r.momento === m));
  const usos = new Map<string, number>();
  const plan: PlanSemanal = [];
  const escala = (base: number) => Math.min(PORCIONES_MAX, Math.max(PORCIONES_MIN, Math.round((meta.kcal / base) * 4) / 4));

  for (let dia = 0; dia < 7; dia++) {
    let mejor: (Receta | null)[] | null = null;
    let mejorCosto = Infinity;
    const combo: (Receta | null)[] = [];
    const explorar = (k: number) => {
      if (k === momentos.length) {
        const elegidas = combo.filter((r): r is Receta => r !== null);
        if (!elegidas.length) return;
        const base = elegidas.reduce((t, r) => t + r.kcal, 0);
        const f = escala(base);
        const kcal = base * f;
        const prot = elegidas.reduce((t, r) => t + r.proteinaG, 0) * f;
        const repetidas = elegidas.reduce((t, r) => t + (usos.get(r.id) ?? 0), 0);
        const gusto = elegidas.reduce((t, r) => t + pref(r), 0);
        // Pesa más pasarse de calorías que quedarse corto; la proteína corta penaliza.
        const costo = Math.abs(kcal - meta.kcal) * (kcal > meta.kcal ? 1.5 : 1) + Math.max(0, meta.proteinaG - prot) * 8 + repetidas * 60 - gusto * 40;
        if (costo < mejorCosto) {
          mejorCosto = costo;
          mejor = [...combo];
        }
        return;
      }
      const opciones = por[k]!;
      if (!opciones.length) {
        combo.push(null);
        explorar(k + 1);
        combo.pop();
        return;
      }
      for (const r of opciones) {
        if ((usos.get(r.id) ?? 0) >= 2 || combo.includes(r)) continue;
        combo.push(r);
        explorar(k + 1);
        combo.pop();
      }
    };
    explorar(0);
    const elegido: (Receta | null)[] = mejor ?? momentos.map((_, k) => por[k]![dia % Math.max(1, por[k]!.length)] ?? null);
    const reales = elegido.filter((r): r is Receta => r !== null);
    for (const r of reales) usos.set(r.id, (usos.get(r.id) ?? 0) + 1);
    const f = reales.length ? escala(reales.reduce((t, r) => t + r.kcal, 0)) : 1;
    plan.push(elegido.map((r) => (r ? { receta: r.id, porciones: f } : null)));
  }
  return plan;
}

export interface TotalesPlanDia {
  kcal: number;
  proteinaG: number;
}

export function totalesDelDia(fila: (CeldaPlan | null)[]): TotalesPlanDia {
  return fila.reduce<TotalesPlanDia>((t, c) => {
    const r = recetaPorId(c?.receta);
    return r && c ? { kcal: t.kcal + Math.round(r.kcal * c.porciones), proteinaG: t.proteinaG + Math.round(r.proteinaG * c.porciones) } : t;
  }, { kcal: 0, proteinaG: 0 });
}

/** "1 porción", "1½ porciones", "¾ porción". */
export function textoPorciones(p: number): string {
  const entero = Math.floor(p);
  const frac = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[Math.round((p - entero) * 100) / 100] ?? '';
  return `${entero || ''}${frac}${!entero && !frac ? '0' : ''} ${p > 1 ? 'porciones' : 'porción'}`;
}

export interface ItemCompra {
  clave: string;
  nombre: string;
  cantidad: number;
  unidad: Ingrediente['unidad'];
  categoria: Categoria;
  texto: string;
}

function formatoCantidad(cantidad: number, unidad: Ingrediente['unidad']): string {
  if (unidad === 'un') {
    const n = Math.ceil(cantidad * 4) / 4; // cuartos: 1¼ palta
    const entero = Math.floor(n);
    const resto = n - entero;
    const frac = resto === 0.25 ? '¼' : resto === 0.5 ? '½' : resto === 0.75 ? '¾' : '';
    return `${entero || ''}${frac || (entero ? '' : '0')}`;
  }
  if (cantidad >= 1000) return `${(Math.round(cantidad / 100) / 10).toString().replace('.', ',')} ${unidad === 'g' ? 'kg' : 'l'}`;
  return `${Math.ceil(cantidad / 10) * 10} ${unidad}`;
}

/** Suma los ingredientes del plan y los agrupa por categoría. */
export function listaDeCompras(plan: PlanSemanal): ItemCompra[] {
  const suma = new Map<string, Omit<ItemCompra, 'texto'>>();
  for (const fila of plan) for (const celda of fila) {
    const r = recetaPorId(celda?.receta);
    if (!r || !celda) continue;
    for (const ing of r.ingredientes) {
      const cant = ing.cantidad * celda.porciones;
      const prev = suma.get(ing.clave);
      suma.set(ing.clave, prev ? { ...prev, cantidad: prev.cantidad + cant } : { clave: ing.clave, nombre: ing.nombre, cantidad: cant, unidad: ing.unidad, categoria: ing.categoria });
    }
  }
  const orden = CATEGORIAS.map((c) => c.id);
  return [...suma.values()]
    .map((x) => ({ ...x, texto: formatoCantidad(x.cantidad, x.unidad) }))
    .sort((a, b) => orden.indexOf(a.categoria) - orden.indexOf(b.categoria) || a.nombre.localeCompare(b.nombre, 'es'));
}
