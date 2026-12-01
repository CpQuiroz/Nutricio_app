import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { almacenEnMemoria, asistenteLocal, crearRepositorioLocal, ProveedorApp, semillaDemo, type ContextoApp, type Repositorio } from '@nutri/datos';
import { Pantallas } from './App';
import { aplicarTema } from './lib/config';

const HOY = '2026-11-30';
function montar(ruta: string, repo: Repositorio = crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) })) {
  window.location.hash = `#/${ruta}`;
  const ctx: ContextoApp = { repo, asistente: asistenteLocal(0), hoy: HOY, modo: 'demo' };
  render(<ProveedorApp valor={ctx}><Pantallas /></ProveedorApp>);
  return repo;
}
const sinNombre = () => screen.queryAllByRole('button').filter((b) => !(b.getAttribute('aria-label') || b.textContent?.trim()));
beforeEach(() => aplicarTema());

describe('Cuestionario', () => {
  it('recorre los pasos, recomienda y guarda', async () => {
    const repo = montar('cuestionario', crearRepositorioLocal(almacenEnMemoria()));
    expect(await screen.findByText('Paso 1 de 6')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    await userEvent.click(screen.getByRole('button', { name: /Ganar músculo/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    await userEvent.click(screen.getByRole('button', { name: 'Fuerza / gimnasio' }));
    await userEvent.click(screen.getByRole('button', { name: 'Rodilla' }));
    expect(screen.getByRole('button', { name: 'Rodilla' }).getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    await userEvent.click(screen.getByRole('button', { name: 'Vegetariana' }));
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(await screen.findByText('Tu recomendación')).toBeTruthy();
    const planes = screen.getByRole('radiogroup', { name: 'Plan de alimentación' });
    expect(within(planes).getAllByRole('radio')[0]!.textContent).toMatch(/Vegetariano proteico.*Recomendado/);
    const programas = screen.getByRole('radiogroup', { name: 'Programa de entrenamiento' });
    expect(within(programas).getAllByRole('radio')[0]!.textContent).toMatch(/Bajo impacto/);
    expect(sinNombre()).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar mi plan' }));
    expect(await screen.findByText('Tu plan está listo')).toBeTruthy();
    expect(await repo.obtenerPreferencias()).toMatchObject({ objetivo: 'ganar_musculo', dieta: 'vegetariana', lesiones: ['rodilla'], planAlimentacion: 'vegetariano', programa: 'bajo-impacto-8' });
    expect((await repo.obtenerPlan(HOY))?.plan).toHaveLength(7);
  });
  it('Hoy invita a responder el cuestionario si no lo has hecho', async () => {
    montar('hoy');
    expect(await screen.findByRole('heading', { name: 'Personaliza tu plan' })).toBeTruthy();
  });
});

describe('Recetas', () => {
  it('busca, abre una receta y muestra ingredientes y pasos', async () => {
    montar('recetas');
    await userEvent.type(await screen.findByLabelText('Buscar por nombre o ingrediente'), 'lentejas rojas');
    await userEvent.click(screen.getByRole('button', { name: /Crema de lentejas rojas/ }));
    expect(screen.getByRole('heading', { name: 'Crema de lentejas rojas', level: 1 })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Ingredientes (1 porción)' })).toBeTruthy();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(5);
    await userEvent.click(screen.getByRole('button', { name: 'Recetas' }));
    expect(await screen.findByLabelText('Buscar por nombre o ingrediente')).toBeTruthy();
  });
});

describe('Programas y videos', () => {
  it('elegir un programa cambia la sesión de hoy', async () => {
    const repo = montar('programas');
    const tarjeta = (await screen.findByRole('heading', { name: 'Entrena en casa sin equipo' })).closest('article')!;
    await userEvent.click(within(tarjeta).getByRole('button', { name: 'Empezar este programa' }));
    expect(await screen.findByText(/semana 1 de 8/)).toBeTruthy();
    expect((await repo.obtenerPreferencias())?.programa).toBe('casa-8');
  });
  it('cada ejercicio tiene un enlace a video que abre en otra pestaña', async () => {
    montar('entrenar');
    const enlace = await screen.findByRole('link', { name: 'Ver video de Sentadilla trasera (abre YouTube)' });
    expect(enlace.getAttribute('href')).toMatch(/^https:\/\/www\.youtube\.com\/results\?search_query=/);
    expect(enlace.getAttribute('target')).toBe('_blank');
    expect(enlace.getAttribute('rel')).toContain('noopener');
  });
});

describe('Calculadora de calorías', () => {
  it('busca un alimento, calcula por gramos y llena el formulario', async () => {
    const repo = montar('comidas');
    await userEvent.click(await screen.findByRole('button', { name: 'Agregar a Cena' }));
    await userEvent.click(screen.getByRole('button', { name: 'Calcular calorías de un alimento' }));
    await userEvent.type(screen.getByLabelText('Buscar alimento o producto'), 'arroz blanco');
    await userEvent.click(screen.getByRole('button', { name: /Arroz blanco cocido/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Gramos' }));
    const cant = screen.getByLabelText('Cantidad');
    await userEvent.clear(cant);
    await userEvent.type(cant, '200');
    expect(screen.getByRole('status').textContent).toMatch(/260 kcal/);
    await userEvent.click(screen.getByRole('button', { name: 'Usar estos valores' }));
    expect((screen.getByLabelText('Calorías (kcal)') as HTMLInputElement).value).toBe('260');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar comida' }));
    await waitFor(async () => expect((await repo.listarComidas(HOY, HOY)).some((c) => c.nombre === 'Arroz blanco cocido (200 g)' && c.kcal === 260)).toBe(true));
  });
});

describe('Evolución y consejos', () => {
  it('Progreso muestra los gráficos con su tabla equivalente', async () => {
    montar('progreso');
    expect(await screen.findByRole('img', { name: /Peso \(promedio semanal\)/ })).toBeTruthy();
    expect(screen.getByRole('img', { name: /Calorías, últimos 14 días: promedio/ })).toBeTruthy();
    expect(screen.getByRole('img', { name: /Entrenos por semana/ })).toBeTruthy();
    const botones = screen.getAllByRole('button', { name: 'Ver como tabla' });
    await userEvent.click(botones[0]!);
    expect(screen.getAllByRole('table').length).toBeGreaterThan(0);
  });
  it('Consejos muestra primero los personalizados', async () => {
    montar('consejos');
    expect(await screen.findByRole('heading', { name: 'Para ti, según tus datos' })).toBeTruthy();
    expect(screen.getAllByRole('article').length).toBeGreaterThan(0);
  });
  it('Plan de comidas permite cambiar el tipo de plan', async () => {
    const repo = montar('plan');
    await userEvent.click(await screen.findByRole('button', { name: 'Cambiar tipo de plan' }));
    await userEvent.click(screen.getByRole('radio', { name: /Alto en proteína/ }));
    await waitFor(async () => expect((await repo.obtenerPreferencias())?.planAlimentacion).toBe('alta_proteina'));
    expect((await repo.obtenerPlan(HOY))?.plan).toHaveLength(7);
  });
});
