import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sumarDias, type Producto } from '@nutri/core';
import { almacenEnMemoria, asistenteLocal, crearRepositorioLocal, ProveedorApp, type ClienteCatalogo, type ContextoApp, type Repositorio } from '@nutri/datos';
import { Pantallas } from './App';
import { aplicarTema } from './lib/config';

const HOY = '2026-12-01';
const coca: Producto = { id: 'off-5449000000996', origen: 'openfoodfacts', nombre: 'Coca-Cola', marca: 'Coca-Cola', codigo: '5449000000996', kcal: 44, proteinaG: 0, carbosG: 10.9, grasasG: 0, porcion: { nombre: '330 ml', gramos: 330 }, faltantes: [] };
const incompleto: Producto = { ...coca, id: 'off-7802920106168', nombre: 'Leche Colun', marca: 'Colun', codigo: '7802920106168', kcal: 0, carbosG: 0, porcion: { nombre: '100 g', gramos: 100 }, faltantes: ['kcal', 'proteinaG', 'carbosG', 'grasasG'] };
function montar(ruta: string, repo: Repositorio, catalogo: ClienteCatalogo | null = null) {
  window.location.hash = `#/${ruta}`;
  const ctx: ContextoApp = { repo, asistente: asistenteLocal(0), hoy: HOY, modo: 'nube', catalogo };
  render(<ProveedorApp valor={ctx}><Pantallas /></ProveedorApp>);
}
const sinNombre = () => screen.queryAllByRole('button').filter((b) => !(b.getAttribute('aria-label') || b.textContent?.trim()));
beforeEach(() => aplicarTema());

async function abrirCalculadora() {
  await userEvent.click(await screen.findByRole('button', { name: 'Agregar a Desayuno' }));
  await userEvent.click(screen.getByRole('button', { name: /Calcular calorías de un alimento/ }));
}

describe('Calculadora con productos y código de barras', () => {
  it('código de barras → producto → valores en el formulario', async () => {
    const catalogo: ClienteCatalogo = { porCodigo: vi.fn(async () => coca), buscar: vi.fn(async () => []) };
    montar('comidas', crearRepositorioLocal(almacenEnMemoria()), catalogo);
    await abrirCalculadora();
    await userEvent.type(screen.getByLabelText('Código de barras'), '5449000000996');
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(await screen.findByText(/Fuente: Open Food Facts/)).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(/145 kcal/);
    expect(sinNombre()).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Usar estos valores' }));
    expect((screen.getByLabelText(/Calorías/) as HTMLInputElement).value).toBe('145');
  });

  it('producto incompleto se completa, se guarda en Mis alimentos y se usa', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    const catalogo: ClienteCatalogo = { porCodigo: vi.fn(async () => null), buscar: vi.fn(async () => [incompleto]) };
    montar('comidas', repo, catalogo);
    await abrirCalculadora();
    await userEvent.type(screen.getByLabelText('Buscar alimento o producto'), 'leche colun');
    await userEvent.click(screen.getByRole('button', { name: /en productos envasados/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Leche Colun/ }));
    expect(screen.getByText(/le faltan datos/)).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Calorías por 100 g'), '34');
    await userEvent.type(screen.getByLabelText('Proteína por 100 g'), '3,3');
    await userEvent.type(screen.getByLabelText('Carbohidratos por 100 g'), '4,8');
    await userEvent.type(screen.getByLabelText('Grasas por 100 g'), '0,1');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar y usar' }));
    expect(await screen.findByText('Guardado en Mis alimentos.')).toBeTruthy();
    expect((await repo.listarAlimentosPropios())[0]).toMatchObject({ nombre: 'Leche Colun', codigo: '7802920106168', kcal: 34 });
  });

  it('código desconocido: ofrece guardarlo con la etiqueta; sin cuenta lo explica', async () => {
    montar('comidas', crearRepositorioLocal(almacenEnMemoria()), null);
    await abrirCalculadora();
    expect(screen.queryByRole('button', { name: /productos envasados/ })).toBeNull();
    await userEvent.type(screen.getByLabelText('Código de barras'), '7801234567890');
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/cuenta/);
  });
});

describe('Mis alimentos y repetir comidas', () => {
  it('agrega y quita un alimento propio con confirmación', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    montar('mis-alimentos', repo);
    await userEvent.click(await screen.findByRole('button', { name: 'Agregar un alimento' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar en mis alimentos' }));
    expect(screen.getByText('Escribe el nombre.')).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Nombre'), 'Pan amasado');
    await userEvent.type(screen.getByLabelText('Calorías por 100 g'), '290');
    await userEvent.type(screen.getByLabelText('Proteína por 100 g'), '8');
    await userEvent.type(screen.getByLabelText('Carbohidratos por 100 g'), '55');
    await userEvent.type(screen.getByLabelText('Grasas por 100 g'), '4');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar en mis alimentos' }));
    expect(await screen.findByText(/Guardaste «Pan amasado»/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Quitar Pan amasado' }));
    await userEvent.click(screen.getByRole('button', { name: 'Quitar' }));
    await waitFor(async () => expect(await repo.listarAlimentosPropios()).toHaveLength(0));
  });

  it('repite el desayuno de ayer', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    await repo.agregarComida({ fecha: sumarDias(HOY, -1), momento: 'desayuno', nombre: 'Avena', kcal: 350, proteinaG: 20, carbosG: 50, grasasG: 8 });
    montar('comidas', repo);
    await userEvent.click(await screen.findByRole('button', { name: /Repetir desayuno de ayer/ }));
    expect(await screen.findByText('Avena')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Repetir desayuno de ayer/ })).toBeNull();
  });
});
