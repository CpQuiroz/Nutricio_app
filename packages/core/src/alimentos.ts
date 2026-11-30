// Alimentos frecuentes para autocompletar el formulario de comida.
// Valores aproximados por porción; el usuario puede corregirlos antes de guardar.

export interface Alimento {
  nombre: string;
  kcal: number;
  proteinaG: number;
  carbosG: number;
  grasasG: number;
}

export const ALIMENTOS_FRECUENTES: Alimento[] = [
  { nombre: 'Avena con yogur griego', kcal: 350, proteinaG: 25, carbosG: 45, grasasG: 8 },
  { nombre: 'Huevos revueltos (2)', kcal: 180, proteinaG: 13, carbosG: 1, grasasG: 13 },
  { nombre: 'Pan integral con palta', kcal: 280, proteinaG: 8, carbosG: 30, grasasG: 14 },
  { nombre: 'Pechuga de pollo 150 g', kcal: 250, proteinaG: 46, carbosG: 0, grasasG: 5 },
  { nombre: 'Pollo con arroz y ensalada', kcal: 620, proteinaG: 48, carbosG: 70, grasasG: 14 },
  { nombre: 'Salmón con camote', kcal: 480, proteinaG: 36, carbosG: 40, grasasG: 18 },
  { nombre: 'Arroz integral 150 g', kcal: 170, proteinaG: 4, carbosG: 36, grasasG: 1 },
  { nombre: 'Pavo 150 g', kcal: 200, proteinaG: 32, carbosG: 0, grasasG: 7 },
  { nombre: 'Lentejas (1 plato)', kcal: 330, proteinaG: 18, carbosG: 50, grasasG: 4 },
  { nombre: 'Batido de proteína', kcal: 130, proteinaG: 25, carbosG: 4, grasasG: 2 },
  { nombre: 'Barra de proteína', kcal: 300, proteinaG: 20, carbosG: 30, grasasG: 10 },
  { nombre: 'Plátano', kcal: 95, proteinaG: 1, carbosG: 24, grasasG: 0 },
  { nombre: 'Manzana', kcal: 80, proteinaG: 0, carbosG: 21, grasasG: 0 },
  { nombre: 'Yogur griego natural', kcal: 130, proteinaG: 17, carbosG: 6, grasasG: 4 },
  { nombre: 'Café negro', kcal: 5, proteinaG: 0, carbosG: 0, grasasG: 0 },
];

export function buscarAlimento(nombre: string): Alimento | undefined {
  const n = nombre.trim().toLowerCase();
  return ALIMENTOS_FRECUENTES.find((a) => a.nombre.toLowerCase() === n);
}
