// Base de alimentos por 100 g (valores aproximados de tablas de composición
// habituales) con una porción típica. Permite calcular calorías y macros de lo
// que la persona come, por gramos o por porciones.

export interface AlimentoBase {
  id: string;
  nombre: string;
  /** Por 100 g (o 100 ml en líquidos). */
  kcal: number;
  proteinaG: number;
  carbosG: number;
  grasasG: number;
  porcion: { nombre: string; gramos: number };
}

const a = (id: string, nombre: string, kcal: number, p: number, c: number, g: number, porcion: string, gramos: number): AlimentoBase => ({
  id, nombre, kcal, proteinaG: p, carbosG: c, grasasG: g, porcion: { nombre: porcion, gramos },
});

export const ALIMENTOS_BASE: AlimentoBase[] = [
  // Proteínas animales
  a('pollo-pechuga', 'Pechuga de pollo cocida', 165, 31, 0, 3.6, '1 filete', 150),
  a('pollo-trutro', 'Trutro de pollo sin piel', 209, 26, 0, 11, '1 trutro', 120),
  a('pavo', 'Pavo (pechuga)', 135, 30, 0, 1, '1 filete', 150),
  a('vacuno-posta', 'Posta de vacuno', 158, 26, 0, 6, '1 bistec', 150),
  a('vacuno-molida', 'Carne molida 10 % grasa', 217, 26, 0, 12, '1 porción', 120),
  a('cerdo-lomo', 'Lomo de cerdo', 143, 26, 0, 3.5, '1 chuleta', 150),
  a('salmon', 'Salmón', 208, 20, 0, 13, '1 filete', 150),
  a('merluza', 'Merluza', 90, 18, 0, 1.5, '1 filete', 180),
  a('atun-agua', 'Atún al agua', 116, 26, 0, 1, '1 lata escurrida', 120),
  a('jurel', 'Jurel en conserva', 150, 22, 0, 7, '1/2 lata', 125),
  a('camarones', 'Camarones', 99, 24, 0.2, 0.3, '1 porción', 150),
  a('huevo', 'Huevo', 143, 13, 1, 10, '1 huevo', 55),
  a('clara', 'Clara de huevo', 52, 11, 0.7, 0.2, '1 clara', 33),
  a('jamon-pavo', 'Jamón de pavo', 104, 18, 2, 2.5, '2 láminas', 40),
  // Lácteos y bebidas
  a('leche-descremada', 'Leche descremada', 35, 3.4, 5, 0.1, '1 vaso', 200),
  a('leche-entera', 'Leche entera', 61, 3.2, 4.7, 3.3, '1 vaso', 200),
  a('bebida-soya', 'Bebida de soya', 33, 3, 0.7, 1.8, '1 vaso', 200),
  a('yogur-griego', 'Yogur griego natural', 97, 9, 4, 5, '1 pote', 170),
  a('yogur-proteina', 'Yogur proteico', 60, 10, 4, 0.2, '1 pote', 150),
  a('quesillo', 'Quesillo', 98, 12, 3, 4, '1 tajada', 50),
  a('queso-fresco', 'Queso fresco', 200, 15, 3, 14, '1 tajada', 30),
  a('queso-gauda', 'Queso gauda', 356, 25, 2, 27, '1 lámina', 20),
  a('proteina-polvo', 'Proteína en polvo (whey)', 380, 78, 8, 5, '1 scoop', 30),
  // Granos, panes y legumbres
  a('arroz-cocido', 'Arroz blanco cocido', 130, 2.7, 28, 0.3, '1 taza', 160),
  a('arroz-integral-cocido', 'Arroz integral cocido', 123, 2.7, 26, 1, '1 taza', 160),
  a('fideos-cocidos', 'Fideos cocidos', 158, 5.8, 31, 0.9, '1 plato', 200),
  a('quinoa-cocida', 'Quinoa cocida', 120, 4.4, 21, 1.9, '1 taza', 185),
  a('avena', 'Avena', 389, 17, 66, 7, '1/2 taza', 40),
  a('pan-marraqueta', 'Marraqueta', 270, 8.5, 56, 1.2, '1 unidad', 100),
  a('pan-integral', 'Pan de molde integral', 250, 12, 41, 3.5, '1 rebanada', 30),
  a('pan-pita', 'Pan pita integral', 266, 9.8, 55, 1.2, '1 unidad', 60),
  a('tortilla-trigo', 'Tortilla de trigo integral', 300, 9, 49, 7, '1 unidad', 40),
  a('galleta-arroz', 'Galleta de arroz', 387, 8, 81, 3, '1 unidad', 9),
  a('lentejas-cocidas', 'Lentejas cocidas', 116, 9, 20, 0.4, '1 plato', 250),
  a('porotos-cocidos', 'Porotos cocidos', 127, 8.7, 23, 0.5, '1 plato', 250),
  a('garbanzos-cocidos', 'Garbanzos cocidos', 164, 8.9, 27, 2.6, '1 taza', 160),
  a('papa-cocida', 'Papa cocida', 87, 1.9, 20, 0.1, '1 papa mediana', 150),
  a('camote', 'Camote asado', 90, 2, 21, 0.2, '1 unidad', 150),
  a('choclo', 'Choclo', 96, 3.4, 21, 1.5, '1 taza', 150),
  a('tofu', 'Tofu firme', 144, 17, 3, 8.7, '1 porción', 120),
  // Frutas
  a('platano', 'Plátano', 89, 1.1, 23, 0.3, '1 unidad', 120),
  a('manzana', 'Manzana', 52, 0.3, 14, 0.2, '1 unidad', 180),
  a('naranja', 'Naranja', 47, 0.9, 12, 0.1, '1 unidad', 180),
  a('frutillas', 'Frutillas', 32, 0.7, 7.7, 0.3, '1 taza', 150),
  a('frutos-rojos', 'Frutos rojos', 50, 0.7, 12, 0.3, '1 taza', 140),
  a('uvas', 'Uvas', 69, 0.7, 18, 0.2, '1 taza', 150),
  a('kiwi', 'Kiwi', 61, 1.1, 15, 0.5, '1 unidad', 75),
  a('palta', 'Palta', 160, 2, 9, 15, '1/2 unidad', 100),
  // Verduras
  a('lechuga', 'Lechuga', 15, 1.4, 2.9, 0.2, '1 plato', 80),
  a('tomate', 'Tomate', 18, 0.9, 3.9, 0.2, '1 unidad', 120),
  a('brocoli', 'Brócoli', 35, 2.4, 7, 0.4, '1 taza', 150),
  a('zanahoria', 'Zanahoria', 41, 0.9, 10, 0.2, '1 unidad', 80),
  a('espinaca', 'Espinaca', 23, 2.9, 3.6, 0.4, '1 taza', 60),
  a('zapallo-italiano', 'Zapallo italiano', 17, 1.2, 3.1, 0.3, '1 unidad', 200),
  a('pepino', 'Pepino', 15, 0.7, 3.6, 0.1, '1 unidad', 200),
  a('ensalada-mixta', 'Ensalada mixta (sin aliño)', 20, 1.2, 4, 0.2, '1 plato', 150),
  // Grasas, frutos secos y otros
  a('aceite-oliva', 'Aceite de oliva', 884, 0, 0, 100, '1 cucharada', 10),
  a('mantequilla-mani', 'Mantequilla de maní', 588, 25, 20, 50, '1 cucharada', 16),
  a('almendras', 'Almendras', 579, 21, 22, 50, '1 puñado', 25),
  a('nueces', 'Nueces', 654, 15, 14, 65, '1 puñado', 25),
  a('hummus', 'Hummus', 166, 8, 14, 10, '2 cucharadas', 40),
  a('chocolate-70', 'Chocolate 70 % cacao', 598, 7.8, 46, 43, '2 cuadritos', 20),
  a('miel', 'Miel', 304, 0.3, 82, 0, '1 cucharadita', 7),
  a('azucar', 'Azúcar', 387, 0, 100, 0, '1 cucharadita', 5),
  // Preparaciones y bebidas comunes
  a('empanada-pino', 'Empanada de pino (horno)', 270, 10, 28, 13, '1 unidad', 250),
  a('completo', 'Completo italiano', 250, 8, 24, 14, '1 unidad', 220),
  a('pizza', 'Pizza (masa normal)', 266, 11, 33, 10, '1 trozo', 110),
  a('sushi', 'Sushi (rolls)', 150, 5, 26, 3, '1 roll de 8 piezas', 220),
  a('papas-fritas', 'Papas fritas', 312, 3.4, 41, 15, '1 porción', 120),
  a('barra-proteina', 'Barra de proteína', 380, 30, 35, 13, '1 barra', 60),
  a('cerveza', 'Cerveza', 43, 0.5, 3.6, 0, '1 lata', 350),
  a('vino', 'Vino tinto', 85, 0.1, 2.6, 0, '1 copa', 150),
  a('bebida-azucar', 'Bebida con azúcar', 42, 0, 10.6, 0, '1 lata', 350),
  a('jugo-naranja', 'Jugo de naranja', 45, 0.7, 10, 0.2, '1 vaso', 200),
];

const normalizar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/** Busca por nombre sin importar tildes ni mayúsculas; primero los que empiezan con el texto. */
export function buscarAlimentos(texto: string, limite = 8): AlimentoBase[] {
  const q = normalizar(texto);
  if (q.length < 2) return [];
  const palabras = q.split(/\s+/);
  return ALIMENTOS_BASE.map((x) => ({ x, n: normalizar(x.nombre) }))
    .filter(({ n }) => palabras.every((p) => n.includes(p)))
    .sort((u, v) => Number(!u.n.startsWith(q)) - Number(!v.n.startsWith(q)) || u.n.length - v.n.length)
    .slice(0, limite)
    .map(({ x }) => x);
}

export interface Calculo {
  gramos: number;
  kcal: number;
  proteinaG: number;
  carbosG: number;
  grasasG: number;
  /** Texto para el registro, p. ej. "Arroz blanco cocido (160 g)". */
  nombre: string;
}

/** Calorías y macros de una cantidad, en gramos o en porciones. */
export function calcularAlimento(al: AlimentoBase, cantidad: number, unidad: 'g' | 'porcion'): Calculo {
  const gramos = Math.round(unidad === 'g' ? cantidad : cantidad * al.porcion.gramos);
  const f = gramos / 100;
  const r1 = (n: number) => Math.round(n * f * 10) / 10;
  return { gramos, kcal: Math.round(al.kcal * f), proteinaG: r1(al.proteinaG), carbosG: r1(al.carbosG), grasasG: r1(al.grasasG), nombre: `${al.nombre} (${gramos} g)` };
}
