import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { almacenEnMemoria, asistenteLocal, crearRepositorioLocal, ProveedorApp, semillaDemo, type ContextoApp } from '@nutri/datos';
import { Pantallas } from './App';
import { aplicarTema } from './lib/config';

const HOY = '2026-11-30';
function montar(ruta: string) {
  window.location.hash = `#/${ruta}`;
  const repo = crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) });
  const ctx: ContextoApp = { repo, asistente: asistenteLocal(0), hoy: HOY, modo: 'demo' };
  render(<ProveedorApp valor={ctx}><Pantallas /></ProveedorApp>);
  return repo;
}
const sinNombre = () => screen.queryAllByRole('button').filter((b) => !(b.getAttribute('aria-label') || b.textContent?.trim()));
beforeEach(() => aplicarTema());

describe('Progreso', () => {
  it('muestra cambios, valida y guarda medidas', async () => {
    const repo = montar('progreso');
    expect(await screen.findByText('−3,0 cm desde el inicio')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar medidas' }));
    expect(screen.getByText('Completa al menos una medida.')).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Cintura (cm)'), '300');
    await userEvent.tab();
    expect(screen.getByText('Usa un valor entre 40 y 200 cm.')).toBeTruthy();
    await userEvent.clear(screen.getByLabelText('Cintura (cm)'));
    await userEvent.type(screen.getByLabelText('Cintura (cm)'), '84');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar medidas' }));
    expect(await screen.findByText('Medidas guardadas.')).toBeTruthy();
    expect((await repo.listarMedidas()).at(-1)?.cinturaCm).toBe(84);
    expect(within(screen.getByRole('navigation', { name: 'Principal' })).getByRole('link', { name: 'Objetivo' }).getAttribute('aria-current')).toBe('page');
    expect(sinNombre()).toEqual([]);
  });
});

describe('Plan de comidas', () => {
  it('genera la semana, cambia una receta y marca la lista de compras', async () => {
    const repo = montar('plan');
    await userEvent.click(await screen.findByRole('button', { name: 'Generar mi plan' }));
    const desayuno = (await screen.findByLabelText('Desayuno')) as HTMLSelectElement;
    await userEvent.selectOptions(desayuno, 'd-batido');
    await waitFor(async () => expect((await repo.obtenerPlan(HOY))?.plan[0]?.[0]?.receta).toBe('d-batido'));
    await userEvent.click(screen.getByRole('button', { name: 'Lista de compras' }));
    const item = screen.getAllByRole('button', { pressed: false }).find((b) => b.classList.contains('mejora'))!;
    await userEvent.click(item);
    expect(item.getAttribute('aria-pressed')).toBe('true');
    expect(within(screen.getByRole('navigation', { name: 'Principal' })).getByRole('link', { name: 'Comidas' }).getAttribute('aria-current')).toBe('page');
  });
});

describe('Cuenta', () => {
  it('borrar exige escribir la frase', async () => {
    const repo = montar('cuenta');
    await userEvent.click(await screen.findByRole('button', { name: 'Borrar mi cuenta' }));
    const borrar = screen.getByRole('button', { name: 'Borrar cuenta y datos' }) as HTMLButtonElement;
    expect(borrar.disabled).toBe(true);
    await userEvent.type(screen.getByLabelText('Escribe BORRAR para confirmar'), 'borrar');
    expect(borrar.disabled).toBe(false);
    await userEvent.click(borrar);
    expect(await screen.findByRole('heading', { name: 'Cuenta borrada' })).toBeTruthy();
    expect(await repo.obtenerPerfil()).toBeNull();
  });
  it('enlaza la política de privacidad', async () => {
    montar('privacidad');
    expect(await screen.findByRole('heading', { name: 'No es consejo médico' })).toBeTruthy();
  });
});

describe('Marcas personales', () => {
  it('anotar más carga que la marca y hacer una serie muestra "Nueva marca"', async () => {
    montar('entrenar');
    const carga = await screen.findByLabelText('Carga usada', { selector: '#carga-Sentadilla-trasera' });
    await userEvent.type(carga, '85');
    await userEvent.tab();
    await userEvent.click(screen.getByRole('button', { name: 'Serie 1 de Sentadilla trasera' }));
    expect(await screen.findByText('Nueva marca')).toBeTruthy();
    const marcas = screen.getByRole('heading', { name: 'Marcas personales' }).parentElement!;
    expect(within(marcas).getByText('85 kg')).toBeTruthy();
  });
});
