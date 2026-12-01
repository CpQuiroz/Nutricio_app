// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { calcularPlan, sumarDias, type Perfil } from '@nutri/core';
import { asistenteLocal } from './asistente';
import { almacenEnMemoria, crearRepositorioLocal } from './local';
import { useHoy } from './pantallas';
import { useRevisionSemanal } from './pantallas-adaptativo';
import { ProveedorApp } from './react';
import type { Repositorio } from './repositorio';

const HOY = '2026-12-01';
const perfil: Perfil = { pesoKg: 80, alturaCm: 178, edad: 34, sexo: 'm', plazoMeses: 3, ritmo: 'moderado', deporte: 'hyrox', diasSemana: [true, false, true, true, false, true, false] };
const envolver = (repo: Repositorio) => ({ children }: { children: ReactNode }) => (
  <ProveedorApp valor={{ repo, asistente: asistenteLocal(0), hoy: HOY, modo: 'demo' }}>{children}</ProveedorApp>
);

/** 30 días comiendo 400 kcal más que el gasto de la fórmula, con peso estable. */
async function repoConHistorial() {
  const repo = crearRepositorioLocal(almacenEnMemoria());
  await repo.guardarPerfil(perfil);
  const kcal = calcularPlan(perfil).gasto + 400;
  for (let i = 30; i >= 1; i--) {
    const f = sumarDias(HOY, -i);
    await repo.agregarComida({ fecha: f, momento: 'almuerzo', nombre: 'Día completo', kcal, proteinaG: 150, carbosG: 300, grasasG: 80 });
    await repo.guardarPeso(f, 80);
  }
  return repo;
}

describe('useRevisionSemanal', () => {
  it('propone subir la meta y, al aceptar, todo el plan de la app usa el gasto medido', async () => {
    const repo = await repoConHistorial();
    const { result } = renderHook(() => useRevisionSemanal(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    const rev = result.current.revision!;
    expect(rev.estado).toBe('propuesta');
    expect(rev.diferenciaKcal).toBeGreaterThan(0);
    expect(result.current.tendencia.at(-1)?.tendencia).toBe(80);

    await act(async () => {
      expect(await result.current.aceptar()).toBe(true);
    });
    const pref = await repo.obtenerPreferencias();
    expect(pref?.ajuste?.gasto).toBe(rev.ajustePropuesto!.gasto);
    expect(pref?.ultimaRevision).toBe(HOY);
    expect(result.current.revision?.estado).toBe('no_toca');

    const hoy = renderHook(() => useHoy(), { wrapper: envolver(repo) });
    await waitFor(() => expect(hoy.result.current.vm).not.toBeNull());
    expect(hoy.result.current.vm!.plan.kcalObjetivo).toBe(rev.planPropuesto!.kcalObjetivo);
    expect(hoy.result.current.vm!.plan.fuenteGasto).toBe('medido');
  });

  it('mantener no cambia la meta y pospone la revisión; volver a la fórmula borra el ajuste', async () => {
    const repo = await repoConHistorial();
    const { result } = renderHook(() => useRevisionSemanal(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    await act(async () => {
      await result.current.mantener();
    });
    expect((await repo.obtenerPreferencias())?.ajuste ?? null).toBeNull();
    expect(result.current.revision?.estado).toBe('no_toca');
    await act(async () => {
      await result.current.aceptar();
    });
    await act(async () => {
      await result.current.volverAFormula();
    });
    expect((await repo.obtenerPreferencias())?.ajuste).toBeNull();
    expect(result.current.usaGastoMedido).toBe(false);
  });

  it('sin historial explica qué falta', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    await repo.guardarPerfil(perfil);
    const { result } = renderHook(() => useRevisionSemanal(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.estado).toBe('listo'));
    expect(result.current.revision?.estado).toBe('sin_datos');
    expect(result.current.revision?.texto).toMatch(/registra/);
  });
});

describe('repositorio: mis alimentos', () => {
  it('guarda, reemplaza por código de barras y borra', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    const base = { nombre: 'Leche Descremada', marca: 'Colun', codigo: '7802920106168', kcal: 34, proteinaG: 3.3, carbosG: 4.8, grasasG: 0.1, porcionNombre: '200ml', porcionG: 200 };
    const a = await repo.guardarAlimentoPropio(base);
    const b = await repo.guardarAlimentoPropio({ ...base, kcal: 35 });
    expect(b.id).toBe(a.id);
    await repo.guardarAlimentoPropio({ ...base, codigo: null, nombre: 'Pan amasado' });
    const lista = await repo.listarAlimentosPropios();
    expect(lista.map((x) => x.nombre)).toEqual(['Leche Descremada', 'Pan amasado']);
    expect(lista[0]!.kcal).toBe(35);
    await repo.borrarAlimentoPropio(a.id);
    expect(await repo.listarAlimentosPropios()).toHaveLength(1);
  });
});

describe('preparación diaria en Hoy', () => {
  it('se calcula con el sueño y la energía de hoy, y se actualiza al registrarlos', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    await repo.guardarPerfil(perfil);
    const { result } = renderHook(() => useHoy(), { wrapper: envolver(repo) });
    await waitFor(() => expect(result.current.vm).not.toBeNull());
    expect(result.current.vm!.preparacion.estado).toBe('sin_datos');
    act(() => result.current.guardarRecuperacion({ suenoH: 8, energia: 5 }));
    await waitFor(() => expect(result.current.vm!.preparacion.nivel).toBe('alta'));
    act(() => result.current.guardarRecuperacion({ suenoH: 4, energia: 1 }));
    await waitFor(() => expect(result.current.vm!.preparacion.nivel).toBe('baja'));
  });
});
