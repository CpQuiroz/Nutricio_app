import type { Momento } from './tipos';

// Recetas base para el plan semanal. Valores por porción, aproximados.
// Los ingredientes llevan una clave estable para sumar la lista de compras.

export type Categoria = 'proteinas' | 'lacteos' | 'granos' | 'frutas_verduras' | 'despensa';

export const CATEGORIAS: { id: Categoria; nombre: string }[] = [
  { id: 'proteinas', nombre: 'Carnes, pescados y huevos' },
  { id: 'lacteos', nombre: 'Lácteos' },
  { id: 'granos', nombre: 'Granos y legumbres' },
  { id: 'frutas_verduras', nombre: 'Frutas y verduras' },
  { id: 'despensa', nombre: 'Despensa' },
];

export interface Ingrediente {
  clave: string;
  nombre: string;
  cantidad: number;
  unidad: 'g' | 'ml' | 'un';
  categoria: Categoria;
}

export interface Receta {
  id: string;
  momento: Momento;
  nombre: string;
  kcal: number;
  proteinaG: number;
  carbosG: number;
  grasasG: number;
  ingredientes: Ingrediente[];
}

const i = (clave: string, nombre: string, cantidad: number, unidad: Ingrediente['unidad'], categoria: Categoria): Ingrediente => ({ clave, nombre, cantidad, unidad, categoria });

export const RECETAS: Receta[] = [
  // Desayunos
  { id: 'd-avena', momento: 'desayuno', nombre: 'Avena con yogur griego y plátano', kcal: 450, proteinaG: 28, carbosG: 65, grasasG: 9,
    ingredientes: [i('avena', 'Avena', 60, 'g', 'granos'), i('yogur-griego', 'Yogur griego natural', 170, 'g', 'lacteos'), i('platano', 'Plátano', 1, 'un', 'frutas_verduras')] },
  { id: 'd-huevos-pan', momento: 'desayuno', nombre: 'Huevos revueltos con pan integral', kcal: 420, proteinaG: 26, carbosG: 32, grasasG: 20,
    ingredientes: [i('huevo', 'Huevos', 3, 'un', 'proteinas'), i('pan-integral', 'Pan integral', 2, 'un', 'granos'), i('tomate', 'Tomate', 1, 'un', 'frutas_verduras')] },
  { id: 'd-tostada-palta', momento: 'desayuno', nombre: 'Tostadas con palta y huevo', kcal: 430, proteinaG: 19, carbosG: 34, grasasG: 24,
    ingredientes: [i('pan-integral', 'Pan integral', 2, 'un', 'granos'), i('palta', 'Palta', 0.5, 'un', 'frutas_verduras'), i('huevo', 'Huevos', 2, 'un', 'proteinas')] },
  { id: 'd-batido', momento: 'desayuno', nombre: 'Batido de proteína con avena y frutos rojos', kcal: 380, proteinaG: 32, carbosG: 48, grasasG: 6,
    ingredientes: [i('proteina-polvo', 'Proteína en polvo', 30, 'g', 'despensa'), i('avena', 'Avena', 40, 'g', 'granos'), i('frutos-rojos', 'Frutos rojos congelados', 100, 'g', 'frutas_verduras'), i('leche', 'Leche descremada', 250, 'ml', 'lacteos')] },
  // Almuerzos
  { id: 'a-pollo-arroz', momento: 'almuerzo', nombre: 'Pollo con arroz y ensalada', kcal: 620, proteinaG: 48, carbosG: 70, grasasG: 14,
    ingredientes: [i('pechuga-pollo', 'Pechuga de pollo', 180, 'g', 'proteinas'), i('arroz', 'Arroz', 80, 'g', 'granos'), i('lechuga', 'Lechuga', 0.25, 'un', 'frutas_verduras'), i('aceite-oliva', 'Aceite de oliva', 10, 'ml', 'despensa')] },
  { id: 'a-lentejas', momento: 'almuerzo', nombre: 'Lentejas con verduras y huevo duro', kcal: 560, proteinaG: 32, carbosG: 72, grasasG: 13,
    ingredientes: [i('lentejas', 'Lentejas', 100, 'g', 'granos'), i('zanahoria', 'Zanahoria', 1, 'un', 'frutas_verduras'), i('cebolla', 'Cebolla', 0.5, 'un', 'frutas_verduras'), i('huevo', 'Huevos', 1, 'un', 'proteinas')] },
  { id: 'a-carne-papas', momento: 'almuerzo', nombre: 'Posta con papas cocidas y brócoli', kcal: 640, proteinaG: 46, carbosG: 58, grasasG: 22,
    ingredientes: [i('posta', 'Posta de vacuno', 170, 'g', 'proteinas'), i('papa', 'Papas', 250, 'g', 'frutas_verduras'), i('brocoli', 'Brócoli', 150, 'g', 'frutas_verduras')] },
  { id: 'a-atun-quinoa', momento: 'almuerzo', nombre: 'Bowl de quinoa con atún y palta', kcal: 590, proteinaG: 42, carbosG: 55, grasasG: 21,
    ingredientes: [i('quinoa', 'Quinoa', 70, 'g', 'granos'), i('atun', 'Atún al agua (lata)', 1, 'un', 'proteinas'), i('palta', 'Palta', 0.5, 'un', 'frutas_verduras'), i('tomate', 'Tomate', 1, 'un', 'frutas_verduras')] },
  { id: 'a-pavo-fideos', momento: 'almuerzo', nombre: 'Fideos integrales con pavo molido', kcal: 650, proteinaG: 45, carbosG: 78, grasasG: 15,
    ingredientes: [i('fideos-integrales', 'Fideos integrales', 90, 'g', 'granos'), i('pavo-molido', 'Pavo molido', 150, 'g', 'proteinas'), i('salsa-tomate', 'Salsa de tomate', 120, 'g', 'despensa')] },
  // Cenas
  { id: 'c-salmon-camote', momento: 'cena', nombre: 'Salmón con camote', kcal: 520, proteinaG: 38, carbosG: 42, grasasG: 20,
    ingredientes: [i('salmon', 'Salmón', 150, 'g', 'proteinas'), i('camote', 'Camote', 200, 'g', 'frutas_verduras'), i('limon', 'Limón', 1, 'un', 'frutas_verduras')] },
  { id: 'c-omelette', momento: 'cena', nombre: 'Omelette de espinaca y queso fresco', kcal: 380, proteinaG: 30, carbosG: 8, grasasG: 25,
    ingredientes: [i('huevo', 'Huevos', 3, 'un', 'proteinas'), i('espinaca', 'Espinaca', 80, 'g', 'frutas_verduras'), i('queso-fresco', 'Queso fresco', 60, 'g', 'lacteos')] },
  { id: 'c-pollo-verduras', momento: 'cena', nombre: 'Pollo salteado con verduras', kcal: 430, proteinaG: 42, carbosG: 20, grasasG: 18,
    ingredientes: [i('pechuga-pollo', 'Pechuga de pollo', 160, 'g', 'proteinas'), i('pimenton', 'Pimentón', 1, 'un', 'frutas_verduras'), i('zapallo-italiano', 'Zapallo italiano', 1, 'un', 'frutas_verduras'), i('aceite-oliva', 'Aceite de oliva', 10, 'ml', 'despensa')] },
  { id: 'c-tacos-pavo', momento: 'cena', nombre: 'Tortillas integrales con pavo y ensalada', kcal: 480, proteinaG: 36, carbosG: 44, grasasG: 16,
    ingredientes: [i('tortilla-integral', 'Tortillas integrales', 2, 'un', 'granos'), i('pavo-molido', 'Pavo molido', 120, 'g', 'proteinas'), i('lechuga', 'Lechuga', 0.25, 'un', 'frutas_verduras'), i('tomate', 'Tomate', 1, 'un', 'frutas_verduras')] },
  // Snacks
  { id: 's-yogur-nueces', momento: 'snack', nombre: 'Yogur griego con nueces', kcal: 240, proteinaG: 18, carbosG: 10, grasasG: 14,
    ingredientes: [i('yogur-griego', 'Yogur griego natural', 170, 'g', 'lacteos'), i('nueces', 'Nueces', 20, 'g', 'despensa')] },
  { id: 's-fruta-mani', momento: 'snack', nombre: 'Manzana con mantequilla de maní', kcal: 250, proteinaG: 7, carbosG: 27, grasasG: 14,
    ingredientes: [i('manzana', 'Manzana', 1, 'un', 'frutas_verduras'), i('mantequilla-mani', 'Mantequilla de maní', 25, 'g', 'despensa')] },
  { id: 's-batido', momento: 'snack', nombre: 'Batido de proteína', kcal: 150, proteinaG: 26, carbosG: 6, grasasG: 2,
    ingredientes: [i('proteina-polvo', 'Proteína en polvo', 30, 'g', 'despensa'), i('leche', 'Leche descremada', 200, 'ml', 'lacteos')] },
  { id: 's-quesillo', momento: 'snack', nombre: 'Quesillo con galletas de arroz', kcal: 210, proteinaG: 16, carbosG: 22, grasasG: 6,
    ingredientes: [i('quesillo', 'Quesillo', 100, 'g', 'lacteos'), i('galletas-arroz', 'Galletas de arroz', 3, 'un', 'granos')] },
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

/**
 * Arma un plan de 7 días que se acerque a la meta de kcal y proteína diaria,
 * variando recetas (cada una se repite como máximo 2 veces en la semana).
 * Determinista: misma meta → mismo plan.
 */
export function generarPlanSemanal(meta: { kcal: number; proteinaG: number }): PlanSemanal {
  const por = MOMENTOS_ORDEN.map((m) => RECETAS.filter((r) => r.momento === m));
  const usos = new Map<string, number>();
  const plan: PlanSemanal = [];
  for (let dia = 0; dia < 7; dia++) {
    let mejor: Receta[] | null = null;
    let mejorCosto = Infinity;
    for (const d of por[0]!) for (const a of por[1]!) for (const c of por[2]!) for (const s of por[3]!) {
      const combo = [d, a, c, s];
      if (combo.some((r) => (usos.get(r.id) ?? 0) >= 2)) continue;
      const base = combo.reduce((t, r) => t + r.kcal, 0);
      const f = Math.min(PORCIONES_MAX, Math.max(PORCIONES_MIN, Math.round((meta.kcal / base) * 4) / 4));
      const kcal = base * f;
      const prot = combo.reduce((t, r) => t + r.proteinaG, 0) * f;
      const repetidas = combo.reduce((t, r) => t + (usos.get(r.id) ?? 0), 0);
      // Pesa más pasarse de calorías que quedarse corto; la proteína corta penaliza.
      const costo = Math.abs(kcal - meta.kcal) * (kcal > meta.kcal ? 1.5 : 1) + Math.max(0, meta.proteinaG - prot) * 8 + repetidas * 60;
      if (costo < mejorCosto) {
        mejorCosto = costo;
        mejor = combo;
      }
    }
    const elegido = mejor ?? por.map((rs) => rs[dia % rs.length]!);
    for (const r of elegido) usos.set(r.id, (usos.get(r.id) ?? 0) + 1);
    // Escala todo el día en cuartos de porción para acercarse a la meta.
    const kcalBase = elegido.reduce((t, r) => t + r.kcal, 0);
    const porciones = Math.min(PORCIONES_MAX, Math.max(PORCIONES_MIN, Math.round((meta.kcal / kcalBase) * 4) / 4));
    plan.push(elegido.map((r) => ({ receta: r.id, porciones })));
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
