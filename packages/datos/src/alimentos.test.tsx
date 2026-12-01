// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { BORRADOR_ALIMENTO_VACIO, sumarDias, type Producto } from '@nutri/core';
import { asistenteLocal } from './asistente';
import type { ClienteCatalogo } from './catalogo';
import { almacenEnMemoria, crearRepositorioLocal } from './local';
import { useComidas } from './pantallas';
import { useBuscadorAlimentos } from './pantallas-alimentos';
import { ProveedorApp } from './react';
import type { Repositorio } from './repositorio';

const HOY = '2026-12-01';
const coca: Producto = { id: 'off-5449000000996', origen: 'openfoodfacts', nombre: 'Coca-Cola', marca: 'Coca-Cola', codigo: '5449000000996', kcal: 44, proteinaG: 0, carbosG: 10.9, grasasG: 0, porcion: { nombre: '330 ml', gramos: 330 }, faltantes: [] };
const envolver = (repo: Repositorio, catalogo: ClienteCatalogo | null = null) => ({ children }: { children: ReactNode }) => (
  <ProveedorApp valor={{ repo, asistente: asistenteLocal(0), hoy: HOY, modo: 'demo', catalogo }}>{children}</ProveedorApp>
);

describe('useBuscadorAlimentos', () => {
  it('combina mis alimentos y la base; mis alimentos primero', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    await repo.guardarAlimentoPropio({ nombre: 'Arroz de la abuela', marca: null, codigo: null, kcal: 140, proteinaG: 3, carbosG: 30, grasasG: 1, porcionNombre: null, porcionG: null });
    const { result } = renderHook(() => useBuscadorAlimentos(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    const r = result.current.locales('arroz');
    expect(r[0]).toMatchObject({ origen: 'propio', nombre: 'Arroz de la abuela' });
    expect(r.some((p) => p.origen === 'base')).toBe(true);
    expect(result.current.locales('a')).toEqual([]);
  });

  it('código de barras: primero mis alimentos, después el catálogo', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    await repo.guardarAlimentoPropio({ nombre: 'Mi leche', marca: null, codigo: '7802920106168', kcal: 34, proteinaG: 3.3, carbosG: 4.8, grasasG: 0.1, porcionNombre: null, porcionG: null });
    const catalogo: ClienteCatalogo = { porCodigo: vi.fn(async () => coca), buscar: vi.fn(async () => [coca]) };
    const { result } = renderHook(() => useBuscadorAlimentos(), { wrapper: envolver(repo, catalogo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    expect((await result.current.buscarCodigo('7802920106168')).producto?.nombre).toBe('Mi leche');
    expect(catalogo.porCodigo).not.toHaveBeenCalled();
    expect((await result.current.buscarCodigo('5449000000996')).producto?.nombre).toBe('Coca-Cola');
    expect((await result.current.buscarCodigo('12')).error).toMatch(/8, 12, 13 o 14/);
    await act(async () => { await result.current.buscarEnInternet('coca'); });
    expect(result.current.enInternet).toHaveLength(1);
    expect(result.current.red).toBe('listo');
  });

  it('sin catálogo (modo demo) lo explica; error de red no rompe', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    const { result } = renderHook(() => useBuscadorAlimentos(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    expect(result.current.internetDisponible).toBe(false);
    expect((await result.current.buscarCodigo('5449000000996')).error).toMatch(/cuenta/);

    const caido: ClienteCatalogo = { porCodigo: async () => { throw new Error('x'); }, buscar: async () => { throw new Error('caído'); } };
    const h = renderHook(() => useBuscadorAlimentos(), { wrapper: envolver(repo, caido) });
    await waitFor(() => expect(h.result.current.estado).toBe('listo'));
    await act(async () => { await h.result.current.buscarEnInternet('pan'); });
    expect(h.result.current.red).toBe('error');
    expect(h.result.current.errorRed).toBeTruthy();
  });

  it('guardar en mis alimentos valida y se puede borrar', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    const { result } = renderHook(() => useBuscadorAlimentos(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    let res!: Awaited<ReturnType<typeof result.current.guardarPropio>>;
    await act(async () => { res = await result.current.guardarPropio({ ...BORRADOR_ALIMENTO_VACIO, nombre: 'X' }); });
    expect(res.errores.kcal).toBeDefined();
    await act(async () => { res = await result.current.guardarPropio({ ...BORRADOR_ALIMENTO_VACIO, nombre: 'Queque', kcal: '380', proteinaG: '6', carbosG: '50', grasasG: '17' }); });
    expect(res.guardado?.nombre).toBe('Queque');
    expect(result.current.propios).toHaveLength(1);
    act(() => result.current.borrarPropio(res.guardado!.id));
    await waitFor(async () => expect(await repo.listarAlimentosPropios()).toHaveLength(0));
  });
});

describe('copiar comidas de ayer', () => {
  it('copia el desayuno de ayer a hoy', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    const ayer = sumarDias(HOY, -1);
    await repo.agregarComida({ fecha: ayer, momento: 'desayuno', nombre: 'Avena', kcal: 350, proteinaG: 20, carbosG: 50, grasasG: 8 });
    await repo.agregarComida({ fecha: ayer, momento: 'desayuno', nombre: 'Café', kcal: 5, proteinaG: 0, carbosG: 0, grasasG: 0 });
    await repo.agregarComida({ fecha: ayer, momento: 'cena', nombre: 'Sopa', kcal: 200, proteinaG: 10, carbosG: 20, grasasG: 5 });
    const { result } = renderHook(() => useComidas(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    const desayuno = result.current.secciones.find((s) => s.id === 'desayuno')!;
    expect(desayuno.ayer).toEqual({ cantidad: 2, kcal: 355 });
    await act(async () => { expect(await result.current.copiarDeAyer('desayuno')).toBe(true); });
    expect(result.current.totalKcal).toBe(355);
    expect((await repo.listarComidas(HOY, HOY)).map((c) => c.nombre).sort()).toEqual(['Avena', 'Café']);
    expect(await result.current.copiarDeAyer('almuerzo')).toBe(false);
  });
});
