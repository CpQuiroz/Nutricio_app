// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { asistenteLocal } from './asistente';
import { almacenEnMemoria, crearRepositorioLocal, semillaDemo } from './local';
import { useEntrenar } from './pantallas';
import { FRASE_BORRAR, useCuenta, usePlanComidas, useProgreso } from './pantallas-extra';
import { ProveedorApp } from './react';
import type { Repositorio } from './repositorio';

const HOY = '2026-11-30';
const repoDemo = () => crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) });
const envolver = (repo: Repositorio) => ({ children }: { children: ReactNode }) => (
  <ProveedorApp valor={{ repo, asistente: asistenteLocal(0), hoy: HOY, modo: 'demo' }}>{children}</ProveedorApp>
);

describe('useProgreso', () => {
  it('guarda la medida de hoy y calcula el cambio desde la primera', async () => {
    const repo = repoDemo();
    const { result } = renderHook(() => useProgreso(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    expect(result.current.cambios.find((c) => c.k === 'cinturaCm')?.cambio).toBe(-3);
    await act(async () => {
      expect(await result.current.guardarMedida({ cinturaCm: '84' })).toBe(true);
    });
    expect(result.current.hoyTieneMedida).toBe(true);
    expect(result.current.cambios.find((c) => c.k === 'cinturaCm')).toMatchObject({ actual: 84, cambio: -4 });
  });
  it('no guarda una medida vacía o fuera de rango', async () => {
    const repo = repoDemo();
    const { result } = renderHook(() => useProgreso(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    await act(async () => {
      expect(await result.current.guardarMedida({})).toBe(false);
      expect(await result.current.guardarMedida({ brazoCm: '5' })).toBe(false);
    });
  });
  it('sube y borra fotos', async () => {
    const repo = repoDemo();
    const { result } = renderHook(() => useProgreso(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    await act(async () => {
      await result.current.subirFoto({ datos: new ArrayBuffer(4), tipo: 'image/jpeg', vistaPrevia: 'data:image/jpeg;base64,AAAA' });
    });
    expect(result.current.fotos).toHaveLength(1);
    act(() => result.current.borrarFoto(result.current.fotos[0]!.id));
    await waitFor(async () => expect(await repo.listarFotos()).toHaveLength(0));
  });
});

describe('usePlanComidas', () => {
  it('genera el plan, arma la lista de compras y registra una comida de hoy', async () => {
    const repo = repoDemo();
    const { result } = renderHook(() => usePlanComidas(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    expect(result.current.dias).toBeNull();
    act(() => result.current.generar());
    await waitFor(() => expect(result.current.dias).toHaveLength(7));
    expect(result.current.lista.length).toBeGreaterThan(5);
    const clave = result.current.lista[0]!.clave;
    act(() => result.current.alternarComprado(clave));
    await waitFor(async () => expect((await repo.obtenerPlan(HOY))?.comprados).toEqual([clave]));

    const antes = (await repo.listarComidas(HOY, HOY)).length;
    act(() => result.current.registrarHoy(0));
    await waitFor(() => expect(result.current.registrado).toMatch(/quedó registrado/));
    expect((await repo.listarComidas(HOY, HOY)).length).toBe(antes + 1);
  });
});

describe('useCuenta', () => {
  it('exporta todos los datos en JSON', async () => {
    const { result } = renderHook(() => useCuenta(), { wrapper: envolver(repoDemo()) });
    let json: string | null = null;
    await act(async () => {
      json = await result.current.exportar();
    });
    const d = JSON.parse(json!);
    expect(d.perfil.pesoKg).toBe(78);
    expect(d.comidas.length).toBeGreaterThan(10);
    expect(d.medidas).toHaveLength(3);
  });
  it('solo borra con la frase de confirmación', async () => {
    const repo = repoDemo();
    const { result } = renderHook(() => useCuenta(), { wrapper: envolver(repo) });
    await act(async () => {
      expect(await result.current.borrarCuenta('borra')).toBe(false);
    });
    expect(await repo.obtenerPerfil()).not.toBeNull();
    await act(async () => {
      expect(await result.current.borrarCuenta(FRASE_BORRAR.toLowerCase())).toBe(true);
    });
    expect(await repo.obtenerPerfil()).toBeNull();
    expect(result.current.borrada).toBe(true);
  });
});

describe('marcas en Entrenar', () => {
  it('detecta nueva marca al superar la carga previa con una serie hecha', async () => {
    const repo = repoDemo();
    const { result } = renderHook(() => useEntrenar(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.plantilla?.id).toBe('hyrox-fuerza-intervalos'));
    expect(result.current.marcas.find((m) => m.ejercicio === 'Sentadilla trasera')?.cargaKg).toBe(80);
    act(() => result.current.cambiarCarga(0, 82.5));
    await waitFor(() => expect(result.current.cargas[0]).toBe(82.5));
    expect(result.current.nuevaMarca[0]).toBe(false); // aún sin serie hecha
    act(() => result.current.alternarSerie(0, 0));
    await waitFor(() => expect(result.current.nuevaMarca[0]).toBe(true));
    expect((await repo.listarSesiones(HOY, HOY))[0]?.cargas?.[0]).toBe(82.5);
  });
});
