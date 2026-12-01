import { sumarDias, type AlimentoPropio, type Agua, type Comida, type Medida, type Mensaje, type Perfil, type Preferencias, type Recuperacion, type RegistroPeso, type Sesion } from '@nutri/core';
import { nuevoId, type FotoProgreso, type PlanGuardado, type Repositorio } from './repositorio';

// Repositorio local ("modo demo"): guarda todo en un JSON dentro de
// localStorage (web) o AsyncStorage (móvil). Sirve para probar la app sin
// crear cuenta en Supabase y para los tests.

export interface Almacen {
  leer(clave: string): Promise<string | null>;
  escribir(clave: string, valor: string): Promise<void>;
}

interface Db {
  perfil: Perfil | null;
  preferencias: Preferencias | null;
  pesos: RegistroPeso[];
  comidas: Comida[];
  agua: Agua[];
  sesiones: Sesion[];
  recuperacion: Recuperacion[];
  mejoras: Record<string, boolean[]>;
  mensajes: Mensaje[];
  medidas: Medida[];
  alimentos?: AlimentoPropio[];
  fotos: FotoProgreso[];
  planes: Record<string, PlanGuardado>;
}

const CLAVE = 'nutri:v1';
const vacia = (): Db => ({ perfil: null, preferencias: null, pesos: [], comidas: [], agua: [], sesiones: [], recuperacion: [], mejoras: {}, mensajes: [], medidas: [], fotos: [], planes: {} });

export function almacenEnMemoria(): Almacen {
  const m = new Map<string, string>();
  return {
    leer: async (k) => m.get(k) ?? null,
    escribir: async (k, v) => {
      m.set(k, v);
    },
  };
}

/** Datos de ejemplo coherentes con el canvas de diseño. */
export function semillaDemo(hoy: string): Db {
  const perfil: Perfil = {
    pesoKg: 78, alturaCm: 178, edad: 34, sexo: 'm', plazoMeses: 3, ritmo: 'moderado', deporte: 'hyrox',
    diasSemana: [true, false, true, true, false, true, false],
  };
  const pesos: RegistroPeso[] = Array.from({ length: 8 }, (_, i) => ({
    id: nuevoId(),
    fecha: sumarDias(hoy, -7 * (7 - i)),
    pesoKg: Math.round((81.2 - i * 0.45 + (i % 2 ? 0.2 : 0)) * 10) / 10,
  }));
  const c = (fecha: string, momento: Comida['momento'], nombre: string, kcal: number, p: number, cb: number, g: number): Comida => ({
    id: nuevoId(), fecha, momento, nombre, kcal, proteinaG: p, carbosG: cb, grasasG: g,
  });
  const comidas: Comida[] = [
    c(hoy, 'desayuno', 'Avena con yogur griego', 350, 25, 45, 8),
    c(hoy, 'desayuno', 'Café negro', 5, 0, 0, 0),
    c(hoy, 'almuerzo', 'Pollo con arroz y ensalada', 620, 48, 70, 14),
    c(hoy, 'cena', 'Salmón con camote', 480, 36, 40, 18),
    c(hoy, 'snack', 'Plátano', 95, 1, 24, 0),
    c(hoy, 'snack', 'Barra de proteína', 300, 20, 30, 10),
  ];
  for (let d = 1; d <= 5; d++) {
    const f = sumarDias(hoy, -d);
    comidas.push(c(f, 'almuerzo', 'Pollo con arroz y ensalada', 620, 48, 70, 14), c(f, 'cena', 'Lentejas (1 plato)', 330, 18, 50, 4), c(f, 'desayuno', 'Huevos revueltos (2)', 180, 13, 1, 13));
  }
  const recuperacion: Recuperacion[] = Array.from({ length: 6 }, (_, i) => ({
    fecha: sumarDias(hoy, -(i + 1)),
    suenoH: [6.5, 7, 6, 7.5, 6.5, 7][i] ?? 7,
    pasos: [6200, 8400, 5100, 9000, 7300, 6800][i] ?? 7000,
    energia: [3, 4, 3, 4, 3, 4][i] ?? 3,
  }));
  const medidas: Medida[] = [
    { id: nuevoId(), fecha: sumarDias(hoy, -28), cinturaCm: 88, caderaCm: 99, pechoCm: 101, brazoCm: 35.5, musloCm: 58, cuelloCm: 39 },
    { id: nuevoId(), fecha: sumarDias(hoy, -14), cinturaCm: 86.5, caderaCm: 98, pechoCm: 100.5, brazoCm: 35.5, musloCm: 57.5, cuelloCm: 39 },
    { id: nuevoId(), fecha: sumarDias(hoy, -1), cinturaCm: 85, caderaCm: 97.5, pechoCm: 100, brazoCm: 36, musloCm: 57, cuelloCm: 39 },
  ];
  const sesiones: Sesion[] = [-7, -5, -4, -2].map((d) => ({
    id: nuevoId(), fecha: sumarDias(hoy, d), estado: 'hecha', plantillaId: d % 2 ? 'hyrox-carrera-estaciones' : 'hyrox-fuerza-intervalos',
    series: d % 2 ? [[true, true, true, true], [true, true, true], [true, true, true], [true, true, true]] : [[true, true, true, true], [true, true, true], [true, true, true, true], [true, true, true], [true, true, true]],
    cargas: d % 2 ? [null, null, 24, 20] : [d === -2 ? 80 : 77.5, 60, 90, null, 9],
  }));
  return { ...vacia(), perfil, pesos, comidas, agua: [{ fecha: hoy, vasos: 4 }], recuperacion, medidas, sesiones };
}

export function crearRepositorioLocal(almacen: Almacen, opciones: { semilla?: Db } = {}): Repositorio {
  let cache: Db | null = null;

  const cargar = async (): Promise<Db> => {
    if (cache) return cache;
    const crudo = await almacen.leer(CLAVE);
    cache = crudo ? { ...vacia(), ...(JSON.parse(crudo) as Partial<Db>) } : (opciones.semilla ?? vacia());
    return cache;
  };
  const guardar = async (db: Db) => {
    cache = db;
    await almacen.escribir(CLAVE, JSON.stringify(db));
  };
  const mutar = async <T>(f: (db: Db) => T): Promise<T> => {
    const db = structuredCloneSeguro(await cargar());
    const r = f(db);
    await guardar(db);
    return r;
  };
  const entre = (f: string, desde: string, hasta: string) => f >= desde && f <= hasta;

  return {
    obtenerPerfil: async () => (await cargar()).perfil,
    guardarPerfil: (perfil) => mutar((db) => void (db.perfil = perfil)),
    obtenerPreferencias: async () => (await cargar()).preferencias,
    guardarPreferencias: (p) => mutar((db) => void (db.preferencias = p)),

    listarPesos: async (desde) => (await cargar()).pesos.filter((p) => p.fecha >= desde).sort((a, b) => a.fecha.localeCompare(b.fecha)),
    guardarPeso: (fecha, pesoKg) =>
      mutar((db) => {
        const existente = db.pesos.find((p) => p.fecha === fecha);
        const reg = { id: existente?.id ?? nuevoId(), fecha, pesoKg };
        db.pesos = [...db.pesos.filter((p) => p.fecha !== fecha), reg];
        return reg;
      }),
    borrarPeso: (id) => mutar((db) => void (db.pesos = db.pesos.filter((p) => p.id !== id))),

    listarComidas: async (desde, hasta) => (await cargar()).comidas.filter((c) => entre(c.fecha, desde, hasta)),
    agregarComida: (nueva) =>
      mutar((db) => {
        const comida = { ...nueva, id: nuevoId() };
        db.comidas.push(comida);
        return comida;
      }),
    borrarComida: (id) => mutar((db) => void (db.comidas = db.comidas.filter((c) => c.id !== id))),

    obtenerAgua: async (fecha) => (await cargar()).agua.find((a) => a.fecha === fecha) ?? { fecha, vasos: 0 },
    guardarAgua: (agua) => mutar((db) => void (db.agua = [...db.agua.filter((a) => a.fecha !== agua.fecha), agua])),

    listarSesiones: async (desde, hasta) =>
      (await cargar()).sesiones.filter((s) => entre(s.fecha, desde, hasta)).sort((a, b) => b.fecha.localeCompare(a.fecha)),
    guardarSesion: (s) =>
      mutar((db) => {
        const existente = db.sesiones.find((x) => x.fecha === s.fecha);
        const sesion = { ...s, id: existente?.id ?? nuevoId() };
        db.sesiones = [...db.sesiones.filter((x) => x.fecha !== s.fecha), sesion];
        return sesion;
      }),

    listarRecuperacion: async (desde, hasta) => (await cargar()).recuperacion.filter((r) => entre(r.fecha, desde, hasta)),
    guardarRecuperacion: (r) => mutar((db) => void (db.recuperacion = [...db.recuperacion.filter((x) => x.fecha !== r.fecha), r])),

    obtenerMejorasHechas: async (fecha) => (await cargar()).mejoras[fecha] ?? [false, false, false],
    guardarMejorasHechas: (fecha, hechas) => mutar((db) => void (db.mejoras[fecha] = hechas)),

    listarAgua: async (desde, hasta) => (await cargar()).agua.filter((a) => entre(a.fecha, desde, hasta)),

    listarAlimentosPropios: async () => [...((await cargar()).alimentos ?? [])].sort((a, b) => a.nombre.localeCompare(b.nombre)),
    guardarAlimentoPropio: async (a) => {
      let guardado!: AlimentoPropio;
      await mutar((db) => {
        const lista = db.alimentos ?? [];
        const previo = a.codigo ? lista.find((x) => x.codigo === a.codigo) : undefined;
        guardado = { ...a, id: previo?.id ?? nuevoId() };
        db.alimentos = [...lista.filter((x) => x.id !== guardado.id), guardado];
      });
      return guardado;
    },
    borrarAlimentoPropio: (id) => mutar((db) => void (db.alimentos = (db.alimentos ?? []).filter((x) => x.id !== id))),
    listarMedidas: async () => [...(await cargar()).medidas].sort((a, b) => a.fecha.localeCompare(b.fecha)),
    guardarMedida: (fecha, v) =>
      mutar((db) => {
        const existente = db.medidas.find((m) => m.fecha === fecha);
        const m: Medida = { id: existente?.id ?? nuevoId(), fecha, ...v, grasaBasculaPct: v.grasaBasculaPct ?? existente?.grasaBasculaPct ?? null };
        db.medidas = [...db.medidas.filter((x) => x.fecha !== fecha), m];
        return m;
      }),
    borrarMedida: (id) => mutar((db) => void (db.medidas = db.medidas.filter((m) => m.id !== id))),

    listarFotos: async () => [...(await cargar()).fotos].sort((a, b) => b.fecha.localeCompare(a.fecha)),
    subirFoto: (fecha, archivo) =>
      mutar((db) => {
        const f = { id: nuevoId(), fecha, url: archivo.vistaPrevia };
        db.fotos.push(f);
        return f;
      }),
    borrarFoto: (id) => mutar((db) => void (db.fotos = db.fotos.filter((f) => f.id !== id))),

    obtenerPlan: async (semana) => (await cargar()).planes[semana] ?? null,
    guardarPlan: (semana, p) => mutar((db) => void (db.planes[semana] = p)),

    borrarCuenta: async () => {
      await guardar(vacia());
    },

    listarMensajes: async (limite) => (await cargar()).mensajes.slice(-limite),
    agregarMensaje: (m) =>
      mutar((db) => {
        const msg: Mensaje = { ...m, id: nuevoId(), creadoEn: new Date().toISOString() };
        db.mensajes.push(msg);
        return msg;
      }),
  };
}

function structuredCloneSeguro<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}
