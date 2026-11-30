import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { almacenEnMemoria, asistenteLocal, crearRepositorioLocal, ProveedorApp, semillaDemo, type ContextoApp, type Repositorio } from '@nutri/datos';
import { Pantallas } from './App';
import { aplicarTema } from './lib/config';

const HOY = '2026-11-30'; // lunes, día de entreno en la semilla

function montar(ruta: string, extra: Partial<ContextoApp> = {}) {
  window.location.hash = `#/${ruta}`;
  const repo = extra.repo ?? crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(extra.hoy ?? HOY) });
  const ctx: ContextoApp = { repo, asistente: asistenteLocal(0), hoy: HOY, modo: 'demo', ...extra };
  render(
    <ProveedorApp valor={ctx}>
      <Pantallas />
    </ProveedorApp>,
  );
  return repo;
}

function botonesSinNombre(): HTMLElement[] {
  return screen.queryAllByRole('button').filter((b) => !(b.getAttribute('aria-label') || b.textContent?.trim()));
}

beforeEach(() => aplicarTema());

describe('Hoy', () => {
  it('muestra el marcador con las kcal que quedan y marca una mejora', async () => {
    montar('hoy');
    expect(await screen.findByText('Por comer')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Hoy' })).toBeTruthy();
    const mejoras = screen.getAllByRole('button', { pressed: false }).filter((b) => b.classList.contains('mejora'));
    expect(mejoras).toHaveLength(3);
    await userEvent.click(mejoras[0]!);
    expect(mejoras[0]!.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('1 de 3 hechas')).toBeTruthy();
    expect(botonesSinNombre()).toEqual([]);
  });

  it('sin perfil invita a definir el objetivo', async () => {
    montar('hoy', { repo: crearRepositorioLocal(almacenEnMemoria()) });
    expect(await screen.findByRole('link', { name: 'Responder el cuestionario' })).toBeTruthy();
  });

  it('error de carga con reintento', async () => {
    let fallar = true;
    const base = crearRepositorioLocal(almacenEnMemoria(), { semilla: semillaDemo(HOY) });
    const repo: Repositorio = { ...base, obtenerPerfil: async () => (fallar ? Promise.reject(new Error('red')) : base.obtenerPerfil()) };
    montar('hoy', { repo });
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toMatch(/Revisa tu conexión/);
    fallar = false;
    await userEvent.click(within(alerta).getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Por comer')).toBeTruthy();
  });
});

describe('Comidas', () => {
  it('pide confirmación antes de quitar y permite cancelar', async () => {
    const repo = montar('comidas');
    await userEvent.click(await screen.findByRole('button', { name: 'Quitar Café negro' }));
    const grupo = screen.getByRole('group', { name: '¿Quitar Café negro?' });
    await userEvent.click(within(grupo).getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByText('Café negro')).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: 'Quitar Café negro' }));
    await userEvent.click(within(screen.getByRole('group', { name: '¿Quitar Café negro?' })).getByRole('button', { name: 'Quitar' }));
    await waitFor(() => expect(screen.queryByText('Café negro')).toBeNull());
    expect((await repo.listarComidas(HOY, HOY)).some((c) => c.nombre === 'Café negro')).toBe(false);
  });

  it('valida el formulario y autocompleta un alimento frecuente', async () => {
    const repo = montar('comidas');
    await userEvent.click(await screen.findByRole('button', { name: 'Agregar a Cena' }));
    const form = screen.getByRole('form', { name: 'Agregar comida a Cena' });
    await userEvent.click(within(form).getByRole('button', { name: 'Guardar comida' }));
    expect(within(form).getByText('Escribe qué comiste.')).toBeTruthy();
    expect(within(form).getByText('Indica las calorías.')).toBeTruthy();

    await userEvent.type(within(form).getByLabelText('Qué comiste'), 'Batido de proteína');
    expect((within(form).getByLabelText('Calorías (kcal)') as HTMLInputElement).value).toBe('130');
    expect(within(form).queryByText('Escribe qué comiste.')).toBeNull();
    await userEvent.click(within(form).getByRole('button', { name: 'Guardar comida' }));
    await waitFor(() => expect(screen.queryByRole('form')).toBeNull());
    expect((await repo.listarComidas(HOY, HOY)).filter((c) => c.momento === 'cena').map((c) => c.nombre)).toContain('Batido de proteína');
  });

  it('día sin comidas muestra el estado vacío', async () => {
    const vacio = semillaDemo(HOY);
    vacio.comidas = [];
    montar('comidas', { repo: crearRepositorioLocal(almacenEnMemoria(), { semilla: vacio }) });
    expect(await screen.findByText(/Aún no registras comidas hoy/)).toBeTruthy();
    expect(screen.getAllByText(/Sin registros en/)).toHaveLength(4);
  });
});

describe('Entrenar', () => {
  it('marca series y avanza el contador', async () => {
    montar('entrenar');
    const serie = await screen.findByRole('button', { name: 'Serie 1 de Sentadilla trasera' });
    await userEvent.click(serie);
    expect(serie.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('progressbar', { name: 'Series completadas' }).getAttribute('aria-valuenow')).not.toBe('0');
    expect(botonesSinNombre()).toEqual([]);
  });

  it('día de descanso con opción de entrenar igual', async () => {
    montar('entrenar', { hoy: '2026-12-01' }); // martes, no planificado
    await userEvent.click(await screen.findByRole('button', { name: 'Entrenar igual' }));
    expect((await screen.findAllByRole('group', { name: /Series de/ })).length).toBeGreaterThan(0);
  });
});

describe('Mi objetivo', () => {
  it('recalcula al cambiar datos y avisa cuando se activa el mínimo seguro', async () => {
    const s = semillaDemo(HOY);
    s.perfil = { ...s.perfil!, sexo: 'f', pesoKg: 46, alturaCm: 150, edad: 60, diasSemana: [false, false, false, false, false, false, false] };
    montar('objetivo', { repo: crearRepositorioLocal(almacenEnMemoria(), { semilla: s }) });
    await screen.findByRole('heading', { name: 'Mi objetivo' });
    await userEvent.click(await screen.findByRole('radio', { name: 'Agresivo' }));
    const avisos = await screen.findAllByRole('status');
    expect(avisos.some((a) => /mínimo seguro de 1\.200 kcal.*consulta a un profesional/.test(a.textContent ?? ''))).toBe(true);
    expect(screen.getByRole('region', { name: 'Tu plan' }).textContent).toMatch(/1\.200/);
  });

  it('guardar registra el peso y aparece en el historial', async () => {
    const repo = montar('objetivo');
    await userEvent.click(await screen.findByRole('button', { name: 'Restar peso' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText(/Plan guardado/)).toBeTruthy();
    expect((await repo.obtenerPerfil())?.pesoKg).toBe(77.5);
    expect((await repo.listarPesos(HOY)).map((p) => p.pesoKg)).toEqual([77.5]);
  });
});

describe('Asistente', () => {
  it('pregunta rápida → respuesta con datos', async () => {
    montar('asistente');
    await userEvent.click(await screen.findByRole('button', { name: 'Reporte semanal' }));
    expect(await screen.findByText(/Esta semana entrenaste/)).toBeTruthy();
  });

  it('el envío se desactiva con el campo vacío', async () => {
    montar('asistente');
    const enviar = await screen.findByRole('button', { name: 'Enviar consulta' });
    expect((enviar as HTMLButtonElement).disabled).toBe(true);
    await userEvent.type(screen.getByLabelText('Tu consulta'), '¿cuánta proteína necesito?');
    expect((enviar as HTMLButtonElement).disabled).toBe(false);
    await userEvent.click(enviar);
    expect(await screen.findByText(/156 g de proteína/)).toBeTruthy();
  });
});

describe('Compatibilidad de navegadores', () => {
  it('no se cae si scrollIntoView devuelve una Promise (Chromium reciente)', async () => {
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = (() => Promise.resolve()) as unknown as typeof original;
    try {
      montar('asistente');
      await userEvent.click(await screen.findByRole('button', { name: 'Reporte semanal' }));
      expect(await screen.findByText(/Esta semana entrenaste/)).toBeTruthy();
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });
});

describe('Navegación', () => {
  it('5 pestañas con la actual marcada', async () => {
    montar('comidas');
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    const enlaces = within(nav).getAllByRole('link');
    expect(enlaces.map((a) => a.textContent)).toEqual(['Hoy', 'Objetivo', 'Entrenar', 'Comidas', 'Asistente']);
    expect(within(nav).getByRole('link', { name: 'Comidas' }).getAttribute('aria-current')).toBe('page');
  });
});
