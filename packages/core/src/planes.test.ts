import { describe, expect, it } from 'vitest';
import { buscarAlimentos, calcularAlimento, ALIMENTOS_BASE } from './alimentos-base';
import { consejosPara } from './consejos';
import { aplicarCuestionario, PREFERENCIAS_INICIALES, repartirDias } from './cuestionario';
import { calcularPlan, repartirMacros } from './nutricion';
import { recetaPermitida, recetasPermitidas, recomendarPlanes } from './planes';
import { recomendarProgramas, semanaDelPrograma } from './programas';
import { generarPlanSemanal, recetaPorId, totalesDelDia } from './recetas';
import { RECETAS } from './recetario';
import { plantillaDelDia, plantillaPorId, PLANTILLAS, urlVideo } from './rutinas';
import { resumirSemana } from './asistente';
import type { Perfil, Preferencias } from './tipos';

const perfil: Perfil = { pesoKg: 78, alturaCm: 178, edad: 34, sexo: 'm', plazoMeses: 3, ritmo: 'moderado', deporte: 'hyrox', diasSemana: [true, false, true, true, false, true, false] };
const pref = (x: Partial<Preferencias> = {}): Preferencias => ({ ...PREFERENCIAS_INICIALES, ...x });

describe('reparto de macros por plan', () => {
  it('bajo en carbohidratos: 25 % de las kcal en carbos', () => {
    const m = repartirMacros(78, 2200, 'bajo_carbo');
    expect(Math.round((m.carbosG * 4 * 100) / 2200)).toBe(25);
  });
  it('alto en proteína: 2,3 g/kg', () => expect(repartirMacros(78, 2200, 'alta_proteina').proteinaG).toBe(179));
  it('nunca baja de 1,6 g/kg de proteína ni deja carbos negativos', () => {
    for (const plan of ['equilibrado', 'alta_proteina', 'bajo_carbo', 'vegetariano', 'flexible', 'ayuno_16_8'] as const) {
      const m = repartirMacros(120, 1500, plan);
      expect(m.proteinaG).toBeGreaterThanOrEqual(192);
      expect(m.carbosG).toBeGreaterThanOrEqual(0);
    }
  });
  it('ritmo volumen da superávit y mantener no cambia el gasto', () => {
    const v = calcularPlan({ ...perfil, ritmo: 'volumen' });
    expect(v.kcalObjetivo).toBeGreaterThan(v.gasto);
    expect(v.deficitAplicado).toBeLessThan(0);
    const m = calcularPlan({ ...perfil, ritmo: 'mantener' });
    expect(Math.abs(m.kcalObjetivo - m.gasto)).toBeLessThanOrEqual(5);
    expect(m.avisos).toEqual([]);
  });
});

describe('recetas por dieta y restricciones', () => {
  it('vegana solo deja recetas veganas', () => {
    expect(recetasPermitidas({ dieta: 'vegana', restricciones: [] }).every((r) => r.etiquetas.includes('vegana'))).toBe(true);
  });
  it('sin gluten y sin lactosa excluye esos alérgenos', () => {
    const rs = recetasPermitidas({ dieta: 'omnivora', restricciones: ['sin_gluten', 'sin_lactosa'] });
    expect(rs.some((r) => r.etiquetas.includes('gluten') || r.etiquetas.includes('lactosa'))).toBe(false);
    expect(rs.length).toBeGreaterThan(10);
  });
  it('pescetariana acepta pescado pero no carne', () => {
    expect(recetaPermitida(recetaPorId('a-merluza-arroz')!, 'pescetariana', [])).toBe(true);
    expect(recetaPermitida(recetaPorId('a-carne-papas')!, 'pescetariana', [])).toBe(false);
  });
  it('todas las recetas tienen pasos e ingredientes', () => {
    for (const r of RECETAS) {
      expect(r.pasos.length).toBeGreaterThan(0);
      expect(r.ingredientes.length).toBeGreaterThan(0);
    }
  });
  it('hay al menos una receta vegana sin gluten para cada momento', () => {
    const rs = recetasPermitidas({ dieta: 'vegana', restricciones: ['sin_gluten'] });
    for (const m of ['desayuno', 'almuerzo', 'cena', 'snack'] as const) expect(rs.some((r) => r.momento === m)).toBe(true);
  });
});

describe('plan semanal con preferencias', () => {
  it('3 comidas veganas sin gluten, todas permitidas y cerca de la meta', () => {
    const recetas = recetasPermitidas({ dieta: 'vegana', restricciones: ['sin_gluten'] });
    const plan = generarPlanSemanal({ kcal: 2000, proteinaG: 140 }, { recetas, comidasDia: 3 });
    for (const fila of plan) {
      expect(fila).toHaveLength(3);
      expect(fila.every((c) => c && recetas.some((r) => r.id === c.receta))).toBe(true);
      expect(Math.abs(totalesDelDia(fila).kcal - 2000) / 2000).toBeLessThanOrEqual(0.15);
    }
  });
  it('5 comidas: dos snacks distintos en el día', () => {
    const plan = generarPlanSemanal({ kcal: 2400, proteinaG: 160 }, { comidasDia: 5 });
    for (const fila of plan) {
      expect(fila.map((c) => recetaPorId(c?.receta)?.momento)).toEqual(['desayuno', 'snack', 'almuerzo', 'snack', 'cena']);
      expect(fila[1]?.receta).not.toBe(fila[3]?.receta);
    }
  });
});

describe('recomendador de planes', () => {
  it('vegana → vegetariano proteico primero', () => {
    expect(recomendarPlanes(pref({ dieta: 'vegana' }), perfil)[0]?.item.id).toBe('vegetariano');
  });
  it('ganar músculo → alto en proteína primero', () => {
    expect(recomendarPlanes(pref({ objetivo: 'ganar_musculo' }), { deporte: 'fuerza', edad: 30 })[0]?.item.id).toBe('alta_proteina');
  });
  it('HYROX nunca recomienda bajo en carbohidratos primero', () => {
    for (const antojos of ['dulce', 'salado', 'ninguno'] as const) {
      expect(recomendarPlanes(pref({ antojos, objetivo: 'mantener' }), perfil)[0]?.item.id).not.toBe('bajo_carbo');
    }
  });
  it('3 comidas y poca hambre → ayuno 16:8 entre los primeros, pero nunca a menores', () => {
    const r = recomendarPlanes(pref({ comidasDia: 3, hambre: 'poca', objetivo: 'mantener' }), { deporte: 'fuerza', edad: 30 });
    expect(r.slice(0, 2).map((x) => x.item.id)).toContain('ayuno_16_8');
    const menor = recomendarPlanes(pref({ comidasDia: 3, hambre: 'poca' }), { deporte: 'fuerza', edad: 17 });
    expect(menor[0]?.item.id).not.toBe('ayuno_16_8');
  });
  it('siempre explica por qué', () => {
    for (const r of recomendarPlanes(pref(), perfil)) expect(r.razones.length).toBeGreaterThan(0);
  });
});

describe('programas de entrenamiento', () => {
  it('con lesión de rodilla recomienda bajo impacto', () => {
    expect(recomendarProgramas(perfil, pref({ lesiones: ['rodilla'] }))[0]?.item.id).toBe('bajo-impacto-8');
  });
  it('sin equipo solo ofrece programas sin equipo', () => {
    const r = recomendarProgramas(perfil, pref({ equipo: 'sin_equipo' }));
    expect(r.every((x) => x.item.equipo === 'sin_equipo')).toBe(true);
    expect(r[0]?.item.id).toBe('casa-8');
  });
  it('HYROX intermedio con gimnasio → programa HYROX', () => {
    expect(recomendarProgramas(perfil, pref())[0]?.item.id).toBe('hyrox-12');
  });
  it('principiante → primeros pasos antes que HYROX avanzado', () => {
    const ids = recomendarProgramas({ ...perfil, deporte: 'fuerza' }, pref({ nivel: 'principiante' })).map((x) => x.item.id);
    expect(ids.indexOf('principiante-8')).toBeLessThan(ids.indexOf('fuerza-12'));
  });
  it('el programa elegido define la sesión del día', () => {
    expect(plantillaDelDia('hyrox', perfil.diasSemana, '2026-11-30', 'casa-8')?.id).toBe('casa-cuerpo-completo');
    expect(plantillaDelDia('hyrox', perfil.diasSemana, '2026-12-02', 'casa-8')?.id).toBe('casa-cardio-bajo-impacto');
  });
  it('todas las sesiones de los programas existen', () => {
    for (const r of recomendarProgramas(perfil, pref({ equipo: 'gimnasio' }))) for (const s of r.item.sesiones) expect(plantillaPorId(s)).toBeDefined();
  });
  it('nunca recomienda primero un programa de otro deporte', () => {
    for (const deporte of ['crossfit', 'hyrox', 'artes', 'fuerza'] as const)
      for (const nivel of ['principiante', 'intermedio', 'avanzado'] as const) {
        const top = recomendarProgramas({ ...perfil, deporte }, pref({ nivel }))[0]!.item;
        expect(top.deporte === null || top.deporte === deporte).toBe(true);
      }
  });
  it('semana del programa', () => {
    expect(semanaDelPrograma('2026-11-30', '2026-11-30', 8)).toBe(1);
    expect(semanaDelPrograma('2026-11-30', '2026-12-14', 8)).toBe(3);
    expect(semanaDelPrograma('2026-01-01', '2026-12-14', 8)).toBe(8);
  });
});

describe('videos', () => {
  it('cada ejercicio tiene un enlace de video (búsqueda en YouTube si no hay uno elegido)', () => {
    for (const p of PLANTILLAS) for (const e of p.ejercicios) expect(urlVideo(e)).toMatch(/^https:\/\/www\.youtube\.com\//);
    expect(urlVideo({ nombre: 'Sentadilla trasera' })).toContain('t%C3%A9cnica%20Sentadilla%20trasera');
    expect(urlVideo({ nombre: 'X', video: 'https://youtu.be/abc' })).toBe('https://youtu.be/abc');
  });
});

describe('calculadora de alimentos', () => {
  it('busca sin importar tildes y prioriza coincidencias al inicio', () => {
    expect(buscarAlimentos('platano')[0]?.nombre).toBe('Plátano');
    expect(buscarAlimentos('arroz')[0]?.id).toBe('arroz-cocido');
    expect(buscarAlimentos('pollo pechuga')[0]?.id).toBe('pollo-pechuga');
    expect(buscarAlimentos('a')).toEqual([]);
  });
  it('calcula por gramos y por porciones', () => {
    const arroz = ALIMENTOS_BASE.find((x) => x.id === 'arroz-cocido')!;
    expect(calcularAlimento(arroz, 160, 'g')).toMatchObject({ gramos: 160, kcal: 208, carbosG: 44.8 });
    expect(calcularAlimento(arroz, 1.5, 'porcion')).toMatchObject({ gramos: 240, kcal: 312, nombre: 'Arroz blanco cocido (240 g)' });
  });
  it('los valores por 100 g son coherentes (±20 % o ±10 kcal; las verduras descuentan fibra)', () => {
    for (const x of ALIMENTOS_BASE) {
      const k = x.proteinaG * 4 + x.carbosG * 4 + x.grasasG * 9;
      if (x.id === 'cerveza' || x.id === 'vino') continue; // el alcohol aporta 7 kcal/g
      expect(Math.abs(k - x.kcal)).toBeLessThanOrEqual(Math.max(10, x.kcal * 0.2));
    }
  });
});

describe('consejos y cuestionario', () => {
  it('los consejos personalizados salen primero, con su motivo', () => {
    const r = resumirSemana({ hoy: '2026-11-30', perfil, comidas: [], sesiones: [], recuperacion: [{ fecha: '2026-11-30', suenoH: 5.5, pasos: 4000, energia: 2 }], pesos: [] });
    const c = consejosPara(r, pref({ dieta: 'vegana', antojos: 'dulce' }));
    const personales = c.filter((x) => x.motivo);
    expect(personales.map((x) => x.id)).toEqual(expect.arrayContaining(['sueno-7', 'pasos', 'b12', 'antojo-dulce', 'energia-baja']));
    expect(c.findIndex((x) => !x.motivo)).toBeGreaterThanOrEqual(personales.length);
  });
  it('sin datos devuelve consejos generales', () => expect(consejosPara(null, null).length).toBeGreaterThan(10));
  it('aplica el cuestionario: ritmo por objetivo y días repartidos', () => {
    const { perfil: p, preferencias } = aplicarCuestionario(
      { preferencias: pref({ objetivo: 'ganar_musculo' }), deporte: 'fuerza', plazoMeses: 6, dias: 3, datos: { pesoKg: 70, alturaCm: 175, edad: 28, sexo: 'f' } },
      'alta_proteina', 'principiante-8', '2026-11-30',
    );
    expect(p.ritmo).toBe('volumen');
    expect(p.diasSemana).toEqual([true, false, true, false, true, false, false]);
    expect(preferencias).toMatchObject({ planAlimentacion: 'alta_proteina', programa: 'principiante-8', programaInicio: '2026-11-30' });
    expect(repartirDias(4).filter(Boolean)).toHaveLength(4);
  });
});
