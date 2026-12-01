import { useMemo, useState } from 'react';
import {
  calcularPlan,
  cambiosMedidas,
  CAMPOS_MEDIDA,
  generarPlanSemanal,
  indiceSemana,
  inicioSemana,
  listaDeCompras,
  MOMENTOS_ORDEN,
  recetaPorId,
  RECETAS,
  sumarDias,
  totalesDelDia,
  validarMedida,
  PLANES_ALIMENTACION,
  planPorId,
  PREFERENCIAS_INICIALES,
  recetasPermitidas,
  type CampoMedida,
  type PlanAlimentacionId,
  type Momento,
  type PlanSemanal,
} from '@nutri/core';
import { useAccion, useApp, useRecurso } from './react';
import type { ArchivoFoto, PlanGuardado } from './repositorio';

/* ───────────────────────────── Progreso ───────────────────────────── */

export type BorradorMedida = Partial<Record<CampoMedida, string>>;

export function useProgreso() {
  const { repo, hoy } = useApp();
  const accion = useAccion();
  const r = useRecurso(async () => {
    const [medidas, fotos] = await Promise.all([repo.listarMedidas(), repo.listarFotos()]);
    return { medidas, fotos };
  }, [repo]);

  const guardarMedida = async (b: BorradorMedida): Promise<boolean> => {
    const v = validarMedida(b);
    if (v.vacia || Object.keys(v.errores).length) return false;
    const valores = Object.fromEntries(
      CAMPOS_MEDIDA.map((c) => {
        const t = (b[c.k] ?? '').trim();
        return [c.k, t ? Math.round(Number(t.replace(',', '.')) * 10) / 10 : null];
      }),
    ) as Record<CampoMedida, number | null>;
    return accion.ejecutar(async () => {
      const m = await repo.guardarMedida(hoy, valores);
      r.actualizar((x) => ({ ...x, medidas: [...x.medidas.filter((y) => y.fecha !== hoy), m].sort((a, c) => a.fecha.localeCompare(c.fecha)) }));
    });
  };

  const borrarMedida = (id: string) => {
    const previas = r.datos?.medidas ?? [];
    r.actualizar((x) => ({ ...x, medidas: x.medidas.filter((m) => m.id !== id) }));
    void accion.ejecutar(() => repo.borrarMedida(id), () => r.actualizar((x) => ({ ...x, medidas: previas })));
  };

  const subirFoto = (archivo: ArchivoFoto) =>
    accion.ejecutar(async () => {
      const f = await repo.subirFoto(hoy, archivo);
      r.actualizar((x) => ({ ...x, fotos: [f, ...x.fotos] }));
    });

  const borrarFoto = (id: string) => {
    const previas = r.datos?.fotos ?? [];
    r.actualizar((x) => ({ ...x, fotos: x.fotos.filter((f) => f.id !== id) }));
    void accion.ejecutar(() => repo.borrarFoto(id), () => r.actualizar((x) => ({ ...x, fotos: previas })));
  };

  const medidas = r.datos?.medidas ?? [];
  return {
    estado: r.estado,
    error: r.error,
    recargar: r.recargar,
    medidas,
    cambios: cambiosMedidas(medidas),
    hoyTieneMedida: medidas.some((m) => m.fecha === hoy),
    fotos: r.datos?.fotos ?? [],
    guardarMedida,
    borrarMedida,
    subirFoto,
    borrarFoto,
    ocupado: accion.ocupado,
    errorAccion: accion.error,
    limpiarError: accion.limpiarError,
  };
}

/* ───────────────────────────── Plan de comidas ───────────────────────────── */

export function usePlanComidas() {
  const { repo, hoy } = useApp();
  const accion = useAccion();
  const semana = inicioSemana(hoy);
  const [registrado, setRegistrado] = useState<string | null>(null);
  const r = useRecurso(async () => {
    const [perfil, guardado, pref] = await Promise.all([repo.obtenerPerfil(), repo.obtenerPlan(semana), repo.obtenerPreferencias()]);
    return { perfil, guardado, pref };
  }, [repo, semana]);

  const pref = r.datos?.pref ?? null;
  const tipo = planPorId(pref?.planAlimentacion ?? 'flexible');
  const meta = useMemo(() => (r.datos?.perfil ? calcularPlan(r.datos.perfil, tipo.id, pref?.ajuste ?? null) : null), [r.datos?.perfil, tipo.id, pref?.ajuste]);
  const permitidas = useMemo(() => (pref ? recetasPermitidas(pref) : RECETAS), [pref]);
  const guardado = r.datos?.guardado ?? null;

  const persistir = (nuevo: PlanGuardado) => {
    const previo = guardado;
    r.actualizar((x) => ({ ...x, guardado: nuevo }));
    void accion.ejecutar(() => repo.guardarPlan(semana, nuevo), () => r.actualizar((x) => ({ ...x, guardado: previo })));
  };

  const planNuevo = (t = tipo) => {
    const m = r.datos?.perfil ? calcularPlan(r.datos.perfil, t.id, pref?.ajuste ?? null) : null;
    if (!m) return null;
    return generarPlanSemanal({ kcal: m.kcalObjetivo, proteinaG: m.proteinaG }, { recetas: permitidas, comidasDia: pref?.comidasDia ?? t.comidasDia, preferencia: t.preferencia });
  };

  const generar = () => {
    const plan = planNuevo();
    if (plan) persistir({ plan, comprados: [] });
  };

  /** Cambia el tipo de plan de alimentación y rearma la semana con él. */
  const cambiarTipo = (id: PlanAlimentacionId) => {
    const nuevoPref = { ...(pref ?? PREFERENCIAS_INICIALES), planAlimentacion: id };
    const previo = r.datos;
    const plan = planNuevo(planPorId(id));
    r.actualizar((x) => ({ ...x, pref: nuevoPref, guardado: plan ? { plan, comprados: [] } : x.guardado }));
    void accion.ejecutar(
      async () => {
        await repo.guardarPreferencias(nuevoPref);
        if (plan) await repo.guardarPlan(semana, { plan, comprados: [] });
      },
      () => previo && r.actualizar(() => previo),
    );
  };

  const cambiarReceta = (dia: number, momento: number, recetaId: string | null) => {
    if (!guardado) return;
    const plan: PlanSemanal = guardado.plan.map((fila, d) =>
      fila.map((c, m) => (d === dia && m === momento ? (recetaId ? { receta: recetaId, porciones: c?.porciones ?? 1 } : null) : c)),
    );
    persistir({ ...guardado, plan });
  };

  const alternarComprado = (clave: string) => {
    if (!guardado) return;
    const comprados = guardado.comprados.includes(clave) ? guardado.comprados.filter((c) => c !== clave) : [...guardado.comprados, clave];
    persistir({ ...guardado, comprados });
  };

  /** Pasa una comida del plan de hoy al registro de Comidas. */
  const registrarHoy = (momento: number) => {
    const celda = guardado?.plan[indiceSemana(hoy)]?.[momento];
    const receta = recetaPorId(celda?.receta);
    if (!celda || !receta) return;
    const f = celda.porciones;
    void accion
      .ejecutar(() =>
        repo.agregarComida({
          fecha: hoy, momento: receta.momento, nombre: receta.nombre,
          kcal: Math.round(receta.kcal * f), proteinaG: Math.round(receta.proteinaG * f), carbosG: Math.round(receta.carbosG * f), grasasG: Math.round(receta.grasasG * f),
        }),
      )
      .then((ok) => ok && setRegistrado(`${receta.nombre} quedó registrado en Comidas.`));
  };

  const lista = guardado ? listaDeCompras(guardado.plan) : [];
  return {
    estado: r.estado,
    error: r.error,
    recargar: r.recargar,
    sinPerfil: r.estado === 'listo' && !meta,
    meta,
    semana,
    diaHoy: indiceSemana(hoy),
    dias: guardado
      ? guardado.plan.map((fila, d) => ({
          fecha: sumarDias(semana, d),
          totales: totalesDelDia(fila),
          comidas: fila.map((c, m) => ({ momento: (recetaPorId(c?.receta)?.momento ?? MOMENTOS_ORDEN[m] ?? 'snack') as Momento, celda: c, receta: recetaPorId(c?.receta) ?? null })),
        }))
      : null,
    opciones: (momento: Momento) => permitidas.filter((x) => x.momento === momento),
    tipo,
    tipos: PLANES_ALIMENTACION,
    cambiarTipo,
    tienePreferencias: !!pref,
    lista: lista.map((x) => ({ ...x, comprado: guardado?.comprados.includes(x.clave) ?? false })),
    generar,
    cambiarReceta,
    alternarComprado,
    registrarHoy,
    registrado,
    limpiarRegistrado: () => setRegistrado(null),
    errorAccion: accion.error,
    limpiarError: accion.limpiarError,
  };
}

/* ───────────────────────────── Cuenta ───────────────────────────── */

export const FRASE_BORRAR = 'BORRAR';

export function useCuenta() {
  const { repo } = useApp();
  const accion = useAccion();
  const [borrada, setBorrada] = useState(false);

  /** Todos los datos de la persona en JSON (derecho de acceso y portabilidad). */
  const exportar = async (): Promise<string | null> => {
    let json: string | null = null;
    const ok = await accion.ejecutar(async () => {
      const desde = '1900-01-01';
      const hasta = '2999-12-31';
      const [perfil, preferencias, alimentosPropios, pesos, comidas, agua, sesiones, recuperacion, medidas, fotos, mensajes] = await Promise.all([
        repo.obtenerPerfil(), repo.obtenerPreferencias(), repo.listarAlimentosPropios(), repo.listarPesos(desde), repo.listarComidas(desde, hasta), repo.listarAgua(desde, hasta),
        repo.listarSesiones(desde, hasta), repo.listarRecuperacion(desde, hasta), repo.listarMedidas(), repo.listarFotos(), repo.listarMensajes(10000),
      ]);
      json = JSON.stringify(
        { exportadoEn: new Date().toISOString(), perfil, preferencias, alimentosPropios, pesos, comidas, agua, sesiones, recuperacion, medidas, fotos: fotos.map(({ id, fecha }) => ({ id, fecha })), mensajes },
        null,
        2,
      );
    });
    return ok ? json : null;
  };

  const borrarCuenta = async (confirmacion: string): Promise<boolean> => {
    if (confirmacion.trim().toUpperCase() !== FRASE_BORRAR) return false;
    const ok = await accion.ejecutar(() => repo.borrarCuenta());
    if (ok) setBorrada(true);
    return ok;
  };

  return { exportar, borrarCuenta, borrada, ocupado: accion.ocupado, errorAccion: accion.error, limpiarError: accion.limpiarError };
}
