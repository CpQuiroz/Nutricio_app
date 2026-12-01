import { describe, expect, it } from 'vitest';
import { calcularPreparacion, combinarRecuperacion, estadoHrv, pasosPorDia, promedioPorDia, RANGOS_SALUD, sumarDias, suenoPorDia, ultimoPorDia, type Recuperacion } from './index';

const HOY = '2026-12-01';
const f = (iso: string) => new Date(iso);

describe('Health Connect → datos de la app', () => {
  it('peso: última medición de cada día; descarta valores imposibles', () => {
    const m = ultimoPorDia([
      { fecha: f('2026-11-30T07:00:00'), valor: 80.4 },
      { fecha: f('2026-11-30T21:00:00'), valor: 81.2 },
      { fecha: f('2026-12-01T07:00:00'), valor: 500 },
    ], RANGOS_SALUD.pesoKg);
    expect([...m]).toEqual([['2026-11-30', 81.2]]);
  });

  it('pasos: suma por día; sueño: horas asignadas al día en que despiertas', () => {
    const p = pasosPorDia([
      { inicio: f('2026-11-30T08:00:00'), fin: f('2026-11-30T09:00:00'), valor: 3000 },
      { inicio: f('2026-11-30T18:00:00'), fin: f('2026-11-30T19:00:00'), valor: 4500 },
    ]);
    expect(p.get('2026-11-30')).toBe(7500);
    const s = suenoPorDia([{ inicio: f('2026-11-30T23:30:00'), fin: f('2026-12-01T07:00:00') }, { inicio: f('2026-12-01T14:00:00'), fin: f('2026-12-01T14:30:00') }]);
    expect(s.get('2026-12-01')).toBe(8);
    expect(suenoPorDia([{ inicio: f('2026-12-01T07:00:00'), fin: f('2026-12-01T06:00:00') }]).size).toBe(0);
  });

  it('VFC: promedio de las lecturas del día', () => {
    expect(promedioPorDia([{ fecha: f('2026-12-01T03:00:00'), valor: 50 }, { fecha: f('2026-12-01T05:00:00'), valor: 60 }, { fecha: f('2026-12-01T06:00:00'), valor: 900 }], RANGOS_SALUD.hrvMs).get('2026-12-01')).toBe(55);
  });

  it('no pisa lo anotado a mano; solo completa lo vacío', () => {
    const manual: Recuperacion = { fecha: HOY, suenoH: 6, pasos: null, energia: 4 };
    expect(combinarRecuperacion(manual, HOY, { suenoH: 7.5, pasos: 9000, hrvMs: 55 })).toEqual({ fecha: HOY, suenoH: 6, pasos: 9000, energia: 4, hrvMs: 55 });
    expect(combinarRecuperacion(undefined, HOY, { suenoH: 7.5 })).toMatchObject({ suenoH: 7.5, pasos: null, energia: null });
    expect(combinarRecuperacion({ ...manual, pasos: 9000, hrvMs: 55 }, HOY, { pasos: 1, hrvMs: 55 })).toBeNull();
  });
});

describe('variabilidad cardíaca en la preparación', () => {
  const base = (ms: number[]): Recuperacion[] => ms.map((v, i) => ({ fecha: sumarDias(HOY, -(i + 1)), suenoH: 8, pasos: null, energia: 4, hrvMs: v }));
  const historia = base([60, 62, 58, 61, 59, 63, 60, 61, 57, 62]);

  it('necesita una base de al menos 7 días', () => {
    expect(estadoHrv([...base([60, 61, 59]), { fecha: HOY, suenoH: 8, pasos: null, energia: 4, hrvMs: 40 }], HOY)).toBeNull();
  });

  it('VFC normal = 100; muy bajo tu base baja el puntaje y lo explica', () => {
    const normal = estadoHrv([...historia, { fecha: HOY, suenoH: 8, pasos: null, energia: 4, hrvMs: 60 }], HOY)!;
    expect(normal.puntaje).toBe(100);
    const bajo = estadoHrv([...historia, { fecha: HOY, suenoH: 8, pasos: null, energia: 4, hrvMs: 40 }], HOY)!;
    expect(bajo.z).toBeLessThan(-2);
    expect(bajo.puntaje).toBe(20);
    expect(bajo.texto).toMatch(/bajo tu rango habitual/);
  });

  it('se suma a la preparación con su propio peso', () => {
    const hoy = { fecha: HOY, suenoH: 8, pasos: null, energia: 5, hrvMs: 40 };
    const p = calcularPreparacion({ hoy: HOY, recuperacion: [...historia, hoy], sesiones: [] });
    expect(p.factores.map((x) => x.id)).toEqual(['sueno', 'energia', 'hrv']);
    expect(p.puntaje).toBe(Math.round(100 * 0.4 + 100 * 0.3 + 20 * 0.3));
    const sinHrv = calcularPreparacion({ hoy: HOY, recuperacion: [{ ...hoy, hrvMs: null }], sesiones: [] });
    expect(sinHrv.puntaje).toBe(100);
  });
});
