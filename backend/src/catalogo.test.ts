import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import type { Producto } from '@nutri/core';
import { crearApp, type Dependencias } from './app.js';
import { catalogoOpenFoodFacts, ErrorCatalogo, limitador, type Catalogo } from './catalogo.js';

const producto = { code: '5449000000996', product_name: 'Coca-Cola', brands: 'Coca-Cola', serving_quantity: 330, serving_size: '330 ml', nutriments: { 'energy-kcal_100g': 44, carbohydrates_100g: 10.9, fat_100g: 0, proteins_100g: 0 } };
const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { 'content-type': 'application/json' } });

describe('catálogo Open Food Facts', () => {
  it('busca por código, normaliza y guarda en caché', async () => {
    const f = vi.fn(async () => json({ status: 1, product: producto }));
    const c = catalogoOpenFoodFacts(f as unknown as typeof fetch);
    const p = await c.porCodigo('5449000000996');
    expect(p).toMatchObject({ nombre: 'Coca-Cola', kcal: 44, codigo: '5449000000996' });
    await c.porCodigo('5449000000996');
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://world.openfoodfacts.org/api/v2/product/5449000000996.json?fields=code,product_name,product_name_es,generic_name,brands,serving_size,serving_quantity,nutriments');
    expect((init.headers as Record<string, string>)['user-agent']).toMatch(/^Nutri\//);
    expect(init.redirect).toBe('error');
  });

  it('producto no encontrado = null; código inválido no consulta', async () => {
    const f = vi.fn(async () => json({ status: 0 }));
    const c = catalogoOpenFoodFacts(f as unknown as typeof fetch);
    expect(await c.porCodigo('7801234567890')).toBeNull();
    expect(await c.porCodigo('../../etc')).toBeNull();
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('búsqueda: codifica el texto, ordena completos primero y sin repetidos', async () => {
    const incompleto = { code: '7802920106168', product_name: 'Leche Colun', brands: ['xx:Colun'] };
    const f = vi.fn(async () => json({ hits: [incompleto, producto, producto, { product_name: 'sin código' }] }));
    const c = catalogoOpenFoodFacts(f as unknown as typeof fetch);
    const r = await c.buscar('leche & café');
    expect(r.map((p) => p.codigo)).toEqual(['5449000000996', '7802920106168']);
    expect((f.mock.calls[0] as unknown as [string])[0]).toContain('q=leche%20%26%20caf%C3%A9');
  });

  it('sin resultados con 3 o más palabras reintenta una vez con las 2 primeras', async () => {
    const f = vi.fn(async (url: string) => json({ hits: url.includes('descremada%20colun') ? [] : [producto] }));
    const c = catalogoOpenFoodFacts(f as unknown as typeof fetch);
    expect(await c.buscar('leche descremada colun')).toHaveLength(1);
    expect(f).toHaveBeenCalledTimes(2);
    expect((f.mock.calls[1] as unknown as [string])[0]).toContain('q=leche%20descremada&');
  });

  it('errores de la red o del servicio se convierten en mensajes claros', async () => {
    const caido = catalogoOpenFoodFacts((async () => { throw new Error('ECONNRESET'); }) as unknown as typeof fetch);
    await expect(caido.porCodigo('5449000000996')).rejects.toBeInstanceOf(ErrorCatalogo);
    const html = catalogoOpenFoodFacts((async () => new Response('<html>', { status: 200, headers: { 'content-type': 'text/html' } })) as unknown as typeof fetch);
    await expect(html.buscar('pan')).rejects.toMatchObject({ tipo: 'no_disponible' });
    const limite = catalogoOpenFoodFacts((async () => json({}, 429)) as unknown as typeof fetch);
    await expect(limite.buscar('pan')).rejects.toMatchObject({ tipo: 'limite' });
  });

  it('limitador de ventana deslizante', () => {
    let t = 0;
    const l = limitador(2, 1000, () => t);
    expect([l(), l(), l()]).toEqual([true, true, false]);
    t = 1000;
    expect(l()).toBe(true);
  });
});

describe('rutas /alimentos', () => {
  const catalogo: Catalogo = {
    porCodigo: vi.fn(async (c: string) => (c === '5449000000996' ? { id: 'off-1', origen: 'openfoodfacts' as const, nombre: 'Coca-Cola', marca: null, codigo: c, kcal: 44, proteinaG: 0, carbosG: 10.9, grasasG: 0, porcion: { nombre: '100 g', gramos: 100 }, faltantes: [] } satisfies Producto : null)),
    buscar: vi.fn(async () => []),
  };
  const dep = (extra: Partial<Dependencias> = {}): Dependencias => ({ verificarToken: async (t) => (t === 'valido' ? 'u1' : null), llm: null, limiteDiario: 2, origenesPermitidos: [], catalogo, ...extra });
  const get = (app: ReturnType<typeof crearApp>, ruta: string, token = 'valido') => request(app).get(ruta).set('authorization', `Bearer ${token}`);

  it('exige sesión', async () => {
    expect((await get(crearApp(dep()), '/alimentos/codigo/5449000000996', 'malo')).status).toBe(401);
    expect((await request(crearApp(dep())).get('/alimentos/buscar?q=pan')).status).toBe(401);
  });

  it('valida la entrada antes de consultar', async () => {
    const app = crearApp(dep());
    expect((await get(app, '/alimentos/codigo/123')).status).toBe(400);
    expect((await get(app, '/alimentos/buscar?q=a')).status).toBe(400);
    expect((await get(app, `/alimentos/buscar?q=${'x'.repeat(61)}`)).status).toBe(400);
    expect(catalogo.buscar).not.toHaveBeenCalled();
  });

  it('responde producto o null', async () => {
    const app = crearApp(dep());
    expect((await get(app, '/alimentos/codigo/5449000000996')).body.producto.nombre).toBe('Coca-Cola');
    expect((await get(app, '/alimentos/codigo/7801234567890')).body).toEqual({ producto: null });
    expect((await get(app, '/alimentos/buscar?q=pan')).body).toEqual({ productos: [] });
  });

  it('traduce límites y caídas del catálogo; 503 sin catálogo', async () => {
    const lleno: Catalogo = { porCodigo: async () => { throw new ErrorCatalogo('limite', 'Espera'); }, buscar: async () => { throw new ErrorCatalogo('no_disponible', 'Caído'); } };
    const app = crearApp(dep({ catalogo: lleno }));
    expect((await get(app, '/alimentos/codigo/5449000000996')).status).toBe(429);
    expect((await get(app, '/alimentos/buscar?q=pan')).status).toBe(503);
    expect((await get(crearApp(dep({ catalogo: null })), '/alimentos/buscar?q=pan')).status).toBe(503);
  });
});
