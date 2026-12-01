import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { almacenEnMemoria, asistenteLocal, crearRepositorioLocal, ProveedorApp, semillaDemo, type ContextoApp, type Repositorio } from '@nutri/datos';
import { Pantallas } from './App';
import { aplicarTema } from './lib/config';

const HOY = '2026-12-01';
function montar(ruta: string, repo: Repositorio) {
  window.location.hash = `#/${ruta}`;
  const ctx: ContextoApp = { repo, asistente: asistenteLocal(0), hoy: HOY, modo: 'demo' };
  render(<ProveedorApp valor={ctx}><Pantallas /></ProveedorApp>);
}
beforeEach(() => aplicarTema());

describe('Preparación y composición corporal', () => {
  it('Hoy muestra la preparación con sus factores', async () => {
    montar('hoy', crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) }));
    const tarjeta = (await screen.findByRole('heading', { name: 'Preparación de hoy' })).closest('section')!;
    expect(within(tarjeta).getByText(/Guía aproximada/)).toBeTruthy();
    expect(within(tarjeta).getByText(/\/100|Registra cómo amaneciste|registra/)).toBeTruthy();
  });

  it('Progreso estima la grasa corporal con cintura y cuello, con su margen', async () => {
    montar('progreso', crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) }));
    const sec = (await screen.findByRole('heading', { name: 'Composición corporal' })).closest('section')!;
    expect(within(sec).getByText('Grasa estimada')).toBeTruthy();
    expect(within(sec).getByText(/Margen de ±4 puntos/)).toBeTruthy();
    expect(screen.getByLabelText(/Cuello/)).toBeTruthy();
  });

  it('sin medidas explica qué registrar', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    await repo.guardarPerfil({ pesoKg: 80, alturaCm: 178, edad: 34, sexo: 'm', plazoMeses: 3, ritmo: 'moderado', deporte: 'hyrox', diasSemana: [true, false, true, true, false, true, false] });
    montar('progreso', repo);
    expect(await screen.findByText(/registra cintura, cuello en Medidas/)).toBeTruthy();
    await userEvent.type(screen.getByLabelText(/Cuello/), '15');
    await userEvent.tab();
    expect(await screen.findByText(/entre 20 y 70/)).toBeTruthy();
  });
});
