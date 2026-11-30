// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { almacenEnMemoria, crearRepositorioLocal, semillaDemo } from './local';
import { ProveedorApp, type ContextoApp } from './react';
import { tendenciaSemanal, useAsistente, useComidas, useEntrenar, useHoy, useObjetivo, validarComida } from './pantallas';
import { asistenteLocal, type ClienteAsistente } from './asistente';
import { ErrorDatos, type Repositorio } from './repositorio';

const HOY = '2026-11-30';

function envolver(ctx: Partial<ContextoApp> & { repo: Repositorio }) {
  const valor: ContextoApp = { asistente: asistenteLocal(0), hoy: HOY, modo: 'demo', ...ctx };
  return ({ children }: { children: ReactNode }) => <ProveedorApp valor={valor}>{children}</ProveedorApp>;
}

describe('repositorio local', () => {
  it('peso, agua y sesión son uno por día (upsert)', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    await repo.guardarPeso(HOY, 80);
    await repo.guardarPeso(HOY, 79.5);
    expect(await repo.listarPesos('2026-01-01')).toHaveLength(1);
    await repo.guardarAgua({ fecha: HOY, vasos: 3 });
    await repo.guardarAgua({ fecha: HOY, vasos: 5 });
    expect((await repo.obtenerAgua(HOY)).vasos).toBe(5);
    const s1 = await repo.guardarSesion({ fecha: HOY, estado: 'pendiente', plantillaId: 'x', series: [] });
    const s2 = await repo.guardarSesion({ fecha: HOY, estado: 'hecha', plantillaId: 'x', series: [] });
    expect(s2.id).toBe(s1.id);
    expect(await repo.listarSesiones(HOY, HOY)).toHaveLength(1);
  });

  it('persiste en el almacén entre instancias', async () => {
    const almacen = almacenEnMemoria();
    await crearRepositorioLocal(almacen).agregarComida({ fecha: HOY, momento: 'cena', nombre: 'Sopa', kcal: 200, proteinaG: 10, carbosG: 20, grasasG: 5 });
    expect(await crearRepositorioLocal(almacen).listarComidas(HOY, HOY)).toHaveLength(1);
  });
});

describe('validarComida', () => {
  it('exige nombre y calorías; macros opcionales pero numéricos', () => {
    expect(validarComida({ nombre: '', kcal: '', proteinaG: '', carbosG: '', grasasG: '' })).toEqual({ nombre: 'Escribe qué comiste.', kcal: 'Indica las calorías.' });
    expect(validarComida({ nombre: 'Pan', kcal: '200', proteinaG: 'abc', carbosG: '', grasasG: '' }).proteinaG).toMatch(/número/);
    expect(validarComida({ nombre: 'Pan', kcal: '200', proteinaG: '7,5', carbosG: '', grasasG: '' })).toEqual({});
  });
});

describe('tendenciaSemanal', () => {
  it('promedia por semana (lunes a domingo)', () => {
    expect(
      tendenciaSemanal([
        { fecha: '2026-11-23', pesoKg: 80 },
        { fecha: '2026-11-25', pesoKg: 79 },
        { fecha: '2026-11-30', pesoKg: 78.6 },
      ]),
    ).toEqual([
      { semana: '2026-11-23', pesoKg: 79.5 },
      { semana: '2026-11-30', pesoKg: 78.6 },
    ]);
  });
});

describe('controladores de pantalla', () => {
  it('Hoy sin perfil pide definir el objetivo', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    const { result } = renderHook(() => useHoy(), { wrapper: envolver({ repo }) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    expect(result.current.sinPerfil).toBe(true);
  });

  it('Hoy con datos demo: kcal restantes y 3 mejoras', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) });
    const { result } = renderHook(() => useHoy(), { wrapper: envolver({ repo }) });
    await waitFor(() => expect(result.current.vm).not.toBeNull());
    expect(result.current.vm!.totales.kcal).toBe(1850);
    expect(result.current.vm!.kcalRestantes).toBe(result.current.vm!.plan.kcalObjetivo - 1850);
    expect(result.current.vm!.mejoras).toHaveLength(3);
    act(() => result.current.alternarMejora(1));
    await waitFor(async () => expect(await repo.obtenerMejorasHechas(HOY)).toEqual([false, true, false]));
  });

  it('Objetivo: guardar crea el perfil y registra el peso de hoy', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    const { result } = renderHook(() => useObjetivo(), { wrapper: envolver({ repo }) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    expect(result.current.esNuevo).toBe(true);
    act(() => result.current.cambiar({ pesoKg: 82 }));
    await act(async () => {
      expect(await result.current.guardar()).toBe(true);
    });
    expect((await repo.obtenerPerfil())?.pesoKg).toBe(82);
    expect((await repo.listarPesos('2026-01-01')).map((p) => p.pesoKg)).toEqual([82]);
    expect(result.current.sucio).toBe(false);
  });

  it('Objetivo: no guarda valores inválidos', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    const { result } = renderHook(() => useObjetivo(), { wrapper: envolver({ repo }) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    act(() => result.current.cambiar({ edad: 8 }));
    expect(result.current.errores.edad).toBeDefined();
    await act(async () => {
      expect(await result.current.guardar()).toBe(false);
    });
    expect(await repo.obtenerPerfil()).toBeNull();
  });

  it('Entrenar: marcar todas las series deja la sesión como hecha', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) });
    const { result } = renderHook(() => useEntrenar(), { wrapper: envolver({ repo }) });
    await waitFor(() => expect(result.current.plantilla).not.toBeNull());
    const forma = result.current.series.map((f) => f.length);
    for (let i = 0; i < forma.length; i++)
      for (let j = 0; j < (forma[i] ?? 0); j++) {
        act(() => result.current.alternarSerie(i, j));
        await waitFor(() => expect(result.current.series[i]?.[j]).toBe(true));
      }
    expect(result.current.completa).toBe(true);
    await waitFor(async () => expect((await repo.listarSesiones(HOY, HOY))[0]?.estado).toBe('hecha'));
  });

  it('Comidas: si falla el borrado, revierte y muestra el error', async () => {
    const base = crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) });
    const repo: Repositorio = { ...base, borrarComida: async () => Promise.reject(new ErrorDatos('No pudimos quitar la comida.')) };
    const { result } = renderHook(() => useComidas(), { wrapper: envolver({ repo }) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    const antes = result.current.totalKcal;
    const id = result.current.secciones[0]!.items[0]!.id;
    act(() => result.current.borrar(id));
    await waitFor(() => expect(result.current.errorAccion).toBe('No pudimos quitar la comida.'));
    expect(result.current.totalKcal).toBe(antes);
  });

  it('Asistente: si falla, conserva la pregunta y reintentar responde', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) });
    let fallar = true;
    const asistente: ClienteAsistente = {
      preguntar: async () => {
        if (fallar) throw new ErrorDatos('Sin conexión.');
        return 'Respuesta';
      },
    };
    const { result } = renderHook(() => useAsistente(), { wrapper: envolver({ repo, asistente }) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    await act(() => result.current.enviar('¿Cómo voy?'));
    expect(result.current.fallo?.error).toBe('Sin conexión.');
    expect(result.current.mensajes.map((m) => m.rol)).toEqual(['usuario']);
    fallar = false;
    await act(() => result.current.reintentar());
    expect(result.current.fallo).toBeNull();
    expect(result.current.mensajes.map((m) => m.texto)).toEqual(['¿Cómo voy?', 'Respuesta']);
  });
});
