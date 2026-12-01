import { describe, expect, it } from 'vitest';
import { buscarPropios, calcularAlimento, esCodigoValido, normalizarProductoOFF, productoABorrador, propioAProducto, validarAlimento, BORRADOR_ALIMENTO_VACIO } from './index';

// Respuesta real (recortada) de Open Food Facts para 5449000000996.
const cocaCola = {
  code: '5449000000996',
  product_name: 'Coca-Cola',
  brands: 'COCA-COLA SERVICES SA/NV',
  serving_size: '330 ml',
  serving_quantity: 330,
  nutriments: { 'energy-kcal_100g': 44, carbohydrates_100g: 10.9, fat_100g: 0, proteins_100g: 0 },
};

describe('productos de Open Food Facts', () => {
  it('normaliza un producto completo', () => {
    const p = normalizarProductoOFF(cocaCola)!;
    expect(p).toMatchObject({ origen: 'openfoodfacts', nombre: 'Coca-Cola', marca: 'COCA-COLA SERVICES SA/NV', codigo: '5449000000996', kcal: 44, carbosG: 10.9, faltantes: [] });
    expect(p.porcion).toEqual({ nombre: '330 ml', gramos: 330 });
    expect(calcularAlimento(p, 1, 'porcion').kcal).toBe(145);
  });

  it('formato de búsqueda (marcas "xx:Marca") y nombre en español', () => {
    const p = normalizarProductoOFF({ code: '7802920106168', product_name: 'Leche', product_name_es: 'Leche Descremada', brands: ['xx:Colun'], nutriments: {} })!;
    expect(p.nombre).toBe('Leche Descremada');
    expect(p.marca).toBe('Colun');
    expect(p.faltantes).toEqual(['kcal', 'proteinaG', 'carbosG', 'grasasG']);
    expect(p.porcion).toEqual({ nombre: '100 g', gramos: 100 });
  });

  it('convierte kJ a kcal si faltan las kcal', () => {
    const p = normalizarProductoOFF({ ...cocaCola, nutriments: { 'energy-kj_100g': 185, carbohydrates_100g: 10.9, fat_100g: 0, proteins_100g: 0 } })!;
    expect(p.kcal).toBe(44);
  });

  it('marca como a revisar valores imposibles o incoherentes', () => {
    expect(normalizarProductoOFF({ ...cocaCola, nutriments: { 'energy-kcal_100g': 4400, carbohydrates_100g: 10.9, fat_100g: 0, proteins_100g: 0 } })!.faltantes).toContain('kcal');
    expect(normalizarProductoOFF({ ...cocaCola, nutriments: { 'energy-kcal_100g': 400, carbohydrates_100g: 10.9, fat_100g: 0, proteins_100g: 0 } })!.faltantes).toEqual(['kcal']);
    expect(normalizarProductoOFF({ ...cocaCola, nutriments: { 'energy-kcal_100g': 44, carbohydrates_100g: 150, fat_100g: 0, proteins_100g: 0 } })!.faltantes).toContain('carbosG');
  });

  it('descarta productos sin nombre o con código inválido y limpia el texto', () => {
    expect(normalizarProductoOFF({ ...cocaCola, product_name: '' })).toBeNull();
    expect(normalizarProductoOFF({ ...cocaCola, code: '123' })).toBeNull();
    expect(normalizarProductoOFF(null)).toBeNull();
    expect(normalizarProductoOFF({ ...cocaCola, product_name: 'Coca\u0000\nCola  Zero' })!.nombre).toBe('Coca Cola Zero');
  });

  it('valida códigos de barras', () => {
    expect(esCodigoValido('5449000000996')).toBe(true);
    expect(esCodigoValido('12345678')).toBe(true);
    expect(esCodigoValido('1234')).toBe(false);
    expect(esCodigoValido('12345678901a3')).toBe(false);
  });
});

describe('alimentos propios', () => {
  const b = { ...BORRADOR_ALIMENTO_VACIO, nombre: ' Pan de la casa ', kcal: '250', proteinaG: '9', carbosG: '48,5', grasasG: '2', porcionNombre: '1 rebanada', porcionG: '40' };

  it('valida y normaliza', () => {
    const { errores, valor } = validarAlimento(b);
    expect(errores).toEqual({});
    expect(valor).toMatchObject({ nombre: 'Pan de la casa', kcal: 250, carbosG: 48.5, porcionG: 40, porcionNombre: '1 rebanada', codigo: null });
  });

  it('rechaza valores faltantes, fuera de rango o que suman más de 100 g', () => {
    expect(validarAlimento({ ...b, nombre: '', kcal: '' }).errores).toMatchObject({ nombre: expect.any(String), kcal: expect.any(String) });
    expect(validarAlimento({ ...b, kcal: '1200' }).errores.kcal).toMatch(/entre 0 y 900/);
    expect(validarAlimento({ ...b, proteinaG: '60', carbosG: '60' }).errores.grasasG).toMatch(/100 g/);
    expect(validarAlimento({ ...b, codigo: '12' }).errores.codigo).toBeDefined();
    expect(validarAlimento({ ...b, porcionG: '0' }).errores.porcionG).toBeDefined();
  });

  it('se usa en la calculadora como cualquier alimento', () => {
    const p = propioAProducto({ id: 'x', ...validarAlimento(b).valor! });
    expect(calcularAlimento(p, 2, 'porcion')).toMatchObject({ gramos: 80, kcal: 200 });
  });

  it('un producto escaneado incompleto pasa a borrador con lo que se sabe', () => {
    const p = normalizarProductoOFF({ ...cocaCola, nutriments: { 'energy-kcal_100g': 44 } })!;
    const br = productoABorrador(p);
    expect(br).toMatchObject({ nombre: 'Coca-Cola', codigo: '5449000000996', kcal: '44', proteinaG: '', porcionG: '330' });
  });

  it('busca por nombre o marca sin tildes', () => {
    const lista = [{ id: '1', nombre: 'Café con leche', marca: 'Nescafé', codigo: null, kcal: 1, proteinaG: 0, carbosG: 0, grasasG: 0, porcionNombre: null, porcionG: null }];
    expect(buscarPropios(lista, 'cafe')).toHaveLength(1);
    expect(buscarPropios(lista, 'nescafe leche')).toHaveLength(1);
    expect(buscarPropios(lista, 'te')).toHaveLength(0);
  });
});
