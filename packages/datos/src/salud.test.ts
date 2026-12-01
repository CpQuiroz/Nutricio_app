import { describe, expect, it } from 'vitest';
import { almacenEnMemoria, crearRepositorioLocal } from './local';
import { importarSalud, type LecturasSalud } from './salud';

const HOY = '2026-12-01';
const vacio: LecturasSalud = { pesos: [], grasa: [], pasos: [], sueno: [], hrv: [] };

describe('importarSalud (Health Connect)', () => {
  it('importa sin pisar lo anotado a mano y es idempotente', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    await repo.guardarPeso('2026-11-30', 80);
    await repo.guardarRecuperacion({ fecha: HOY, suenoH: 6, pasos: null, energia: 4 });
    await repo.guardarMedida('2026-11-29', { cinturaCm: 85, caderaCm: null, pechoCm: null, brazoCm: null, musloCm: null, cuelloCm: 39 });
    const l: LecturasSalud = {
      pesos: [{ fecha: new Date('2026-11-30T07:00:00'), valor: 81 }, { fecha: new Date('2026-11-29T07:00:00'), valor: 80.6 }, { fecha: new Date('2025-01-01T07:00:00'), valor: 90 }],
      grasa: [{ fecha: new Date('2026-11-29T07:00:00'), valor: 18.2 }],
      pasos: [{ inicio: new Date('2026-12-01T08:00:00'), fin: new Date('2026-12-01T10:00:00'), valor: 6000 }],
      sueno: [{ inicio: new Date('2026-11-30T23:00:00'), fin: new Date('2026-12-01T07:30:00') }],
      hrv: [{ fecha: new Date('2026-12-01T04:00:00'), valor: 58 }],
    };
    const r = await importarSalud(repo, HOY, l);
    expect(r).toEqual({ pesos: 1, diasRecuperacion: 1, mediciones: 1 });
    const pesos = await repo.listarPesos('2026-01-01');
    expect(pesos.find((p) => p.fecha === '2026-11-30')!.pesoKg).toBe(80);
    expect(pesos.find((p) => p.fecha === '2026-11-29')!.pesoKg).toBe(80.6);
    expect(pesos.some((p) => p.fecha === '2025-01-01')).toBe(false);
    expect((await repo.listarRecuperacion(HOY, HOY))[0]).toMatchObject({ suenoH: 6, pasos: 6000, energia: 4, hrvMs: 58 });
    expect((await repo.listarMedidas())[0]).toMatchObject({ cinturaCm: 85, cuelloCm: 39, grasaBasculaPct: 18.2 });
    expect(await importarSalud(repo, HOY, l)).toEqual({ pesos: 0, diasRecuperacion: 0, mediciones: 0 });
  });

  it('sin lecturas no cambia nada', async () => {
    const repo = crearRepositorioLocal(almacenEnMemoria());
    expect(await importarSalud(repo, HOY, vacio)).toEqual({ pesos: 0, diasRecuperacion: 0, mediciones: 0 });
  });
});
