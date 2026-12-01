import { describe, expect, it } from 'vitest';
import { calcularPreparacion, cargaSesion, faltanParaComposicion, grasaMarina, puntajeRatio, puntajeSueno, serieComposicion, sumarDias, type Sesion } from './index';

const HOY = '2026-12-01';
const sesion = (diasAtras: number, hecha = true): Sesion => ({ id: String(diasAtras), fecha: sumarDias(HOY, -diasAtras), estado: hecha ? 'hecha' : 'pendiente', plantillaId: 'hyrox-fuerza-intervalos', series: [[true, true]], cargas: [] });
/** 3 sesiones por semana durante 4 semanas. */
const historial = (extraSemanaActual = 0): Sesion[] => [
  ...[2, 4, 6, 9, 11, 13, 16, 18, 20, 23, 25, 27].map((d) => sesion(d)),
  ...Array.from({ length: extraSemanaActual }, (_, i) => sesion(1 + (i % 6))),
];

describe('preparación diaria', () => {
  it('sin registrar sueño ni energía no inventa un puntaje', () => {
    const p = calcularPreparacion({ hoy: HOY, recuperacion: [], sesiones: historial() });
    expect(p.estado).toBe('sin_datos');
    expect(p.puntaje).toBeNull();
    expect(p.recomendacion).toMatch(/registra/);
  });

  it('buen sueño, buena energía y carga normal = alta', () => {
    const p = calcularPreparacion({ hoy: HOY, recuperacion: [{ fecha: HOY, suenoH: 8, pasos: null, energia: 5 }], sesiones: historial() });
    expect(p.nivel).toBe('alta');
    expect(p.ratioCarga).toBeCloseTo(1, 1);
    expect(p.factores.map((f) => f.id)).toEqual(['sueno', 'energia', 'carga']);
    expect(p.recomendacion).toMatch(/planificado/);
  });

  it('poco sueño y poca energía = baja, sugiere descanso activo', () => {
    const p = calcularPreparacion({ hoy: HOY, recuperacion: [{ fecha: HOY, suenoH: 4.5, pasos: null, energia: 1 }], sesiones: historial() });
    expect(p.nivel).toBe('baja');
    expect(p.recomendacion).toMatch(/descanso activo/);
  });

  it('un pico de carga (> 1,5) limita el puntaje aunque hayas dormido bien', () => {
    const p = calcularPreparacion({ hoy: HOY, recuperacion: [{ fecha: HOY, suenoH: 8, pasos: null, energia: 5 }], sesiones: historial(6) });
    expect(p.ratioCarga!).toBeGreaterThan(1.5);
    expect(p.puntaje!).toBeLessThanOrEqual(60);
    expect(p.factores.find((f) => f.id === 'carga')!.texto).toMatch(/riesgo de lesión/);
  });

  it('sin 3 semanas de historial usa solo sueño y energía, y dice qué falta', () => {
    const p = calcularPreparacion({ hoy: HOY, recuperacion: [{ fecha: HOY, suenoH: 7.5, pasos: null, energia: 3 }], sesiones: [sesion(2)] });
    expect(p.estado).toBe('ok');
    expect(p.ratioCarga).toBeNull();
    expect(p.faltan.join()).toMatch(/3 semanas/);
  });

  it('carga y puntajes parciales', () => {
    expect(cargaSesion({ ...sesion(1), series: [[true, false], [true, false]] })).toBeGreaterThan(0);
    expect(cargaSesion(sesion(1, false))).toBe(0);
    expect(puntajeSueno(8)).toBe(100);
    expect(puntajeSueno(6)).toBe(70);
    expect(puntajeSueno(3)).toBe(10);
    expect(puntajeRatio(1)).toBe(100);
    expect(puntajeRatio(1.5)).toBe(60);
    expect(puntajeRatio(2.5)).toBeLessThan(40);
  });
});

describe('composición corporal (Marina de EE.UU.)', () => {
  it('hombre: valor de referencia', () => {
    // 178 cm, cintura 85, cuello 39 → ≈ 16 % (calculado a mano con la fórmula original en pulgadas)
    const g = grasaMarina({ sexo: 'm', alturaCm: 178, cinturaCm: 85, cuelloCm: 39 })!;
    expect(g).toBeGreaterThan(15);
    expect(g).toBeLessThan(18);
  });

  it('mujer necesita cadera; medidas imposibles no dan resultado', () => {
    expect(grasaMarina({ sexo: 'f', alturaCm: 165, cinturaCm: 72, cuelloCm: 32 })).toBeNull();
    const g = grasaMarina({ sexo: 'f', alturaCm: 165, cinturaCm: 72, cuelloCm: 32, caderaCm: 98 })!;
    expect(g).toBeGreaterThan(20);
    expect(g).toBeLessThan(32);
    expect(grasaMarina({ sexo: 'm', alturaCm: 178, cinturaCm: 38, cuelloCm: 40 })).toBeNull();
  });

  it('serie con masa magra usando el peso más cercano (±7 días)', () => {
    const medidas = [
      { id: '1', fecha: '2026-11-01', cinturaCm: 88, cuelloCm: 39, caderaCm: null, pechoCm: null, brazoCm: null, musloCm: null },
      { id: '2', fecha: '2026-11-29', cinturaCm: 85, cuelloCm: 39, caderaCm: null, pechoCm: null, brazoCm: null, musloCm: null },
      { id: '3', fecha: '2026-11-15', cinturaCm: 86, cuelloCm: null, caderaCm: null, pechoCm: null, brazoCm: null, musloCm: null },
    ];
    const s = serieComposicion({ sexo: 'm', alturaCm: 178, medidas, pesos: [{ fecha: '2026-11-30', pesoKg: 78 }] });
    expect(s.map((x) => x.fecha)).toEqual(['2026-11-01', '2026-11-29']);
    expect(s[0]!.pesoKg).toBeNull();
    expect(s[1]!.grasaPct).toBeLessThan(s[0]!.grasaPct);
    expect(s[1]!.magraKg! + s[1]!.grasaKg!).toBeCloseTo(78, 0);
  });

  it('dice qué medidas faltan', () => {
    expect(faltanParaComposicion('m', null)).toEqual(['cintura', 'cuello']);
    expect(faltanParaComposicion('f', { cinturaCm: 70, cuelloCm: 32, caderaCm: null })).toEqual(['cadera']);
  });
});
