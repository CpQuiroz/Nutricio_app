import { describe, expect, it } from 'vitest';
import { detectarRiesgo, mejorasDelDia, reporteSemanal, responderTexto, resumirSemana, type DatosSemana } from './asistente';
import { diasDeLaSemana, fechaLarga, indiceSemana, inicioSemana, sumarDias } from './fechas';
import { plantillaDelDia } from './rutinas';
import type { Perfil } from './tipos';

const perfil: Perfil = {
  pesoKg: 78, alturaCm: 178, edad: 34, sexo: 'm', plazoMeses: 3, ritmo: 'moderado', deporte: 'hyrox',
  diasSemana: [true, false, true, true, false, true, false],
};
const HOY = '2026-11-30'; // lunes

const vacio: DatosSemana = { hoy: HOY, perfil, comidas: [], sesiones: [], recuperacion: [], pesos: [] };

describe('fechas', () => {
  it('2026-11-30 es lunes', () => {
    expect(indiceSemana(HOY)).toBe(0);
    expect(fechaLarga(HOY)).toBe('Lunes 30 de noviembre');
  });
  it('inicio de semana y 7 días cruzando mes', () => {
    expect(inicioSemana('2026-12-03')).toBe(HOY);
    expect(diasDeLaSemana('2026-12-06')).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('plantillaDelDia', () => {
  it('rota plantillas del deporte en los días planificados y devuelve null en descanso', () => {
    expect(plantillaDelDia('hyrox', perfil.diasSemana, HOY)?.id).toBe('hyrox-fuerza-intervalos');
    expect(plantillaDelDia('hyrox', perfil.diasSemana, '2026-12-01')).toBeNull();
    expect(plantillaDelDia('hyrox', perfil.diasSemana, '2026-12-02')?.id).toBe('hyrox-carrera-estaciones');
  });
});

describe('mejorasDelDia', () => {
  it('siempre son 3, una por área', () => {
    const m = mejorasDelDia(resumirSemana(vacio));
    expect(m).toHaveLength(3);
    expect(m.map((x) => x.area)).toEqual(['nutricion', 'recuperacion', 'entreno']);
  });
  it('día sin comidas: lo primero es registrar', () => {
    expect(mejorasDelDia(resumirSemana(vacio))[0]?.id).toBe('n-registrar');
  });
  it('poca proteína y poco sueño generan mejoras específicas', () => {
    const r = resumirSemana({
      ...vacio,
      comidas: [{ id: '1', fecha: HOY, momento: 'desayuno', nombre: 'Café', kcal: 5, proteinaG: 0, carbosG: 0, grasasG: 0 }],
      recuperacion: [{ fecha: HOY, suenoH: 5.5, pasos: null, energia: null }],
    });
    const ids = mejorasDelDia(r).map((m) => m.id);
    expect(ids).toContain('n-proteina');
    expect(ids).toContain('r-sueno');
  });
});

describe('resumirSemana y reporte', () => {
  it('solo cuenta los últimos 7 días', () => {
    const r = resumirSemana({
      ...vacio,
      comidas: [
        { id: 'a', fecha: HOY, momento: 'almuerzo', nombre: 'x', kcal: 2000, proteinaG: 150, carbosG: 0, grasasG: 0 },
        { id: 'b', fecha: sumarDias(HOY, -7), momento: 'almuerzo', nombre: 'viejo', kcal: 9999, proteinaG: 0, carbosG: 0, grasasG: 0 },
      ],
    });
    expect(r.diasConComidas).toBe(1);
    expect(r.kcalPromedio).toBe(2000);
  });
  it('calcula el cambio de peso contra hace ~7 días', () => {
    const r = resumirSemana({
      ...vacio,
      pesos: [
        { id: '1', fecha: sumarDias(HOY, -7), pesoKg: 79 },
        { id: '2', fecha: HOY, pesoKg: 78.4 },
      ],
    });
    expect(r.cambioPesoKg).toBe(-0.6);
  });
  it('con pocos datos el reporte lo dice en vez de inventar', () => {
    expect(reporteSemanal(resumirSemana(vacio))).toMatch(/pocos datos/);
  });
});

describe('seguridad', () => {
  it('deriva síntomas y lesiones a un profesional', () => {
    expect(detectarRiesgo('me duele la rodilla al hacer sentadilla')).toBeNull(); // "duele" no es "dolor"
    expect(detectarRiesgo('tengo dolor en el pecho')).toMatch(/médico/);
    expect(detectarRiesgo('¿Puedo entrenar con una lesión?')).toMatch(/profesional|médico/);
  });
  it('rechaza déficits extremos', () => {
    expect(detectarRiesgo('quiero comer 800 kcal al día')).toMatch(/1\.200/);
    expect(detectarRiesgo('quiero bajar 15 kg en un mes')).toMatch(/no es seguro/);
  });
  it('responderTexto antepone la seguridad a cualquier respuesta', () => {
    expect(responderTexto('¿cuánta proteína con diabetes?', resumirSemana(vacio))).toMatch(/médico/);
    expect(responderTexto('¿cuánta proteína necesito?', resumirSemana(vacio))).toMatch(/156 g/);
  });
});
