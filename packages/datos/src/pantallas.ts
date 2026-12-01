import { useMemo, useState } from 'react';
import {
  calcularPlan,
  calcularPreparacion,
  diaDelMes,
  diasDeLaSemana,
  inicioSemana,
  INICIALES_SEMANA,
  NOMBRES_SEMANA,
  plantillaDelDia,
  plantillaPorId,
  PLANTILLAS,
  porcentaje,
  seriesVacias,
  sumarComidas,
  sumarDias,
  validarPerfil,
  mejorasDelDia,
  calcularMarcas,
  esNuevaMarca,
  planPorId,
  programaPorId,
  semanaDelPrograma,
  type Comida,
  type EstadoSesion,
  type Intencion,
  type Mensaje,
  type Momento,
  type NuevaComida,
  type Perfil,
  type Plantilla,
  type Recuperacion,
  type SemanaBool,
  type Sesion,
} from '@nutri/core';
import { cargarResumen, PERFIL_INICIAL } from './contexto';
import { useAccion, useApp, useRecurso } from './react';
import { mensajeDeError } from './repositorio';

// "Controladores" de pantalla: toda la lógica de cada pantalla vive acá y la
// comparten web y móvil. Las vistas solo dibujan lo que devuelven estos hooks.

/* ───────────────────────────── Hoy ───────────────────────────── */

export function useHoy() {
  const { repo, hoy } = useApp();
  const accion = useAccion();
  const r = useRecurso(async () => {
    const [perfil, pref] = await Promise.all([repo.obtenerPerfil(), repo.obtenerPreferencias()]);
    const [comidas, sesiones, recs, hechas] = await Promise.all([
      repo.listarComidas(hoy, hoy),
      repo.listarSesiones(sumarDias(hoy, -28), hoy),
      repo.listarRecuperacion(sumarDias(hoy, -28), hoy),
      repo.obtenerMejorasHechas(hoy),
    ]);
    const resumen = perfil ? await cargarResumen(repo, perfil, hoy) : null;
    return {
      perfil,
      pref,
      resumen,
      comidas,
      sesion: sesiones.find((x) => x.fecha === hoy) ?? null,
      sesiones28: sesiones.filter((x) => x.fecha < hoy),
      recuperacion: recs.find((x) => x.fecha === hoy) ?? ({ fecha: hoy, suenoH: null, pasos: null, energia: null } as Recuperacion),
      recHistorial: recs.filter((x) => x.fecha < hoy),
      hechas,
    };
  }, [repo, hoy]);

  const d = r.datos;
  const vm = useMemo(() => {
    if (!d?.perfil) return null;
    const plan = calcularPlan(d.perfil, d.pref?.planAlimentacion, d.pref?.ajuste ?? null);
    const tot = sumarComidas(d.comidas);
    const plantilla = plantillaDelDia(d.perfil.deporte, d.perfil.diasSemana, hoy, d.pref?.programa) ?? (d.sesion ? (plantillaPorId(d.sesion.plantillaId) ?? null) : null);
    return {
      plan,
      totales: tot,
      kcalRestantes: Math.max(0, plan.kcalObjetivo - tot.kcal),
      kcalPasadas: Math.max(0, tot.kcal - plan.kcalObjetivo),
      pctKcal: porcentaje(tot.kcal, plan.kcalObjetivo),
      macros: [
        { id: 'proteina', nombre: 'Proteína', valor: Math.round(tot.proteinaG), meta: plan.proteinaG, pct: porcentaje(tot.proteinaG, plan.proteinaG) },
        { id: 'carbos', nombre: 'Carbos', valor: Math.round(tot.carbosG), meta: plan.carbosG, pct: porcentaje(tot.carbosG, plan.carbosG) },
        { id: 'grasas', nombre: 'Grasas', valor: Math.round(tot.grasasG), meta: plan.grasasG, pct: porcentaje(tot.grasasG, plan.grasasG) },
      ],
      sinComidas: d.comidas.length === 0,
      plantilla,
      estadoSesion: d.sesion?.estado ?? ('pendiente' as EstadoSesion),
      mejoras: d.resumen ? mejorasDelDia(d.resumen).map((m, i) => ({ ...m, hecha: d.hechas[i] ?? false })) : [],
      recuperacion: d.recuperacion,
      planAlimentacion: planPorId(d.pref?.planAlimentacion ?? 'flexible').nombre,
      sinCuestionario: !d.pref,
      preparacion: calcularPreparacion({ hoy, recuperacion: [...d.recHistorial, d.recuperacion], sesiones: d.sesiones28 }),
    };
  }, [d, hoy]);

  const cambiarEstado = (estado: EstadoSesion) => {
    if (!d?.perfil || !vm) return;
    const previa = d.sesion;
    const plantilla = vm.plantilla ?? PLANTILLAS.find((p) => p.deporte === d.perfil!.deporte)!;
    const nueva: Omit<Sesion, 'id'> = {
      fecha: hoy,
      estado,
      plantillaId: previa?.plantillaId ?? plantilla.id,
      series: previa?.series ?? seriesVacias(plantilla),
      cargas: previa?.cargas ?? [],
    };
    r.actualizar((x) => ({ ...x, sesion: { id: previa?.id ?? 'tmp', ...nueva } }));
    void accion.ejecutar(
      async () => {
        const guardada = await repo.guardarSesion(nueva);
        r.actualizar((x) => ({ ...x, sesion: guardada }));
      },
      () => r.actualizar((x) => ({ ...x, sesion: previa })),
    );
  };

  const alternarMejora = (i: number) => {
    if (!d) return;
    const previas = d.hechas;
    const nuevas = [0, 1, 2].map((k) => (k === i ? !previas[k] : (previas[k] ?? false)));
    r.actualizar((x) => ({ ...x, hechas: nuevas }));
    void accion.ejecutar(() => repo.guardarMejorasHechas(hoy, nuevas), () => r.actualizar((x) => ({ ...x, hechas: previas })));
  };

  const guardarRecuperacion = (parcial: Partial<Omit<Recuperacion, 'fecha'>>) => {
    if (!d) return;
    const previa = d.recuperacion;
    const nueva = { ...previa, ...parcial, fecha: hoy };
    r.actualizar((x) => ({ ...x, recuperacion: nueva }));
    void accion.ejecutar(() => repo.guardarRecuperacion(nueva), () => r.actualizar((x) => ({ ...x, recuperacion: previa })));
  };

  return {
    estado: r.estado,
    error: r.error,
    recargar: r.recargar,
    sinPerfil: r.estado === 'listo' && !d?.perfil,
    vm,
    errorAccion: accion.error,
    limpiarError: accion.limpiarError,
    cambiarEstado,
    alternarMejora,
    guardarRecuperacion,
  };
}

/* ───────────────────────────── Mi objetivo ───────────────────────────── */

export interface PuntoTendencia {
  semana: string;
  pesoKg: number;
}

export function tendenciaSemanal(pesos: { fecha: string; pesoKg: number }[]): PuntoTendencia[] {
  const grupos = new Map<string, number[]>();
  for (const p of pesos) {
    const s = inicioSemana(p.fecha);
    grupos.set(s, [...(grupos.get(s) ?? []), p.pesoKg]);
  }
  return [...grupos.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([semana, xs]) => ({ semana, pesoKg: Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 }));
}

export function useObjetivo() {
  const { repo, hoy } = useApp();
  const accion = useAccion();
  const [borrador, setBorrador] = useState<Perfil | null>(null);
  const [guardadoEn, setGuardadoEn] = useState<number | null>(null);
  const r = useRecurso(async () => {
    const [perfil, pesos, pref] = await Promise.all([repo.obtenerPerfil(), repo.listarPesos(sumarDias(hoy, -7 * 16)), repo.obtenerPreferencias()]);
    setBorrador(perfil ?? PERFIL_INICIAL);
    return { perfil, pesos, pref };
  }, [repo, hoy]);

  const actual = borrador ?? r.datos?.perfil ?? PERFIL_INICIAL;
  const planId = r.datos?.pref?.planAlimentacion ?? 'flexible';
  const ajuste = r.datos?.pref?.ajuste ?? null;
  const plan = useMemo(() => calcularPlan(actual, planId, ajuste), [actual, planId, ajuste]);
  const errores = useMemo(() => validarPerfil(actual), [actual]);
  const guardado = r.datos?.perfil ?? null;
  const sucio = !guardado || JSON.stringify(guardado) !== JSON.stringify(actual);

  const cambiar = (parcial: Partial<Perfil>) => {
    setGuardadoEn(null);
    setBorrador((b) => ({ ...(b ?? PERFIL_INICIAL), ...parcial }));
  };

  const guardar = async () => {
    if (Object.keys(errores).length) return false;
    const pesoCambio = !guardado || guardado.pesoKg !== actual.pesoKg;
    const ok = await accion.ejecutar(async () => {
      await repo.guardarPerfil(actual);
      let pesos = r.datos?.pesos ?? [];
      if (pesoCambio) {
        const reg = await repo.guardarPeso(hoy, actual.pesoKg);
        pesos = [...pesos.filter((p) => p.fecha !== hoy), reg].sort((a, b) => a.fecha.localeCompare(b.fecha));
      }
      r.actualizar((x) => ({ ...x, perfil: actual, pesos }));
    });
    if (ok) setGuardadoEn(Date.now());
    return ok;
  };

  const borrarPeso = (id: string) => {
    const previos = r.datos?.pesos ?? [];
    r.actualizar((x) => ({ ...x, pesos: x.pesos.filter((p) => p.id !== id) }));
    void accion.ejecutar(() => repo.borrarPeso(id), () => r.actualizar((x) => ({ ...x, pesos: previos })));
  };

  return {
    estado: r.estado,
    error: r.error,
    recargar: r.recargar,
    esNuevo: r.estado === 'listo' && !guardado,
    perfil: actual,
    plan,
    planAlimentacion: planPorId(planId),
    tieneCuestionario: !!r.datos?.pref,
    errores,
    sucio,
    guardando: accion.ocupado,
    guardadoRecien: guardadoEn !== null,
    errorAccion: accion.error,
    limpiarError: accion.limpiarError,
    pesos: r.datos?.pesos ?? [],
    tendencia: tendenciaSemanal(r.datos?.pesos ?? []),
    cambiar,
    guardar,
    borrarPeso,
  };
}

/* ───────────────────────────── Entrenar ───────────────────────────── */

export function useEntrenar() {
  const { repo, hoy } = useApp();
  const accion = useAccion();
  const [plantillaElegida, setPlantillaElegida] = useState<string | null>(null);
  const [abierto, setAbierto] = useState<number>(-1);
  const r = useRecurso(async () => {
    const [perfil, sesiones, pref, recs] = await Promise.all([repo.obtenerPerfil(), repo.listarSesiones(sumarDias(hoy, -28), hoy), repo.obtenerPreferencias(), repo.listarRecuperacion(sumarDias(hoy, -28), hoy)]);
    return { perfil, sesiones, pref, recs };
  }, [repo, hoy]);

  const d = r.datos;
  const sesionHoy = d?.sesiones.find((s) => s.fecha === hoy) ?? null;
  const perfil = d?.perfil ?? null;
  const plantilla: Plantilla | null = perfil
    ? (plantillaPorId(sesionHoy?.plantillaId ?? '') ?? plantillaPorId(plantillaElegida ?? '') ?? plantillaDelDia(perfil.deporte, perfil.diasSemana, hoy, d?.pref?.programa))
    : null;
  const series = sesionHoy?.series.length ? sesionHoy.series : plantilla ? seriesVacias(plantilla) : [];
  const cargas: (number | null)[] = plantilla ? plantilla.ejercicios.map((_, i) => sesionHoy?.cargas?.[i] ?? null) : [];
  const previas = (d?.sesiones ?? []).filter((s) => s.fecha < hoy);
  const hechas = series.flat().filter(Boolean).length;
  const total = series.flat().length;

  const semana = perfil
    ? diasDeLaSemana(hoy).map((fecha, i) => ({
        fecha,
        inicial: INICIALES_SEMANA[i] ?? '',
        nombre: NOMBRES_SEMANA[i] ?? '',
        dia: diaDelMes(fecha),
        planificado: perfil.diasSemana[i] ?? false,
        hecho: d?.sesiones.some((s) => s.fecha === fecha && s.estado === 'hecha') ?? false,
        esHoy: fecha === hoy,
      }))
    : [];

  const guardarSesion = (nueva: Omit<Sesion, 'id'>) => {
    const previas = d?.sesiones ?? [];
    r.actualizar((x) => ({ ...x, sesiones: [{ id: sesionHoy?.id ?? 'tmp', ...nueva }, ...x.sesiones.filter((s) => s.fecha !== hoy)] }));
    void accion.ejecutar(
      async () => {
        const g = await repo.guardarSesion(nueva);
        r.actualizar((x) => ({ ...x, sesiones: [g, ...x.sesiones.filter((s) => s.fecha !== hoy)] }));
      },
      () => r.actualizar((x) => ({ ...x, sesiones: previas })),
    );
  };

  const alternarSerie = (ej: number, serie: number) => {
    if (!plantilla) return;
    const nuevas = series.map((fila, i) => fila.map((v, j) => (i === ej && j === serie ? !v : v)));
    const todas = nuevas.flat().every(Boolean);
    const estadoPrevio = sesionHoy?.estado ?? 'pendiente';
    const estado: EstadoSesion = todas ? 'hecha' : estadoPrevio === 'hecha' ? 'pendiente' : estadoPrevio === 'descanso' ? 'pendiente' : estadoPrevio;
    guardarSesion({ fecha: hoy, estado, plantillaId: plantilla.id, series: nuevas, cargas });
  };

  /** Carga usada en un ejercicio (kg). `null` la borra. */
  const cambiarCarga = (ej: number, kg: number | null) => {
    if (!plantilla) return;
    if (kg !== null && (!Number.isFinite(kg) || kg < 0 || kg > 500)) return;
    const nuevas = cargas.map((c, i) => (i === ej ? kg : c));
    guardarSesion({ fecha: hoy, estado: sesionHoy?.estado ?? 'pendiente', plantillaId: plantilla.id, series, cargas: nuevas });
  };

  const alternarDia = (i: number) => {
    if (!perfil) return;
    const dias = perfil.diasSemana.map((v, k) => (k === i ? !v : v)) as SemanaBool;
    const nuevo = { ...perfil, diasSemana: dias };
    r.actualizar((x) => ({ ...x, perfil: nuevo }));
    void accion.ejecutar(() => repo.guardarPerfil(nuevo), () => r.actualizar((x) => ({ ...x, perfil })));
  };

  const entrenarIgual = () => {
    if (!perfil) return;
    const prog = d?.pref?.programa ? programaPorId(d.pref.programa) : undefined;
    setPlantillaElegida(prog?.sesiones[0] ?? PLANTILLAS.find((p) => p.deporte === perfil.deporte)?.id ?? null);
  };

  const historial = (d?.sesiones ?? [])
    .filter((s) => s.fecha !== hoy)
    .map((s) => {
      const p = plantillaPorId(s.plantillaId);
      return { id: s.id, fecha: s.fecha, estado: s.estado, nombre: p?.nombre ?? 'Sesión libre', hechas: s.series.flat().filter(Boolean).length, total: s.series.flat().length };
    });

  return {
    estado: r.estado,
    error: r.error,
    recargar: r.recargar,
    sinPerfil: r.estado === 'listo' && !perfil,
    preparacion: d ? calcularPreparacion({ hoy, recuperacion: d.recs, sesiones: d.sesiones.filter((x) => x.fecha < hoy) }) : null,
    esDescanso: r.estado === 'listo' && !!perfil && !plantilla,
    semana,
    diasPlanificados: perfil ? perfil.diasSemana.filter(Boolean).length : 0,
    plantilla,
    series,
    hechas,
    total,
    pct: porcentaje(hechas, total),
    completa: total > 0 && hechas === total,
    abierto,
    alternarAbierto: (i: number) => setAbierto((a) => (a === i ? -1 : i)),
    alternarSerie,
    alternarDia,
    entrenarIgual,
    historial,
    cargas,
    cambiarCarga,
    programa: d?.pref?.programa ? (programaPorId(d.pref.programa) ?? null) : null,
    semanaPrograma: (() => {
      const prog = d?.pref?.programa ? programaPorId(d.pref.programa) : undefined;
      return prog ? semanaDelPrograma(d?.pref?.programaInicio ?? null, hoy, prog.semanas) : null;
    })(),
    nuevaMarca: plantilla ? plantilla.ejercicios.map((ej, i) => (series[i]?.some(Boolean) ?? false) && esNuevaMarca(ej.nombre, cargas[i], previas)) : [],
    marcas: calcularMarcas(d?.sesiones ?? []),
    errorAccion: accion.error,
    limpiarError: accion.limpiarError,
  };
}

/* ───────────────────────────── Comidas ───────────────────────────── */

export const MOMENTOS: { id: Momento; nombre: string }[] = [
  { id: 'desayuno', nombre: 'Desayuno' },
  { id: 'almuerzo', nombre: 'Almuerzo' },
  { id: 'cena', nombre: 'Cena' },
  { id: 'snack', nombre: 'Snacks' },
];

export const VASOS_META = 8;

export interface BorradorComida {
  nombre: string;
  kcal: string;
  proteinaG: string;
  carbosG: string;
  grasasG: string;
}

export const BORRADOR_VACIO: BorradorComida = { nombre: '', kcal: '', proteinaG: '', carbosG: '', grasasG: '' };

export type ErroresComida = Partial<Record<keyof BorradorComida, string>>;

export function validarComida(b: BorradorComida): ErroresComida {
  const e: ErroresComida = {};
  if (!b.nombre.trim()) e.nombre = 'Escribe qué comiste.';
  else if (b.nombre.trim().length > 120) e.nombre = 'Usa hasta 120 caracteres.';
  const n = (v: string, max: number, campo: keyof BorradorComida, nombre: string, requerido: boolean) => {
    if (!v.trim()) {
      if (requerido) e[campo] = `Indica ${nombre}.`;
      return;
    }
    const x = Number(v.replace(',', '.'));
    if (!Number.isFinite(x) || x < 0 || x > max) e[campo] = `Usa un número entre 0 y ${max}.`;
  };
  n(b.kcal, 5000, 'kcal', 'las calorías', true);
  n(b.proteinaG, 500, 'proteinaG', 'la proteína', false);
  n(b.carbosG, 800, 'carbosG', 'los carbohidratos', false);
  n(b.grasasG, 400, 'grasasG', 'las grasas', false);
  return e;
}

export function useComidas() {
  const { repo, hoy } = useApp();
  const accion = useAccion();
  const r = useRecurso(async () => {
    const ayer = sumarDias(hoy, -1);
    const [perfil, comidas, agua, pref, deAyer] = await Promise.all([repo.obtenerPerfil(), repo.listarComidas(hoy, hoy), repo.obtenerAgua(hoy), repo.obtenerPreferencias(), repo.listarComidas(ayer, ayer)]);
    return { perfil, comidas, agua, pref, deAyer };
  }, [repo, hoy]);

  const d = r.datos;
  const plan = d?.perfil ? calcularPlan(d.perfil, d.pref?.planAlimentacion, d.pref?.ajuste ?? null) : null;
  const tot = sumarComidas(d?.comidas ?? []);
  const secciones = MOMENTOS.map((m) => {
    const items = (d?.comidas ?? []).filter((c) => c.momento === m.id);
    const ayer = (d?.deAyer ?? []).filter((c) => c.momento === m.id);
    return { ...m, items, kcal: items.reduce((a, c) => a + c.kcal, 0), ayer: { cantidad: ayer.length, kcal: ayer.reduce((a, c) => a + c.kcal, 0) } };
  });

  /** Copia a hoy las comidas de ayer de ese momento (p. ej. el mismo desayuno). */
  const copiarDeAyer = async (momento: Momento): Promise<boolean> => {
    const fuente = (d?.deAyer ?? []).filter((c) => c.momento === momento);
    if (!fuente.length) return false;
    return accion.ejecutar(async () => {
      const nuevas: Comida[] = [];
      for (const { id: _id, fecha: _f, ...c } of fuente) nuevas.push(await repo.agregarComida({ ...c, fecha: hoy }));
      r.actualizar((x) => ({ ...x, comidas: [...x.comidas, ...nuevas] }));
    });
  };

  const agregar = async (momento: Momento, b: BorradorComida): Promise<boolean> => {
    const num = (v: string) => (v.trim() ? Math.round(Number(v.replace(',', '.')) * 10) / 10 : 0);
    const nueva: NuevaComida = { fecha: hoy, momento, nombre: b.nombre.trim(), kcal: Math.round(num(b.kcal)), proteinaG: num(b.proteinaG), carbosG: num(b.carbosG), grasasG: num(b.grasasG) };
    return accion.ejecutar(async () => {
      const c = await repo.agregarComida(nueva);
      r.actualizar((x) => ({ ...x, comidas: [...x.comidas, c] }));
    });
  };

  const borrar = (id: string) => {
    const previas = d?.comidas ?? [];
    r.actualizar((x) => ({ ...x, comidas: x.comidas.filter((c) => c.id !== id) }));
    void accion.ejecutar(() => repo.borrarComida(id), () => r.actualizar((x) => ({ ...x, comidas: previas })));
  };

  const cambiarAgua = (delta: number) => {
    if (!d) return;
    const previa = d.agua;
    const nueva = { fecha: hoy, vasos: Math.max(0, Math.min(20, previa.vasos + delta)) };
    r.actualizar((x) => ({ ...x, agua: nueva }));
    void accion.ejecutar(() => repo.guardarAgua(nueva), () => r.actualizar((x) => ({ ...x, agua: previa })));
  };

  return {
    estado: r.estado,
    error: r.error,
    recargar: r.recargar,
    secciones,
    diaVacio: r.estado === 'listo' && (d?.comidas.length ?? 0) === 0,
    totalKcal: tot.kcal,
    metaKcal: plan?.kcalObjetivo ?? null,
    totalProteina: Math.round(tot.proteinaG),
    metaProteina: plan?.proteinaG ?? null,
    pctProteina: plan ? porcentaje(tot.proteinaG, plan.proteinaG) : 0,
    vasos: d?.agua.vasos ?? 0,
    agregar,
    borrar,
    copiarDeAyer,
    cambiarAgua,
    guardando: accion.ocupado,
    errorAccion: accion.error,
    limpiarError: accion.limpiarError,
  };
}

/* ───────────────────────────── Asistente ───────────────────────────── */

export function useAsistente() {
  const { repo, asistente, hoy } = useApp();
  const [escribiendo, setEscribiendo] = useState(false);
  const [fallo, setFallo] = useState<{ texto: string; intencion?: Intencion; error: string } | null>(null);
  const r = useRecurso(async () => {
    const [mensajes, perfil] = await Promise.all([repo.listarMensajes(50), repo.obtenerPerfil()]);
    return { mensajes, perfil };
  }, [repo]);

  const responder = async (texto: string, intencion?: Intencion) => {
    setEscribiendo(true);
    setFallo(null);
    try {
      const perfil = r.datos?.perfil;
      const respuesta = perfil
        ? await asistente.preguntar({
            texto,
            intencion,
            resumen: await cargarResumen(repo, perfil, hoy),
            historial: (r.datos?.mensajes ?? []).slice(-10).map((m) => ({ rol: m.rol, texto: m.texto })),
          })
        : 'Primero define tu objetivo en la pestaña Objetivo: con tu peso, altura y días de entreno te puedo responder con números reales.';
      const m = await repo.agregarMensaje({ rol: 'asistente', texto: respuesta });
      r.actualizar((x) => ({ ...x, mensajes: [...x.mensajes, m] }));
    } catch (e) {
      setFallo({ texto, intencion, error: mensajeDeError(e) });
    } finally {
      setEscribiendo(false);
    }
  };

  const enviar = async (texto: string, intencion?: Intencion) => {
    const limpio = texto.trim();
    if (!limpio || escribiendo) return;
    try {
      const m = await repo.agregarMensaje({ rol: 'usuario', texto: limpio });
      r.actualizar((x) => ({ ...x, mensajes: [...x.mensajes, m] }));
    } catch (e) {
      setFallo({ texto: limpio, intencion, error: mensajeDeError(e) });
      return;
    }
    await responder(limpio, intencion);
  };

  const mensajes: Mensaje[] = r.datos?.mensajes ?? [];
  const saludo = !r.datos?.perfil
    ? 'Hola. Define tu objetivo y empieza a registrar comidas y entrenos: con 3 días de datos te armo el primer reporte.'
    : 'Hola. Puedo revisar tus comidas y entrenos, armar un reporte o explicarte qué significa tu progreso.';

  return {
    estado: r.estado,
    error: r.error,
    recargar: r.recargar,
    mensajes,
    saludo,
    escribiendo,
    fallo,
    enviar,
    reintentar: () => (fallo ? responder(fallo.texto, fallo.intencion) : Promise.resolve()),
  };
}

export type { Comida };
