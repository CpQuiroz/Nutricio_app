import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { calcularPlan, formatearNumero, sumarDias, type Perfil } from '@nutri/core';
import { almacenEnMemoria, asistenteLocal, crearRepositorioLocal, ProveedorApp, type ContextoApp, type Repositorio } from '@nutri/datos';
import { Pantallas } from './App';
import { aplicarTema } from './lib/config';

const HOY = '2026-12-01';
const perfil: Perfil = { pesoKg: 80, alturaCm: 178, edad: 34, sexo: 'm', plazoMeses: 3, ritmo: 'moderado', deporte: 'hyrox', diasSemana: [true, false, true, true, false, true, false] };
function montar(ruta: string, repo: Repositorio) {
  window.location.hash = `#/${ruta}`;
  const ctx: ContextoApp = { repo, asistente: asistenteLocal(0), hoy: HOY, modo: 'demo' };
  render(<ProveedorApp valor={ctx}><Pantallas /></ProveedorApp>);
}
async function repoConHistorial(extra: number) {
  const repo = crearRepositorioLocal(almacenEnMemoria());
  await repo.guardarPerfil(perfil);
  const kcal = calcularPlan(perfil).gasto + extra;
  for (let i = 30; i >= 1; i--) {
    const f = sumarDias(HOY, -i);
    await repo.agregarComida({ fecha: f, momento: 'almuerzo', nombre: 'Día', kcal, proteinaG: 150, carbosG: 300, grasasG: 80 });
    await repo.guardarPeso(f, 80);
  }
  return repo;
}
beforeEach(() => aplicarTema());

describe('Plan adaptativo', () => {
  it('Hoy avisa la propuesta y Mi objetivo la aplica a toda la app', async () => {
    const repo = await repoConHistorial(400);
    montar('hoy', repo);
    expect(await screen.findByText(/conviene subir tu meta/)).toBeTruthy();

    window.location.hash = '#/objetivo';
    expect(await screen.findByText('Tu gasto real')).toBeTruthy();
    expect(screen.getByText(/Te proponemos subir tu meta/)).toBeTruthy();
    expect(screen.getByRole('img', { name: /Peso y tendencia/ })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Usar la nueva meta' }));
    expect(await screen.findByText(/tu meta se actualizó/)).toBeTruthy();
    const pref = await repo.obtenerPreferencias();
    const esperado = calcularPlan(perfil, 'flexible', pref!.ajuste!).kcalObjetivo;
    await waitFor(() => expect(screen.getByRole('region', { name: 'Tu plan' }).textContent).toContain(formatearNumero(esperado)));
    expect(screen.getByText(/Gasto medido con tus datos/)).toBeTruthy();
    expect(screen.getByText(/Próxima revisión semanal/)).toBeTruthy();
  });

  it('sin datos suficientes explica qué falta, sin proponer nada', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    await repo.guardarPerfil(perfil);
    montar('objetivo', repo);
    expect(await screen.findByText('Tu gasto real')).toBeTruthy();
    expect(screen.getByText(/Días con comidas completas: 0 de 10/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Usar la nueva meta' })).toBeNull();
  });
});
