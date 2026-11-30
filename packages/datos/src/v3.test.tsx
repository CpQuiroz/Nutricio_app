// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { recetaPorId } from '@nutri/core';
import { asistenteLocal } from './asistente';
import { almacenEnMemoria, crearRepositorioLocal, semillaDemo } from './local';
import { useEntrenar, useHoy } from './pantallas';
import { usePlanComidas } from './pantallas-extra';
import { useConsejos, useCuestionario, useEvolucion, useProgramas, useRecetas } from './pantallas-v3';
import { ProveedorApp } from './react';
import type { Repositorio } from './repositorio';

const HOY = '2026-11-30';
const envolver = (repo: Repositorio) => ({ children }: { children: ReactNode }) => (
  <ProveedorApp valor={{ repo, asistente: asistenteLocal(0), hoy: HOY, modo: 'demo' }}>{children}</ProveedorApp>
);

describe('useCuestionario', () => {
  it('de cero: responde, recomienda y guarda perfil, preferencias y plan semanal', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    const { result } = renderHook(() => useCuestionario(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    act(() => {
      result.current.cambiarDato({ pesoKg: 70, sexo: 'f', edad: 29, alturaCm: 165 });
      result.current.responder('objetivo', 'ganar_musculo');
      result.current.responder('deporte', 'fuerza');
      result.current.responder('dias', 3);
      result.current.responder('nivel', 'principiante');
      result.current.responder('dieta', 'vegana');
      result.current.responder('restricciones', 'sin_gluten', true);
      result.current.responder('comidasDia', 3);
    });
    expect(result.current.planes[0]?.item.id).toBe('vegetariano');
    expect(result.current.programaId).toBe('principiante-8');
    expect(result.current.metas!.kcalObjetivo).toBeGreaterThan(result.current.metas!.gasto); // volumen
    await act(async () => {
      expect(await result.current.guardar()).toBe(true);
    });
    expect(result.current.listo).toBe(true);
    const perfil = await repo.obtenerPerfil();
    const pref = await repo.obtenerPreferencias();
    expect(perfil).toMatchObject({ pesoKg: 70, ritmo: 'volumen', deporte: 'fuerza' });
    expect(perfil!.diasSemana.filter(Boolean)).toHaveLength(3);
    expect(pref).toMatchObject({ dieta: 'vegana', restricciones: ['sin_gluten'], planAlimentacion: 'vegetariano', programa: 'principiante-8', programaInicio: HOY });
    const plan = await repo.obtenerPlan(HOY);
    expect(plan!.plan.every((f) => f.length === 3)).toBe(true);
    expect(plan!.plan.flat().every((c) => c && recetaPorId(c.receta)!.etiquetas.includes('vegana') && !recetaPorId(c.receta)!.etiquetas.includes('gluten'))).toBe(true);
    expect((await repo.listarPesos('2026-01-01')).map((p) => p.pesoKg)).toEqual([70]);
  });
  it('el usuario puede elegir otro plan y otro programa que los recomendados', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) });
    const { result } = renderHook(() => useCuestionario(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    act(() => {
      result.current.elegirPlan('bajo_carbo');
      result.current.elegirPrograma(null);
    });
    await act(async () => {
      await result.current.guardar();
    });
    expect(await repo.obtenerPreferencias()).toMatchObject({ planAlimentacion: 'bajo_carbo', programa: null });
  });
});

describe('plan de alimentación aplicado al resto de la app', () => {
  it('Hoy usa los macros del plan elegido y Entrenar el programa', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) });
    const { result: q } = renderHook(() => useCuestionario(), { wrapper: envolver(repo) });
    await waitFor(() => expect(q.current.estado).toBe('listo'));
    act(() => {
      q.current.elegirPlan('bajo_carbo');
      q.current.elegirPrograma('casa-8');
    });
    await act(async () => {
      await q.current.guardar();
    });
    const { result: h } = renderHook(() => useHoy(), { wrapper: envolver(repo) });
    await waitFor(() => expect(h.current.vm).not.toBeNull());
    const { plan } = h.current.vm!;
    expect(Math.round((plan.carbosG * 4 * 100) / plan.kcalObjetivo)).toBe(25);
    expect(h.current.vm!.planAlimentacion).toBe('Bajo en carbohidratos');
    const { result: e } = renderHook(() => useEntrenar(), { wrapper: envolver(repo) });
    await waitFor(() => expect(e.current.plantilla).not.toBeNull());
    expect(e.current.plantilla!.id).toBe('casa-cuerpo-completo');
    expect(e.current.programa?.id).toBe('casa-8');
    expect(e.current.semanaPrograma).toBe(1);
  });
  it('cambiar el tipo de plan rearma la semana', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) });
    const { result } = renderHook(() => usePlanComidas(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    act(() => result.current.cambiarTipo('vegetariano'));
    await waitFor(async () => expect((await repo.obtenerPreferencias())?.planAlimentacion).toBe('vegetariano'));
    expect(result.current.tipo.id).toBe('vegetariano');
    expect(result.current.dias).toHaveLength(7);
  });
});

describe('useRecetas', () => {
  it('filtra por momento, texto y compatibilidad', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) });
    await repo.guardarPreferencias({ ...(await import('@nutri/core')).PREFERENCIAS_INICIALES, dieta: 'vegana' });
    const { result } = renderHook(() => useRecetas(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    expect(result.current.lista.every((r) => r.etiquetas.includes('vegana'))).toBe(true);
    act(() => result.current.setSoloCompatibles(false));
    expect(result.current.lista).toHaveLength(result.current.total);
    act(() => {
      result.current.setMomento('cena');
      result.current.setTexto('lentejas');
    });
    expect(result.current.lista.map((r) => r.id)).toEqual(['c-crema-lentejas']);
    act(() => result.current.abrir('c-crema-lentejas'));
    expect(result.current.abierta?.pasos.length).toBeGreaterThan(1);
  });
});

describe('useProgramas', () => {
  it('elige un programa y queda la fecha de inicio', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) });
    const { result } = renderHook(() => useProgramas(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    expect(result.current.recomendaciones[0]?.item.id).toBe('hyrox-12');
    act(() => result.current.elegir('fuerza-12'));
    await waitFor(async () => expect((await repo.obtenerPreferencias())?.programa).toBe('fuerza-12'));
    expect(result.current.actual?.id).toBe('fuerza-12');
    expect(result.current.semana).toBe(1);
  });
});

describe('useConsejos y useEvolucion', () => {
  it('consejos personalizados con datos demo', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) });
    const { result } = renderHook(() => useConsejos(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    expect(result.current.consejos.filter((c) => c.motivo).length).toBeGreaterThan(0);
  });
  it('series de evolución con 14 días y 8 semanas', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) });
    const { result } = renderHook(() => useEvolucion(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.datos).not.toBeNull());
    const d = result.current.datos!;
    expect(d.kcal).toHaveLength(14);
    expect(d.kcal.at(-1)).toEqual({ fecha: HOY, valor: 1850 });
    expect(d.entrenos).toHaveLength(8);
    expect(d.entrenos.reduce((a, b) => a + b.valor, 0)).toBe(4);
    expect(d.peso.length).toBeGreaterThan(5);
    expect(d.cintura.map((x) => x.valor)).toEqual([88, 86.5, 85]);
    expect(d.metaKcal).toBe(2140);
  });
});
