import { describe, expect, it } from 'vitest';
import { generarPlanSemanal, listaDeCompras, planVacio, RECETAS, recetaPorId, textoPorciones, totalesDelDia } from './recetas';
import { calcularMarcas, cambiosMedidas, esNuevaMarca, validarMedida } from './progreso';
import type { Sesion } from './tipos';

describe('plan semanal', () => {
  const meta = { kcal: 2140, proteinaG: 156 };
  const plan = generarPlanSemanal(meta);

  it('7 días × 4 momentos con recetas del momento correcto', () => {
    expect(plan).toHaveLength(7);
    for (const fila of plan) {
      expect(fila.map((c) => recetaPorId(c?.receta)?.momento)).toEqual(['desayuno', 'almuerzo', 'cena', 'snack']);
    }
  });
  it('cada día queda cerca de la meta (±20 %)', () => {
    for (const fila of plan) {
      const t = totalesDelDia(fila);
      expect(Math.abs(t.kcal - meta.kcal) / meta.kcal).toBeLessThanOrEqual(0.08);
    }
  });
  it('ninguna receta se repite más de 2 veces', () => {
    const usos = new Map<string, number>();
    plan.flat().forEach((c) => usos.set(c!.receta, (usos.get(c!.receta) ?? 0) + 1));
    expect(Math.max(...usos.values())).toBeLessThanOrEqual(2);
  });
  it('es determinista', () => expect(generarPlanSemanal(meta)).toEqual(plan));
  it('metas bajas también: porciones nunca bajo ¾', () => {
    const chico = generarPlanSemanal({ kcal: 1200, proteinaG: 90 });
    expect(chico.flat().every((c) => c!.porciones >= 0.75)).toBe(true);
    expect(totalesDelDia(chico[0]!).kcal).toBeLessThan(1500);
  });
  it('textoPorciones', () => {
    expect(textoPorciones(1)).toBe('1 porción');
    expect(textoPorciones(1.5)).toBe('1½ porciones');
    expect(textoPorciones(0.75)).toBe('¾ porción');
  });
  it('macros de cada receta cuadran con sus kcal (±15 %)', () => {
    for (const r of RECETAS) {
      const k = r.proteinaG * 4 + r.carbosG * 4 + r.grasasG * 9;
      expect(Math.abs(k - r.kcal) / r.kcal).toBeLessThanOrEqual(0.15);
    }
  });
});

describe('lista de compras', () => {
  it('suma ingredientes repetidos y agrupa por categoría', () => {
    const plan = planVacio();
    const c = (receta: string, porciones = 1) => ({ receta, porciones });
    plan[0] = [c('d-huevos-pan'), null, c('c-omelette'), null]; // 3 + 3 huevos
    plan[1] = [c('d-tostada-palta'), c('a-atun-quinoa'), null, null]; // 2 huevos, ½ + ½ palta
    plan[2] = [null, null, c('c-salmon-camote', 1.5), null]; // 225 g salmón
    const lista = listaDeCompras(plan);
    expect(lista.find((x) => x.clave === 'huevo')?.cantidad).toBe(8);
    expect(lista.find((x) => x.clave === 'palta')?.texto).toBe('1');
    expect(lista.find((x) => x.clave === 'espinaca')?.texto).toBe('80 g');
    expect(lista.find((x) => x.clave === 'salmon')?.texto).toBe('230 g');
    expect(lista[0]?.categoria).toBe('proteinas');
  });
  it('plan vacío → lista vacía', () => expect(listaDeCompras(planVacio())).toEqual([]));
});

describe('marcas personales', () => {
  const s = (fecha: string, cargas: (number | null)[], hechas = true): Sesion => ({
    id: fecha, fecha, estado: 'hecha', plantillaId: 'hyrox-fuerza-intervalos',
    series: [[hechas, false, false, false], [true, false, false], [false, false, false, false], [false, false, false], [false, false, false]], cargas,
  });
  it('toma la mejor carga por ejercicio, solo con series hechas', () => {
    const m = calcularMarcas([s('2026-11-20', [80, 60, 120]), s('2026-11-27', [85, 55])]);
    expect(m.find((x) => x.ejercicio === 'Sentadilla trasera')).toEqual({ ejercicio: 'Sentadilla trasera', cargaKg: 85, fecha: '2026-11-27' });
    expect(m.find((x) => x.ejercicio === 'Remo con barra')?.cargaKg).toBe(60);
    expect(m.find((x) => x.ejercicio === 'Sled push')).toBeUndefined(); // sin series hechas
  });
  it('detecta nueva marca', () => {
    const previas = [s('2026-11-20', [80])];
    expect(esNuevaMarca('Sentadilla trasera', 82.5, previas)).toBe(true);
    expect(esNuevaMarca('Sentadilla trasera', 80, previas)).toBe(false);
    expect(esNuevaMarca('Sentadilla trasera', null, previas)).toBe(false);
  });
});

describe('medidas', () => {
  it('valida rangos y detecta formulario vacío', () => {
    expect(validarMedida({}).vacia).toBe(true);
    expect(validarMedida({ cinturaCm: '300' }).errores.cinturaCm).toMatch(/entre 40 y 200/);
    expect(validarMedida({ cinturaCm: '84,5' })).toEqual({ errores: {}, vacia: false });
  });
  it('cambio entre primera y última medida por campo', () => {
    const c = cambiosMedidas([
      { id: '1', fecha: '2026-11-01', cinturaCm: 88, caderaCm: null, pechoCm: null, brazoCm: 35, musloCm: null, cuelloCm: null },
      { id: '2', fecha: '2026-11-29', cinturaCm: 85.5, caderaCm: 98, pechoCm: null, brazoCm: null, musloCm: null, cuelloCm: null },
    ]);
    expect(c.find((x) => x.k === 'cinturaCm')).toMatchObject({ actual: 85.5, cambio: -2.5 });
    expect(c.find((x) => x.k === 'caderaCm')).toMatchObject({ actual: 98, cambio: null });
    expect(c.find((x) => x.k === 'brazoCm')).toMatchObject({ actual: 35, cambio: null });
  });
});
