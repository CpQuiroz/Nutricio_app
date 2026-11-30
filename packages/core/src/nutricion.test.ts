import { describe, expect, it } from 'vitest';
import {
  calcularPlan,
  factorActividad,
  formatearNumero,
  porcentaje,
  sumarComidas,
  tasaMetabolicaBasal,
  validarPerfil,
} from './nutricion';
import type { Perfil } from './tipos';

const base: Perfil = {
  pesoKg: 78,
  alturaCm: 178,
  edad: 34,
  sexo: 'm',
  plazoMeses: 3,
  ritmo: 'moderado',
  deporte: 'hyrox',
  diasSemana: [true, false, true, true, false, true, false], // 4 días
};

describe('tasaMetabolicaBasal (Mifflin-St Jeor)', () => {
  it('hombre: 10·peso + 6,25·altura − 5·edad + 5', () => {
    expect(tasaMetabolicaBasal(78, 178, 34, 'm')).toBeCloseTo(1727.5, 5);
  });
  it('mujer: misma fórmula − 161', () => {
    expect(tasaMetabolicaBasal(78, 178, 34, 'f')).toBeCloseTo(1561.5, 5);
  });
  it('la diferencia entre sexos es siempre 166 kcal', () => {
    expect(tasaMetabolicaBasal(60, 165, 25, 'm') - tasaMetabolicaBasal(60, 165, 25, 'f')).toBeCloseTo(166, 5);
  });
});

describe('factorActividad', () => {
  it('0 días = sedentario 1,2', () => expect(factorActividad(0)).toBeCloseTo(1.2));
  it('4 días = 1,5', () => expect(factorActividad(4)).toBeCloseTo(1.5));
  it('7 días = 1,725', () => expect(factorActividad(7)).toBeCloseTo(1.725));
  it('acota valores fuera de rango', () => {
    expect(factorActividad(-3)).toBeCloseTo(1.2);
    expect(factorActividad(12)).toBeCloseTo(1.725);
  });
});

describe('calcularPlan', () => {
  it('caso base: gasto, déficit moderado y meta redondeada a 10', () => {
    const p = calcularPlan(base);
    expect(p.tmb).toBe(1728);
    expect(p.gasto).toBe(2591); // 1727,5 × 1,5
    expect(p.deficitPedido).toBe(450);
    expect(p.kcalObjetivo).toBe(2140); // 2591,25 − 450 → 2141 → 2140
    expect(p.kcalObjetivo % 10).toBe(0);
    expect(p.avisos).toEqual([]);
  });

  it('proteína 2 g/kg y macros que suman las kcal objetivo (±10 kcal por redondeo)', () => {
    const p = calcularPlan(base);
    expect(p.proteinaG).toBe(156);
    expect(p.grasasG).toBe(62);
    const kcalMacros = p.proteinaG * 4 + p.carbosG * 4 + p.grasasG * 9;
    expect(Math.abs(kcalMacros - p.kcalObjetivo)).toBeLessThanOrEqual(10);
  });

  it('más días de entreno suben el gasto y la meta', () => {
    const dos = calcularPlan({ ...base, diasSemana: [true, false, false, true, false, false, false] });
    const seis = calcularPlan({ ...base, diasSemana: [true, true, true, true, true, true, false] });
    expect(seis.gasto).toBeGreaterThan(dos.gasto);
    expect(seis.kcalObjetivo).toBeGreaterThan(dos.kcalObjetivo);
  });

  it('activa el piso de 1.500 kcal en hombres y avisa', () => {
    const p = calcularPlan({ ...base, pesoKg: 52, alturaCm: 160, edad: 60, diasSemana: [false, false, false, false, false, false, false] });
    expect(p.kcalObjetivo).toBe(1500);
    expect(p.avisos.map((a) => a.codigo)).toContain('piso_kcal');
    expect(p.avisos.find((a) => a.codigo === 'piso_kcal')?.texto).toMatch(/profesional/);
  });

  it('activa el piso de 1.200 kcal en mujeres y avisa', () => {
    const p = calcularPlan({ ...base, sexo: 'f', pesoKg: 45, alturaCm: 150, edad: 65, ritmo: 'suave', diasSemana: [false, false, false, false, false, false, false] });
    expect(p.piso).toBe(1200);
    expect(p.kcalObjetivo).toBe(1200);
    expect(p.avisos.map((a) => a.codigo)).toContain('piso_kcal');
  });

  it('nunca entrega menos que el piso, en ningún perfil válido', () => {
    for (const sexo of ['m', 'f'] as const)
      for (const peso of [35, 50, 80, 140])
        for (const edad of [16, 40, 90])
          for (const ritmo of ['suave', 'moderado', 'agresivo'] as const) {
            const p = calcularPlan({ ...base, sexo, pesoKg: peso, edad, ritmo });
            expect(p.kcalObjetivo).toBeGreaterThanOrEqual(sexo === 'm' ? 1500 : 1200);
          }
  });

  it('limita el déficit al 25 % del gasto y pide consultar a un profesional', () => {
    const p = calcularPlan({ ...base, sexo: 'f', pesoKg: 55, alturaCm: 160, edad: 30, ritmo: 'agresivo', diasSemana: [true, false, false, false, false, false, false] });
    const maximo = Math.round(p.gasto * 0.25);
    expect(p.deficitPedido).toBe(700);
    expect(p.deficitAplicado).toBeLessThanOrEqual(maximo + 5);
    const aviso = p.avisos.find((a) => a.codigo === 'deficit_excesivo');
    expect(aviso?.texto).toMatch(/consulta a un profesional/);
  });

  it('pérdida estimada: déficit × 7 × semanas / 7.700', () => {
    const p = calcularPlan(base);
    expect(p.semanas).toBe(12);
    expect(p.perdidaEstimadaKg).toBeCloseTo((p.deficitAplicado * 7 * 12) / 7700, 1);
    const seis = calcularPlan({ ...base, plazoMeses: 6 });
    expect(seis.semanas).toBe(24);
    expect(seis.perdidaEstimadaKg).toBeGreaterThan(p.perdidaEstimadaKg);
  });

  it('avisa si es menor de 18', () => {
    expect(calcularPlan({ ...base, edad: 17 }).avisos.map((a) => a.codigo)).toContain('menor_de_edad');
  });

  it('carbohidratos nunca negativos aunque las kcal sean bajas', () => {
    const p = calcularPlan({ ...base, pesoKg: 250, alturaCm: 130, edad: 90, sexo: 'f' });
    expect(p.carbosG).toBeGreaterThanOrEqual(0);
  });
});

describe('validarPerfil', () => {
  it('acepta un perfil válido', () => expect(validarPerfil(base)).toEqual({}));
  it('rechaza valores fuera de rango con mensajes en español', () => {
    const e = validarPerfil({ pesoKg: 20, alturaCm: 300, edad: 10 });
    expect(e.pesoKg).toBe('El peso debe estar entre 35 y 250 kg.');
    expect(e.alturaCm).toMatch(/altura/);
    expect(e.edad).toMatch(/16 y 90/);
  });
  it('rechaza NaN', () => expect(validarPerfil({ pesoKg: Number.NaN, alturaCm: 170, edad: 30 }).pesoKg).toBeDefined());
});

describe('utilidades', () => {
  it('formatearNumero usa punto de miles y coma decimal', () => {
    expect(formatearNumero(2300)).toBe('2.300');
    expect(formatearNumero(1234567)).toBe('1.234.567');
    expect(formatearNumero(4.42, 1)).toBe('4,4');
    expect(formatearNumero(-1.5, 1)).toBe('−1,5');
  });
  it('sumarComidas suma cada macro', () => {
    expect(
      sumarComidas([
        { kcal: 100, proteinaG: 10, carbosG: 5, grasasG: 2 },
        { kcal: 50, proteinaG: 1, carbosG: 10, grasasG: 0 },
      ]),
    ).toEqual({ kcal: 150, proteinaG: 11, carbosG: 15, grasasG: 2 });
  });
  it('porcentaje acota a 0–100 y tolera meta 0', () => {
    expect(porcentaje(80, 100)).toBe(80);
    expect(porcentaje(300, 100)).toBe(100);
    expect(porcentaje(5, 0)).toBe(0);
  });
});
