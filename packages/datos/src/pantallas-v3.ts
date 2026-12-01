import { useMemo, useState } from 'react';
import {
  aplicarCuestionario,
  calcularPlan,
  faltanParaComposicion,
  serieComposicion,
  consejosPara,
  generarPlanSemanal,
  inicioSemana,
  PASOS,
  planPorId,
  PREFERENCIAS_INICIALES,
  programaPorId,
  RECETAS,
  recetaPermitida,
  recetasPermitidas,
  recomendarPlanes,
  recomendarProgramas,
  repartirDias,
  semanaDelPrograma,
  sumarComidas,
  sumarDias,
  validarPerfil,
  type Momento,
  type PlanAlimentacionId,
  type Preferencias,
  type RespuestasCuestionario,
} from '@nutri/core';
import { cargarResumen, PERFIL_INICIAL } from './contexto';
import { tendenciaSemanal } from './pantallas';
import { useAccion, useApp, useRecurso } from './react';

/* ───────────────────────────── Cuestionario ───────────────────────────── */

/** Paso 0 = datos personales; 1…4 = PASOS; 5 = resultado. */
export const TOTAL_PASOS = PASOS.length + 2;

export function useCuestionario() {
  const { repo, hoy } = useApp();
  const accion = useAccion();
  const [paso, setPaso] = useState(0);
  const [resp, setResp] = useState<RespuestasCuestionario | null>(null);
  const [planElegido, setPlanElegido] = useState<PlanAlimentacionId | null>(null);
  const [programaElegido, setProgramaElegido] = useState<string | null | undefined>(undefined);
  const [listo, setListo] = useState(false);

  const r = useRecurso(async () => {
    const [perfil, pref] = await Promise.all([repo.obtenerPerfil(), repo.obtenerPreferencias()]);
    const p = perfil ?? PERFIL_INICIAL;
    setResp({
      preferencias: pref ?? PREFERENCIAS_INICIALES,
      deporte: p.deporte,
      plazoMeses: p.plazoMeses,
      dias: p.diasSemana.filter(Boolean).length,
      datos: { pesoKg: p.pesoKg, alturaCm: p.alturaCm, edad: p.edad, sexo: p.sexo },
    });
    return { perfil, pref };
  }, [repo]);

  const valor = (id: string): unknown => {
    if (!resp) return undefined;
    if (id === 'deporte') return resp.deporte;
    if (id === 'plazoMeses') return resp.plazoMeses;
    if (id === 'dias') return resp.dias;
    return resp.preferencias[id as keyof Preferencias];
  };

  const responder = (id: string, v: string | number, multiple = false) => {
    setResp((x) => {
      if (!x) return x;
      if (id === 'deporte') return { ...x, deporte: v as RespuestasCuestionario['deporte'] };
      if (id === 'plazoMeses') return { ...x, plazoMeses: v as 3 | 6 };
      if (id === 'dias') return { ...x, dias: Number(v) };
      const k = id as keyof Preferencias;
      if (multiple) {
        const actual = (x.preferencias[k] as string[]) ?? [];
        const nuevo = actual.includes(String(v)) ? actual.filter((y) => y !== v) : [...actual, String(v)];
        return { ...x, preferencias: { ...x.preferencias, [k]: nuevo } };
      }
      return { ...x, preferencias: { ...x.preferencias, [k]: v } };
    });
    setPlanElegido(null);
    setProgramaElegido(undefined);
  };

  const cambiarDato = (parcial: Partial<RespuestasCuestionario['datos']>) => setResp((x) => (x ? { ...x, datos: { ...x.datos, ...parcial } } : x));

  const errores = resp ? validarPerfil(resp.datos) : {};
  const planes = useMemo(() => (resp ? recomendarPlanes(resp.preferencias, { deporte: resp.deporte, edad: resp.datos.edad }) : []), [resp]);
  const programas = useMemo(() => (resp ? recomendarProgramas({ deporte: resp.deporte, diasSemana: repartirDias(resp.dias) }, resp.preferencias) : []), [resp]);
  const planId = planElegido ?? planes[0]?.item.id ?? 'flexible';
  const programaId = programaElegido === undefined ? (programas[0]?.item.id ?? null) : programaElegido;
  const vista = resp ? aplicarCuestionario(resp, planId, programaId, hoy) : null;
  const metas = vista ? calcularPlan(vista.perfil, planId, vista.preferencias.ajuste ?? null) : null;

  const guardar = async () => {
    if (!vista || Object.keys(errores).length) return false;
    const ok = await accion.ejecutar(async () => {
      await repo.guardarPerfil(vista.perfil);
      await repo.guardarPreferencias(vista.preferencias);
      if (!r.datos?.perfil || r.datos.perfil.pesoKg !== vista.perfil.pesoKg) await repo.guardarPeso(hoy, vista.perfil.pesoKg);
      const m = calcularPlan(vista.perfil, planId, vista.preferencias.ajuste ?? null);
      const tipo = planPorId(planId);
      const plan = generarPlanSemanal({ kcal: m.kcalObjetivo, proteinaG: m.proteinaG }, { recetas: recetasPermitidas(vista.preferencias), comidasDia: vista.preferencias.comidasDia, preferencia: tipo.preferencia });
      await repo.guardarPlan(inicioSemana(hoy), { plan, comprados: [] });
    });
    if (ok) setListo(true);
    return ok;
  };

  return {
    estado: r.estado,
    error: r.error,
    recargar: r.recargar,
    paso,
    pasos: PASOS,
    total: TOTAL_PASOS,
    siguiente: () => setPaso((p) => Math.min(TOTAL_PASOS - 1, p + 1)),
    anterior: () => setPaso((p) => Math.max(0, p - 1)),
    resp,
    valor,
    responder,
    cambiarDato,
    errores,
    planes,
    programas,
    planId,
    programaId,
    elegirPlan: setPlanElegido,
    elegirPrograma: (id: string | null) => setProgramaElegido(id),
    metas,
    guardar,
    guardando: accion.ocupado,
    listo,
    errorAccion: accion.error,
    limpiarError: accion.limpiarError,
  };
}

/* ───────────────────────────── Recetas ───────────────────────────── */

export function useRecetas() {
  const { repo } = useApp();
  const r = useRecurso(() => repo.obtenerPreferencias(), [repo]);
  const [momento, setMomento] = useState<Momento | null>(null);
  const [texto, setTexto] = useState('');
  const [soloCompatibles, setSoloCompatibles] = useState(true);
  const [soloRapidas, setSoloRapidas] = useState(false);
  const [abierta, setAbierta] = useState<string | null>(null);
  const pref = r.datos ?? null;
  const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  const lista = RECETAS.filter((x) => !momento || x.momento === momento)
    .filter((x) => !texto.trim() || norm(x.nombre + ' ' + x.ingredientes.map((i) => i.nombre).join(' ')).includes(norm(texto.trim())))
    .filter((x) => !soloCompatibles || !pref || recetaPermitida(x, pref.dieta, pref.restricciones))
    .filter((x) => !soloRapidas || x.minutos <= 15);

  return {
    estado: r.estado,
    error: r.error,
    recargar: r.recargar,
    lista,
    total: RECETAS.length,
    tienePreferencias: !!pref,
    momento,
    setMomento,
    texto,
    setTexto,
    soloCompatibles,
    setSoloCompatibles,
    soloRapidas,
    setSoloRapidas,
    abierta: abierta ? (RECETAS.find((x) => x.id === abierta) ?? null) : null,
    abrir: setAbierta,
  };
}

/* ───────────────────────────── Programas ───────────────────────────── */

export function useProgramas() {
  const { repo, hoy } = useApp();
  const accion = useAccion();
  const r = useRecurso(async () => {
    const [perfil, pref] = await Promise.all([repo.obtenerPerfil(), repo.obtenerPreferencias()]);
    return { perfil, pref };
  }, [repo]);
  const d = r.datos;
  const pref = d?.pref ?? null;
  const recomendaciones = d?.perfil ? recomendarProgramas(d.perfil, pref ?? PREFERENCIAS_INICIALES) : [];
  const actual = pref?.programa ? (programaPorId(pref.programa) ?? null) : null;

  const elegir = (id: string | null) => {
    const nuevo: Preferencias = { ...(pref ?? PREFERENCIAS_INICIALES), programa: id, programaInicio: id ? hoy : null };
    const previo = d;
    r.actualizar((x) => ({ ...x, pref: nuevo }));
    void accion.ejecutar(() => repo.guardarPreferencias(nuevo), () => previo && r.actualizar(() => previo));
  };

  return {
    estado: r.estado,
    error: r.error,
    recargar: r.recargar,
    sinPerfil: r.estado === 'listo' && !d?.perfil,
    sinCuestionario: r.estado === 'listo' && !pref,
    recomendaciones,
    actual,
    semana: actual ? semanaDelPrograma(pref?.programaInicio ?? null, hoy, actual.semanas) : null,
    elegir,
    errorAccion: accion.error,
    limpiarError: accion.limpiarError,
  };
}

/* ───────────────────────────── Consejos ───────────────────────────── */

export function useConsejos() {
  const { repo, hoy } = useApp();
  const r = useRecurso(async () => {
    const [perfil, pref] = await Promise.all([repo.obtenerPerfil(), repo.obtenerPreferencias()]);
    const resumen = perfil ? await cargarResumen(repo, perfil, hoy) : null;
    return consejosPara(resumen, pref);
  }, [repo, hoy]);
  return { estado: r.estado, error: r.error, recargar: r.recargar, consejos: r.datos ?? [] };
}

/* ───────────────────────────── Evolución ───────────────────────────── */

export interface Punto {
  fecha: string;
  valor: number;
}

export function useEvolucion() {
  const { repo, hoy } = useApp();
  const r = useRecurso(async () => {
    const desde14 = sumarDias(hoy, -13);
    const [perfil, pref, pesos, medidas, comidas, sesiones, recuperacion] = await Promise.all([
      repo.obtenerPerfil(), repo.obtenerPreferencias(), repo.listarPesos(sumarDias(hoy, -7 * 16)), repo.listarMedidas(),
      repo.listarComidas(desde14, hoy), repo.listarSesiones(sumarDias(inicioSemana(hoy), -7 * 7), hoy), repo.listarRecuperacion(desde14, hoy),
    ]);
    const plan = perfil ? calcularPlan(perfil, pref?.planAlimentacion, pref?.ajuste ?? null) : null;
    const dias = Array.from({ length: 14 }, (_, k) => sumarDias(desde14, k));
    const porDia = dias.map((f) => ({ fecha: f, tot: sumarComidas(comidas.filter((c) => c.fecha === f)) }));
    const semanas = Array.from({ length: 8 }, (_, k) => sumarDias(inicioSemana(hoy), -7 * (7 - k)));
    return {
      peso: tendenciaSemanal(pesos).map((x) => ({ fecha: x.semana, valor: x.pesoKg })),
      cintura: medidas.filter((m) => m.cinturaCm !== null).map((m) => ({ fecha: m.fecha, valor: m.cinturaCm! })),
      bascula: medidas.filter((m) => m.grasaBasculaPct != null).sort((a, b) => a.fecha.localeCompare(b.fecha)).map((m) => ({ fecha: m.fecha, valor: m.grasaBasculaPct! })),
      composicion: perfil ? serieComposicion({ sexo: perfil.sexo, alturaCm: perfil.alturaCm, medidas, pesos }) : [],
      faltanComposicion: perfil ? faltanParaComposicion(perfil.sexo, [...medidas].sort((a, b) => a.fecha.localeCompare(b.fecha)).at(-1) ?? null) : [],
      kcal: porDia.map((x) => ({ fecha: x.fecha, valor: x.tot.kcal })),
      proteina: porDia.map((x) => ({ fecha: x.fecha, valor: Math.round(x.tot.proteinaG) })),
      entrenos: semanas.map((s) => ({ fecha: s, valor: sesiones.filter((x) => x.estado === 'hecha' && x.fecha >= s && x.fecha <= sumarDias(s, 6)).length })),
      sueno: dias.map((f) => ({ fecha: f, valor: recuperacion.find((x) => x.fecha === f)?.suenoH ?? 0 })),
      metaKcal: plan?.kcalObjetivo ?? null,
      metaProteina: plan?.proteinaG ?? null,
      metaEntrenos: perfil ? perfil.diasSemana.filter(Boolean).length : null,
    };
  }, [repo, hoy]);
  return { estado: r.estado, error: r.error, recargar: r.recargar, datos: r.datos ?? null };
}
