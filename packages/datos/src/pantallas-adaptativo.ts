import { useMemo } from 'react';
import {
  PREFERENCIAS_INICIALES,
  revisionSemanal,
  sumarDias,
  tendenciaPeso,
  VENTANA_DIAS,
  type Preferencias,
} from '@nutri/core';
import { useAccion, useApp, useRecurso } from './react';

/* ─────────────────────── Plan adaptativo (revisión semanal) ─────────────────────── */

/** Días de pesajes que se cargan para que la tendencia ya esté "estabilizada" al inicio de la ventana. */
const DIAS_HISTORIAL_PESO = 90;

export function useRevisionSemanal() {
  const { repo, hoy } = useApp();
  const accion = useAccion();
  const r = useRecurso(async () => {
    const [perfil, pref, comidas, pesos] = await Promise.all([
      repo.obtenerPerfil(),
      repo.obtenerPreferencias(),
      repo.listarComidas(sumarDias(hoy, -VENTANA_DIAS), sumarDias(hoy, -1)),
      repo.listarPesos(sumarDias(hoy, -DIAS_HISTORIAL_PESO)),
    ]);
    return { perfil, pref, comidas, pesos };
  }, [repo, hoy]);

  const d = r.datos;
  const revision = useMemo(
    () =>
      d?.perfil
        ? revisionSemanal({
            hoy,
            perfil: d.perfil,
            comidas: d.comidas,
            pesos: d.pesos,
            planAlimentacion: d.pref?.planAlimentacion,
            ajuste: d.pref?.ajuste ?? null,
            ultimaRevision: d.pref?.ultimaRevision ?? null,
          })
        : null,
    [d, hoy],
  );
  const tendencia = useMemo(() => (d ? tendenciaPeso(d.pesos, d.pesos.length ? hoy : undefined).filter((p) => p.fecha >= sumarDias(hoy, -55)) : []), [d, hoy]);

  const guardarPref = (cambio: Partial<Preferencias>) => {
    if (!d) return Promise.resolve(false);
    const previo = d;
    const nuevo: Preferencias = { ...(d.pref ?? PREFERENCIAS_INICIALES), ...cambio };
    r.actualizar((x) => ({ ...x, pref: nuevo }));
    return accion.ejecutar(() => repo.guardarPreferencias(nuevo), () => r.actualizar(() => previo));
  };

  return {
    estado: r.estado,
    error: r.error,
    recargar: r.recargar,
    errorAccion: accion.error,
    limpiarError: accion.limpiarError,
    ocupado: accion.ocupado,
    sinPerfil: r.estado === 'listo' && !d?.perfil,
    revision,
    tendencia,
    usaGastoMedido: !!d?.pref?.ajuste,
    /** Acepta la meta propuesta. */
    aceptar: () => (revision?.ajustePropuesto ? guardarPref({ ajuste: revision.ajustePropuesto, ultimaRevision: hoy }) : Promise.resolve(false)),
    /** Mantiene la meta actual hasta la próxima semana. */
    mantener: () => guardarPref({ ultimaRevision: hoy }),
    /** Vuelve a usar solo la fórmula. */
    volverAFormula: () => guardarPref({ ajuste: null, ultimaRevision: null }),
  };
}
