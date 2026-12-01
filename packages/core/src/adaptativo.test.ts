import { describe, expect, it } from 'vitest';
import {
  AJUSTE_FACTOR,
  calcularPlan,
  estimarGasto,
  PASO_MAX_KCAL,
  revisionSemanal,
  sumarDias,
  tendenciaPeso,
  type Perfil,
} from './index';

const perfil: Perfil = { pesoKg: 80, alturaCm: 178, edad: 34, sexo: 'm', plazoMeses: 3, ritmo: 'moderado', deporte: 'hyrox', diasSemana: [true, false, true, true, false, true, false] };
const HOY = '2026-12-01';
const formula = calcularPlan(perfil).gasto;

/** Historial sintético: `dias` días hasta ayer, comiendo `kcal` y cambiando `kgSemana` por semana, pesándose cada `cadaPesaje` días. */
function historial({ dias = 49, kcal, kgSemana, cadaPesaje = 1, diasSinComida = 0 }: { dias?: number; kcal: number; kgSemana: number; cadaPesaje?: number; diasSinComida?: number }) {
  const comidas: { fecha: string; kcal: number }[] = [];
  const pesos: { fecha: string; pesoKg: number }[] = [];
  for (let i = dias; i >= 1; i--) {
    const f = sumarDias(HOY, -i);
    if (i > diasSinComida) comidas.push({ fecha: f, kcal });
    if (i % cadaPesaje === 0) pesos.push({ fecha: f, pesoKg: 80 + (kgSemana / 7) * (dias - i) });
  }
  return { comidas, pesos };
}

describe('tendencia de peso', () => {
  it('peso constante = tendencia constante', () => {
    const s = tendenciaPeso([{ fecha: '2026-11-01', pesoKg: 80 }, { fecha: '2026-11-05', pesoKg: 80 }]);
    expect(s).toHaveLength(5);
    expect(s.every((p) => p.tendencia === 80)).toBe(true);
    expect(s[1]?.pesoKg).toBeNull();
  });

  it('amortigua un pesaje fuera de lo normal (agua, sal)', () => {
    const s = tendenciaPeso([{ fecha: '2026-11-01', pesoKg: 80 }, { fecha: '2026-11-02', pesoKg: 82 }]);
    expect(s.at(-1)?.tendencia).toBeCloseTo(80.2, 2);
  });

  it('con pesajes espaciados no queda rezagada', () => {
    const s = tendenciaPeso([{ fecha: '2026-11-01', pesoKg: 80 }, { fecha: '2026-11-08', pesoKg: 79 }]);
    // 1 − 0,9^7 ≈ 0,52 del cambio, no solo 0,1
    expect(s.at(-1)?.tendencia).toBeCloseTo(79.48, 2);
  });

  it('sin pesajes devuelve serie vacía', () => {
    expect(tendenciaPeso([])).toEqual([]);
  });
});

describe('estimación del gasto real', () => {
  it('con datos suficientes estima el gasto por balance energético', () => {
    // Come 2.200 kcal y baja 0,5 kg/semana → gasto ≈ 2.200 + 0,5 × 7.700 / 7 = 2.750
    const e = estimarGasto({ hoy: HOY, perfil, ...historial({ kcal: 2200, kgSemana: -0.5 }) });
    expect(e.estado).toBe('ok');
    expect(e.confianza).toBe('alta');
    expect(e.gastoObservado).toBeGreaterThan(2750 - 150);
    expect(e.gastoObservado).toBeLessThan(2750 + 150);
    expect(e.motivo).toMatch(/bajó/);
  });

  it('peso estable: el gasto es lo que comes', () => {
    const e = estimarGasto({ hoy: HOY, perfil, ...historial({ kcal: 2500, kgSemana: 0 }) });
    expect(e.gastoObservado).toBe(2500);
  });

  it('pocos días registrados: no estima y explica qué falta', () => {
    const e = estimarGasto({ hoy: HOY, perfil, ...historial({ dias: 6, kcal: 2200, kgSemana: -0.5 }) });
    expect(e.estado).toBe('faltan_datos');
    expect(e.gasto).toBeNull();
    expect(e.motivo).toMatch(/registra tus comidas/);
    expect(e.motivo).toMatch(/pésate/);
  });

  it('días a medio anotar no cuentan', () => {
    const { pesos } = historial({ kcal: 2200, kgSemana: 0 });
    const comidas = Array.from({ length: 20 }, (_, i) => ({ fecha: sumarDias(HOY, -(i + 1)), kcal: 400 }));
    const e = estimarGasto({ hoy: HOY, perfil, comidas, pesos });
    expect(e.estado).toBe('faltan_datos');
    expect(e.diasIncompletos).toBe(20);
  });

  it('resultado imposible (comidas sin anotar): no propone nada', () => {
    const e = estimarGasto({ hoy: HOY, perfil, ...historial({ kcal: 900, kgSemana: -1.5 }) });
    // 900 + 1,5 × 7.700 / 7 ≈ 2.550 es plausible; forzamos lo implausible:
    const raro = estimarGasto({ hoy: HOY, perfil, ...historial({ kcal: 5000, kgSemana: 0 }) });
    expect(e.estado).toBe('ok');
    expect(raro.estado).toBe('inconsistente');
    expect(raro.gasto).toBeNull();
    expect(raro.motivo).toMatch(/No ajustamos nada/);
  });

  it('pocos pesajes: no estima', () => {
    const e = estimarGasto({ hoy: HOY, perfil, ...historial({ kcal: 2200, kgSemana: -0.5, cadaPesaje: 10 }) });
    expect(e.estado).toBe('faltan_datos');
  });

  it('con datos parciales mezcla con la fórmula (confianza menor)', () => {
    const e = estimarGasto({ hoy: HOY, perfil, ...historial({ kcal: 2200, kgSemana: -0.5, cadaPesaje: 3, diasSinComida: 9 }) });
    expect(e.estado).toBe('ok');
    expect(e.confianza).not.toBe('alta');
    const obs = e.gastoObservado!;
    expect(e.gasto!).toBeGreaterThanOrEqual(Math.min(obs, formula) - 10);
    expect(e.gasto!).toBeLessThanOrEqual(Math.max(obs, formula) + 10);
  });
});

describe('plan con gasto medido', () => {
  it('usa el gasto medido y lo informa', () => {
    const p = calcularPlan(perfil, 'flexible', { gasto: formula + 200, gastoFormula: formula, fecha: HOY });
    expect(p.fuenteGasto).toBe('medido');
    expect(p.gasto).toBe(formula + 200);
    expect(p.gastoFormula).toBe(formula);
    expect(calcularPlan(perfil).fuenteGasto).toBe('formula');
  });

  it('se escala si cambia el perfil (p. ej. más días de entreno)', () => {
    const ajuste = { gasto: Math.round(formula * 1.1), gastoFormula: formula, fecha: HOY };
    const masDias: Perfil = { ...perfil, diasSemana: [true, true, true, true, true, true, false] };
    const p = calcularPlan(masDias, 'flexible', ajuste);
    expect(Math.abs(p.gasto - p.gastoFormula * 1.1)).toBeLessThanOrEqual(1);
  });

  it('nunca se aleja más de lo permitido de la fórmula', () => {
    const p = calcularPlan(perfil, 'flexible', { gasto: formula * 3, gastoFormula: formula, fecha: HOY });
    expect(Math.abs(p.gasto - formula * AJUSTE_FACTOR.max)).toBeLessThanOrEqual(1);
    expect(p.avisos.some((a) => a.codigo === 'gasto_medido_distinto')).toBe(true);
  });

  it('el mínimo seguro sigue mandando', () => {
    const p = calcularPlan({ ...perfil, sexo: 'f', pesoKg: 50, alturaCm: 150, ritmo: 'agresivo' }, 'flexible', { gasto: 1000, gastoFormula: 1700, fecha: HOY });
    expect(p.kcalObjetivo).toBeGreaterThanOrEqual(1200);
  });
});

describe('revisión semanal', () => {
  it('propone subir la meta si gastas más de lo que dice la fórmula, con paso máximo', () => {
    const r = revisionSemanal({ hoy: HOY, perfil, ...historial({ kcal: formula + 400, kgSemana: 0 }) });
    expect(r.estado).toBe('propuesta');
    expect(r.diferenciaKcal).toBeGreaterThan(0);
    expect(r.planPropuesto!.gasto - r.planActual.gasto).toBeLessThanOrEqual(PASO_MAX_KCAL);
    expect(r.texto).toMatch(/subir/);
    expect(r.ajustePropuesto?.fecha).toBe(HOY);
  });

  it('sin cambio si la meta ya calza', () => {
    const r = revisionSemanal({ hoy: HOY, perfil, ...historial({ kcal: formula, kgSemana: 0 }) });
    expect(r.estado).toBe('sin_cambio');
    expect(r.planPropuesto).toBeNull();
  });

  it('solo una revisión por semana', () => {
    const r = revisionSemanal({ hoy: HOY, perfil, ultimaRevision: sumarDias(HOY, -3), ...historial({ kcal: formula + 400, kgSemana: 0 }) });
    expect(r.estado).toBe('no_toca');
    expect(r.proximaRevision).toBe(sumarDias(HOY, 4));
  });

  it('sin datos explica qué falta', () => {
    const r = revisionSemanal({ hoy: HOY, perfil, comidas: [], pesos: [] });
    expect(r.estado).toBe('sin_datos');
    expect(r.texto).toMatch(/registra/);
  });
});
