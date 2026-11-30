import type { Momento } from './tipos';

// Recetario: valores por porción (aproximados), ingredientes con clave estable
// para la lista de compras, pasos de preparación y etiquetas para filtrar por
// dieta y restricciones.

export type Categoria = 'proteinas' | 'lacteos' | 'granos' | 'frutas_verduras' | 'despensa';

/** "vegana" implica "vegetariana". Las de alérgenos marcan que la receta LOS CONTIENE. */
export type Etiqueta = 'vegetariana' | 'vegana' | 'pescado' | 'mariscos' | 'lactosa' | 'gluten' | 'huevo' | 'frutos_secos';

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
  minutos: number;
  etiquetas: Etiqueta[];
  ingredientes: Ingrediente[];
  pasos: string[];
}

const i = (clave: string, nombre: string, cantidad: number, unidad: Ingrediente['unidad'], categoria: Categoria): Ingrediente => ({ clave, nombre, cantidad, unidad, categoria });
const VEG: Etiqueta[] = ['vegetariana'];
const VEGANA: Etiqueta[] = ['vegana', 'vegetariana'];

export const RECETAS: Receta[] = [
  // ─── Desayunos ───
  { id: 'd-avena', momento: 'desayuno', nombre: 'Avena con yogur griego y plátano', kcal: 450, proteinaG: 28, carbosG: 65, grasasG: 9, minutos: 5, etiquetas: [...VEG, 'lactosa', 'gluten'],
    ingredientes: [i('avena', 'Avena', 60, 'g', 'granos'), i('yogur-griego', 'Yogur griego natural', 170, 'g', 'lacteos'), i('platano', 'Plátano', 1, 'un', 'frutas_verduras')],
    pasos: ['Pon la avena en un bol y cúbrela con el yogur.', 'Corta el plátano en rodajas encima.', 'Si la quieres tibia, calienta la avena 1 minuto con un poco de agua antes de agregar el yogur.'] },
  { id: 'd-huevos-pan', momento: 'desayuno', nombre: 'Huevos revueltos con pan integral', kcal: 420, proteinaG: 26, carbosG: 32, grasasG: 20, minutos: 10, etiquetas: [...VEG, 'huevo', 'gluten'],
    ingredientes: [i('huevo', 'Huevos', 3, 'un', 'proteinas'), i('pan-integral', 'Pan integral', 2, 'un', 'granos'), i('tomate', 'Tomate', 1, 'un', 'frutas_verduras')],
    pasos: ['Bate los huevos con una pizca de sal.', 'Cocina a fuego bajo revolviendo hasta que cuajen.', 'Tuesta el pan y acompaña con tomate en rodajas.'] },
  { id: 'd-tostada-palta', momento: 'desayuno', nombre: 'Tostadas con palta y huevo', kcal: 430, proteinaG: 19, carbosG: 34, grasasG: 24, minutos: 10, etiquetas: [...VEG, 'huevo', 'gluten'],
    ingredientes: [i('pan-integral', 'Pan integral', 2, 'un', 'granos'), i('palta', 'Palta', 0.5, 'un', 'frutas_verduras'), i('huevo', 'Huevos', 2, 'un', 'proteinas')],
    pasos: ['Tuesta el pan.', 'Muele la palta con sal y limón y úntala.', 'Cocina los huevos a la plancha o pochados y ponlos encima.'] },
  { id: 'd-batido', momento: 'desayuno', nombre: 'Batido de proteína con avena y frutos rojos', kcal: 380, proteinaG: 32, carbosG: 48, grasasG: 6, minutos: 5, etiquetas: [...VEG, 'lactosa', 'gluten'],
    ingredientes: [i('proteina-polvo', 'Proteína en polvo', 30, 'g', 'despensa'), i('avena', 'Avena', 40, 'g', 'granos'), i('frutos-rojos', 'Frutos rojos congelados', 100, 'g', 'frutas_verduras'), i('leche', 'Leche descremada', 250, 'ml', 'lacteos')],
    pasos: ['Pon todo en la licuadora.', 'Licúa 30 segundos hasta que quede liso.', 'Si queda muy espeso, agrega agua fría.'] },
  { id: 'd-tofu-revuelto', momento: 'desayuno', nombre: 'Tofu revuelto con pan integral y tomate', kcal: 360, proteinaG: 24, carbosG: 30, grasasG: 16, minutos: 12, etiquetas: [...VEGANA, 'gluten'],
    ingredientes: [i('tofu', 'Tofu firme', 150, 'g', 'proteinas'), i('pan-integral', 'Pan integral', 2, 'un', 'granos'), i('tomate', 'Tomate', 1, 'un', 'frutas_verduras'), i('aceite-oliva', 'Aceite de oliva', 5, 'ml', 'despensa')],
    pasos: ['Desmenuza el tofu con un tenedor.', 'Saltéalo 5 minutos con el aceite, sal, pimienta y una pizca de cúrcuma.', 'Sirve con el pan tostado y el tomate.'] },
  { id: 'd-chia', momento: 'desayuno', nombre: 'Pudín de chía con leche de soya y plátano', kcal: 350, proteinaG: 14, carbosG: 38, grasasG: 16, minutos: 5, etiquetas: [...VEGANA],
    ingredientes: [i('chia', 'Semillas de chía', 30, 'g', 'despensa'), i('leche-soya', 'Bebida de soya', 250, 'ml', 'lacteos'), i('platano', 'Plátano', 1, 'un', 'frutas_verduras')],
    pasos: ['Mezcla la chía con la bebida de soya la noche anterior.', 'Refrigera al menos 4 horas.', 'Sirve con el plátano en rodajas.'] },
  { id: 'd-panqueques', momento: 'desayuno', nombre: 'Panqueques de avena y claras', kcal: 380, proteinaG: 30, carbosG: 48, grasasG: 7, minutos: 15, etiquetas: [...VEG, 'huevo', 'gluten'],
    ingredientes: [i('avena', 'Avena', 60, 'g', 'granos'), i('claras', 'Claras de huevo', 150, 'ml', 'proteinas'), i('platano', 'Plátano', 1, 'un', 'frutas_verduras')],
    pasos: ['Licúa la avena, las claras y medio plátano.', 'Cocina cucharadas de la mezcla en un sartén antiadherente, 2 minutos por lado.', 'Sirve con el resto del plátano.'] },

  // ─── Almuerzos ───
  { id: 'a-pollo-arroz', momento: 'almuerzo', nombre: 'Pollo con arroz y ensalada', kcal: 620, proteinaG: 48, carbosG: 70, grasasG: 14, minutos: 30, etiquetas: [],
    ingredientes: [i('pechuga-pollo', 'Pechuga de pollo', 180, 'g', 'proteinas'), i('arroz', 'Arroz', 80, 'g', 'granos'), i('lechuga', 'Lechuga', 0.25, 'un', 'frutas_verduras'), i('aceite-oliva', 'Aceite de oliva', 10, 'ml', 'despensa')],
    pasos: ['Cocina el arroz (1 taza de arroz por 2 de agua, 18 minutos).', 'Sazona el pollo y cocínalo a la plancha 6 minutos por lado.', 'Sirve con la lechuga aliñada con el aceite.'] },
  { id: 'a-lentejas', momento: 'almuerzo', nombre: 'Lentejas con verduras y huevo duro', kcal: 560, proteinaG: 32, carbosG: 72, grasasG: 13, minutos: 40, etiquetas: [...VEG, 'huevo'],
    ingredientes: [i('lentejas', 'Lentejas', 100, 'g', 'granos'), i('zanahoria', 'Zanahoria', 1, 'un', 'frutas_verduras'), i('cebolla', 'Cebolla', 0.5, 'un', 'frutas_verduras'), i('huevo', 'Huevos', 1, 'un', 'proteinas')],
    pasos: ['Sofríe la cebolla y la zanahoria picadas.', 'Agrega las lentejas y agua hasta cubrir; cocina 30 minutos.', 'Sirve con el huevo duro en cuartos.'] },
  { id: 'a-carne-papas', momento: 'almuerzo', nombre: 'Posta con papas cocidas y brócoli', kcal: 640, proteinaG: 46, carbosG: 58, grasasG: 22, minutos: 35, etiquetas: [],
    ingredientes: [i('posta', 'Posta de vacuno', 170, 'g', 'proteinas'), i('papa', 'Papas', 250, 'g', 'frutas_verduras'), i('brocoli', 'Brócoli', 150, 'g', 'frutas_verduras')],
    pasos: ['Cuece las papas con cáscara 20 minutos.', 'Cocina el brócoli al vapor 5 minutos.', 'Sella la posta a fuego alto 3 a 4 minutos por lado.'] },
  { id: 'a-atun-quinoa', momento: 'almuerzo', nombre: 'Bowl de quinoa con atún y palta', kcal: 590, proteinaG: 42, carbosG: 55, grasasG: 21, minutos: 15, etiquetas: ['pescado'],
    ingredientes: [i('quinoa', 'Quinoa', 70, 'g', 'granos'), i('atun', 'Atún al agua (lata)', 1, 'un', 'proteinas'), i('palta', 'Palta', 0.5, 'un', 'frutas_verduras'), i('tomate', 'Tomate', 1, 'un', 'frutas_verduras')],
    pasos: ['Lava la quinoa y cuécela 12 minutos.', 'Escurre el atún.', 'Arma el bowl con la quinoa, el atún, la palta y el tomate picados.'] },
  { id: 'a-pavo-fideos', momento: 'almuerzo', nombre: 'Fideos integrales con pavo molido', kcal: 650, proteinaG: 45, carbosG: 78, grasasG: 15, minutos: 25, etiquetas: ['gluten'],
    ingredientes: [i('fideos-integrales', 'Fideos integrales', 90, 'g', 'granos'), i('pavo-molido', 'Pavo molido', 150, 'g', 'proteinas'), i('salsa-tomate', 'Salsa de tomate', 120, 'g', 'despensa')],
    pasos: ['Cuece los fideos según el paquete.', 'Dora el pavo molido y agrega la salsa; cocina 10 minutos.', 'Mezcla con los fideos.'] },
  { id: 'a-garbanzos-quinoa', momento: 'almuerzo', nombre: 'Bowl de garbanzos, quinoa y verduras asadas', kcal: 560, proteinaG: 24, carbosG: 80, grasasG: 16, minutos: 30, etiquetas: [...VEGANA],
    ingredientes: [i('garbanzos', 'Garbanzos cocidos', 200, 'g', 'granos'), i('quinoa', 'Quinoa', 60, 'g', 'granos'), i('pimenton', 'Pimentón', 1, 'un', 'frutas_verduras'), i('aceite-oliva', 'Aceite de oliva', 10, 'ml', 'despensa')],
    pasos: ['Asa el pimentón en tiras con la mitad del aceite, 20 minutos a 200 °C.', 'Cuece la quinoa 12 minutos.', 'Mezcla con los garbanzos, el resto del aceite, sal y limón.'] },
  { id: 'a-tofu-arroz', momento: 'almuerzo', nombre: 'Tofu salteado con arroz y brócoli', kcal: 560, proteinaG: 30, carbosG: 70, grasasG: 18, minutos: 25, etiquetas: [...VEGANA, 'gluten'],
    ingredientes: [i('tofu', 'Tofu firme', 200, 'g', 'proteinas'), i('arroz', 'Arroz', 70, 'g', 'granos'), i('brocoli', 'Brócoli', 150, 'g', 'frutas_verduras'), i('salsa-soya', 'Salsa de soya', 15, 'ml', 'despensa')],
    pasos: ['Cocina el arroz.', 'Corta el tofu en cubos y dóralo en un sartén caliente.', 'Agrega el brócoli y la salsa de soya; saltea 4 minutos.'] },
  { id: 'a-merluza-arroz', momento: 'almuerzo', nombre: 'Merluza al horno con arroz y ensalada', kcal: 500, proteinaG: 40, carbosG: 62, grasasG: 10, minutos: 25, etiquetas: ['pescado'],
    ingredientes: [i('merluza', 'Merluza', 200, 'g', 'proteinas'), i('arroz', 'Arroz', 70, 'g', 'granos'), i('lechuga', 'Lechuga', 0.25, 'un', 'frutas_verduras'), i('limon', 'Limón', 1, 'un', 'frutas_verduras')],
    pasos: ['Sazona la merluza con sal, ajo y limón.', 'Hornea 15 minutos a 200 °C.', 'Sirve con el arroz y la lechuga.'] },
  { id: 'a-porotos', momento: 'almuerzo', nombre: 'Porotos con zapallo y fideos', kcal: 540, proteinaG: 26, carbosG: 88, grasasG: 9, minutos: 45, etiquetas: [...VEGANA, 'gluten'],
    ingredientes: [i('porotos', 'Porotos', 100, 'g', 'granos'), i('fideos-integrales', 'Fideos integrales', 40, 'g', 'granos'), i('zapallo', 'Zapallo', 150, 'g', 'frutas_verduras'), i('cebolla', 'Cebolla', 0.5, 'un', 'frutas_verduras')],
    pasos: ['Remoja los porotos la noche anterior y cuécelos 40 minutos.', 'Agrega el zapallo en cubos y la cebolla sofrita.', 'Los últimos 8 minutos, suma los fideos.'] },

  // ─── Cenas ───
  { id: 'c-salmon-camote', momento: 'cena', nombre: 'Salmón con camote', kcal: 520, proteinaG: 38, carbosG: 42, grasasG: 20, minutos: 30, etiquetas: ['pescado'],
    ingredientes: [i('salmon', 'Salmón', 150, 'g', 'proteinas'), i('camote', 'Camote', 200, 'g', 'frutas_verduras'), i('limon', 'Limón', 1, 'un', 'frutas_verduras')],
    pasos: ['Hornea el camote en cubos 20 minutos a 200 °C.', 'Agrega el salmón a la bandeja los últimos 12 minutos.', 'Termina con jugo de limón.'] },
  { id: 'c-omelette', momento: 'cena', nombre: 'Omelette de espinaca y queso fresco', kcal: 380, proteinaG: 30, carbosG: 8, grasasG: 25, minutos: 10, etiquetas: [...VEG, 'huevo', 'lactosa'],
    ingredientes: [i('huevo', 'Huevos', 3, 'un', 'proteinas'), i('espinaca', 'Espinaca', 80, 'g', 'frutas_verduras'), i('queso-fresco', 'Queso fresco', 60, 'g', 'lacteos')],
    pasos: ['Saltea la espinaca 1 minuto.', 'Agrega los huevos batidos y cocina a fuego bajo.', 'Pon el queso, dobla y sirve.'] },
  { id: 'c-pollo-verduras', momento: 'cena', nombre: 'Pollo salteado con verduras', kcal: 430, proteinaG: 42, carbosG: 20, grasasG: 18, minutos: 20, etiquetas: [],
    ingredientes: [i('pechuga-pollo', 'Pechuga de pollo', 160, 'g', 'proteinas'), i('pimenton', 'Pimentón', 1, 'un', 'frutas_verduras'), i('zapallo-italiano', 'Zapallo italiano', 1, 'un', 'frutas_verduras'), i('aceite-oliva', 'Aceite de oliva', 10, 'ml', 'despensa')],
    pasos: ['Corta el pollo y las verduras en tiras.', 'Saltea el pollo 6 minutos en el aceite caliente.', 'Agrega las verduras y cocina 5 minutos más.'] },
  { id: 'c-tacos-pavo', momento: 'cena', nombre: 'Tortillas integrales con pavo y ensalada', kcal: 480, proteinaG: 36, carbosG: 44, grasasG: 16, minutos: 20, etiquetas: ['gluten'],
    ingredientes: [i('tortilla-integral', 'Tortillas integrales', 2, 'un', 'granos'), i('pavo-molido', 'Pavo molido', 120, 'g', 'proteinas'), i('lechuga', 'Lechuga', 0.25, 'un', 'frutas_verduras'), i('tomate', 'Tomate', 1, 'un', 'frutas_verduras')],
    pasos: ['Dora el pavo con comino y sal.', 'Calienta las tortillas.', 'Rellena con el pavo, la lechuga y el tomate.'] },
  { id: 'c-crema-lentejas', momento: 'cena', nombre: 'Crema de lentejas rojas', kcal: 380, proteinaG: 22, carbosG: 50, grasasG: 10, minutos: 25, etiquetas: [...VEGANA],
    ingredientes: [i('lentejas-rojas', 'Lentejas rojas', 80, 'g', 'granos'), i('zanahoria', 'Zanahoria', 1, 'un', 'frutas_verduras'), i('cebolla', 'Cebolla', 0.5, 'un', 'frutas_verduras'), i('aceite-oliva', 'Aceite de oliva', 5, 'ml', 'despensa')],
    pasos: ['Sofríe la cebolla y la zanahoria.', 'Agrega las lentejas y 500 ml de agua; cocina 15 minutos.', 'Licúa hasta que quede cremosa.'] },
  { id: 'c-ensalada-pollo', momento: 'cena', nombre: 'Ensalada tibia de pollo y quinoa', kcal: 410, proteinaG: 40, carbosG: 30, grasasG: 14, minutos: 20, etiquetas: [],
    ingredientes: [i('pechuga-pollo', 'Pechuga de pollo', 140, 'g', 'proteinas'), i('quinoa', 'Quinoa', 50, 'g', 'granos'), i('espinaca', 'Espinaca', 60, 'g', 'frutas_verduras'), i('aceite-oliva', 'Aceite de oliva', 10, 'ml', 'despensa')],
    pasos: ['Cuece la quinoa 12 minutos.', 'Cocina el pollo a la plancha y córtalo en tiras.', 'Mezcla con la espinaca y aliña con aceite y limón.'] },
  { id: 'c-camarones', momento: 'cena', nombre: 'Camarones salteados con verduras y arroz', kcal: 400, proteinaG: 32, carbosG: 45, grasasG: 10, minutos: 20, etiquetas: ['mariscos'],
    ingredientes: [i('camarones', 'Camarones', 180, 'g', 'proteinas'), i('arroz', 'Arroz', 60, 'g', 'granos'), i('pimenton', 'Pimentón', 1, 'un', 'frutas_verduras'), i('aceite-oliva', 'Aceite de oliva', 5, 'ml', 'despensa')],
    pasos: ['Cocina el arroz.', 'Saltea el pimentón 3 minutos.', 'Agrega los camarones y cocina 3 minutos, hasta que tomen color.'] },
  { id: 'c-wrap-hummus', momento: 'cena', nombre: 'Wrap integral de hummus y verduras', kcal: 420, proteinaG: 16, carbosG: 52, grasasG: 16, minutos: 10, etiquetas: [...VEGANA, 'gluten'],
    ingredientes: [i('tortilla-integral', 'Tortillas integrales', 2, 'un', 'granos'), i('hummus', 'Hummus', 80, 'g', 'despensa'), i('lechuga', 'Lechuga', 0.25, 'un', 'frutas_verduras'), i('tomate', 'Tomate', 1, 'un', 'frutas_verduras')],
    pasos: ['Unta el hummus en las tortillas.', 'Agrega lechuga y tomate picados.', 'Enrolla y corta por la mitad.'] },

  // ─── Snacks ───
  { id: 's-yogur-nueces', momento: 'snack', nombre: 'Yogur griego con nueces', kcal: 240, proteinaG: 18, carbosG: 10, grasasG: 14, minutos: 2, etiquetas: [...VEG, 'lactosa', 'frutos_secos'],
    ingredientes: [i('yogur-griego', 'Yogur griego natural', 170, 'g', 'lacteos'), i('nueces', 'Nueces', 20, 'g', 'despensa')],
    pasos: ['Sirve el yogur y agrega las nueces picadas.'] },
  { id: 's-fruta-mani', momento: 'snack', nombre: 'Manzana con mantequilla de maní', kcal: 250, proteinaG: 7, carbosG: 27, grasasG: 14, minutos: 2, etiquetas: [...VEGANA, 'frutos_secos'],
    ingredientes: [i('manzana', 'Manzana', 1, 'un', 'frutas_verduras'), i('mantequilla-mani', 'Mantequilla de maní', 25, 'g', 'despensa')],
    pasos: ['Corta la manzana en gajos y úntalos con la mantequilla de maní.'] },
  { id: 's-batido', momento: 'snack', nombre: 'Batido de proteína', kcal: 150, proteinaG: 26, carbosG: 6, grasasG: 2, minutos: 2, etiquetas: [...VEG, 'lactosa'],
    ingredientes: [i('proteina-polvo', 'Proteína en polvo', 30, 'g', 'despensa'), i('leche', 'Leche descremada', 200, 'ml', 'lacteos')],
    pasos: ['Agita la proteína con la leche fría en un shaker.'] },
  { id: 's-quesillo', momento: 'snack', nombre: 'Quesillo con galletas de arroz', kcal: 210, proteinaG: 16, carbosG: 22, grasasG: 6, minutos: 2, etiquetas: [...VEG, 'lactosa'],
    ingredientes: [i('quesillo', 'Quesillo', 100, 'g', 'lacteos'), i('galletas-arroz', 'Galletas de arroz', 3, 'un', 'granos')],
    pasos: ['Corta el quesillo y ponlo sobre las galletas.'] },
  { id: 's-hummus-zanahoria', momento: 'snack', nombre: 'Hummus con bastones de zanahoria', kcal: 180, proteinaG: 6, carbosG: 18, grasasG: 9, minutos: 5, etiquetas: [...VEGANA],
    ingredientes: [i('hummus', 'Hummus', 60, 'g', 'despensa'), i('zanahoria', 'Zanahoria', 1, 'un', 'frutas_verduras')],
    pasos: ['Pela la zanahoria, córtala en bastones y sírvela con el hummus.'] },
  { id: 's-edamame', momento: 'snack', nombre: 'Edamame con sal de mar', kcal: 190, proteinaG: 17, carbosG: 13, grasasG: 8, minutos: 5, etiquetas: [...VEGANA],
    ingredientes: [i('edamame', 'Edamame congelado', 150, 'g', 'frutas_verduras')],
    pasos: ['Cuece el edamame 4 minutos en agua hirviendo.', 'Escurre y espolvorea sal de mar.'] },
  { id: 's-huevos-duros', momento: 'snack', nombre: 'Dos huevos duros', kcal: 150, proteinaG: 13, carbosG: 1, grasasG: 10, minutos: 12, etiquetas: [...VEG, 'huevo'],
    ingredientes: [i('huevo', 'Huevos', 2, 'un', 'proteinas')],
    pasos: ['Cuece los huevos 10 minutos.', 'Enfríalos en agua fría y pélalos.'] },
  { id: 's-yogur-soya', momento: 'snack', nombre: 'Yogur de soya con frutos rojos', kcal: 150, proteinaG: 7, carbosG: 22, grasasG: 4, minutos: 2, etiquetas: [...VEGANA],
    ingredientes: [i('yogur-soya', 'Yogur de soya', 150, 'g', 'lacteos'), i('frutos-rojos', 'Frutos rojos congelados', 60, 'g', 'frutas_verduras')],
    pasos: ['Sirve el yogur con los frutos rojos encima.'] },
];
