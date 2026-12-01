import { useState } from 'react';
import { Check } from 'lucide-react';
import { fechaLarga, formatearNumero, type EstadoSesion } from '@nutri/core';
import { useApp, useHoy } from '@nutri/datos';
import { AvisoRevision } from '../componentes/RevisionSemanal';
import { TarjetaPreparacion } from '../componentes/Preparacion';
import { AvisoAccion, Barra, Cabecera, Cargando, ErrorCarga, Segmentado, SinPerfil, Stepper } from '../componentes/comunes';

const ETIQUETA_ESTADO: Record<EstadoSesion, string> = { pendiente: 'Pendiente', hecha: 'Hecho', descanso: 'Descansaste' };
const AREA: Record<string, string> = { nutricion: 'Nutrición', recuperacion: 'Recuperación', entreno: 'Entreno' };

export function Hoy() {
  const { hoy } = useApp();
  const h = useHoy();
  const vm = h.vm;

  return (
    <div className="pantalla">
      <Cabecera
        meta={fechaLarga(hoy)}
        titulo="Hoy"
        derecha={<a href="#/objetivo" className="btn btn-tinta" aria-label="Mi objetivo y datos" style={{ width: 44, borderRadius: 22, padding: 0 }}>Yo</a>}
      />
      <AvisoAccion mensaje={h.errorAccion} alCerrar={h.limpiarError} />

      {h.estado === 'cargando' && <Cargando texto="Cargando tu día…" />}
      {h.estado === 'error' && <ErrorCarga mensaje={h.error ?? ''} alReintentar={h.recargar} />}
      {h.sinPerfil && <SinPerfil que="tus 3 mejoras de cada día" />}

      {vm && (
        <>
          <AvisoRevision />
          {vm.sinCuestionario && (
            <section className="tarjeta">
              <h2 className="seccion-titulo">Personaliza tu plan</h2>
              <p>Responde el cuestionario (2 minutos) y te armamos un plan de alimentación y un programa de entreno a tu medida.</p>
              <a href="#/cuestionario" className="btn btn-nutricion">Responder el cuestionario</a>
            </section>
          )}
          <section aria-label="Marcador del día" className="marcador">
            <a href="#/comidas" className="marcador-col">
              <span className="etq">{vm.kcalPasadas ? 'Pasaste tu meta' : 'Por comer'}</span>
              <span className="num num-nutricion">{formatearNumero(vm.kcalPasadas || vm.kcalRestantes)}</span>
              <span className="etq">kcal de {formatearNumero(vm.plan.kcalObjetivo)}</span>
              <Barra pct={vm.pctKcal} etiqueta="Calorías consumidas" />
            </a>
            <a href="#/entrenar" className="marcador-col">
              <span className="etq">Entreno</span>
              {vm.plantilla ? (
                <>
                  <span className="num num-entreno">{vm.plantilla.minutos}<small>min</small></span>
                  <span className="etq">{vm.plantilla.nombre}</span>
                  <span className={`pastilla${vm.estadoSesion === 'hecha' ? ' hecha' : ''}`}>{ETIQUETA_ESTADO[vm.estadoSesion]}</span>
                </>
              ) : (
                <>
                  <span className="num num-entreno" style={{ fontSize: 48 }}>Libre</span>
                  <span className="etq">Sin entreno en tu plan</span>
                </>
              )}
            </a>
          </section>

          {vm.sinComidas ? (
            <section className="tarjeta">
              <h2 className="seccion-titulo">Comidas</h2>
              <p>Aún no registras comidas hoy. Anota lo último que comiste y te mostramos cuánto te queda.</p>
              <a href="#/comidas" className="btn btn-nutricion">Registrar comida</a>
            </section>
          ) : (
            <section className="seccion">
              <h2 className="seccion-titulo">Macros</h2>
              <div className="lista">
                {vm.macros.map((m) => (
                  <div key={m.id} className="macro">
                    <span>{m.nombre}</span>
                    <Barra pct={m.pct} etiqueta={`${m.nombre} consumida`} />
                    <span className="valor">{m.valor} / {m.meta} g</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {vm.plantilla ? (
            <section className="seccion">
              <h2 className="seccion-titulo">¿Cómo va el entreno?</h2>
              <Segmentado
                etiqueta="Estado del entrenamiento de hoy"
                valor={vm.estadoSesion}
                alCambiar={h.cambiarEstado}
                opciones={[
                  { id: 'hecha', nombre: 'Entrené' },
                  { id: 'pendiente', nombre: 'Pendiente' },
                  { id: 'descanso', nombre: 'Descansé' },
                ]}
              />
              <a href="#/entrenar" className="btn btn-entreno btn-ancho">Abrir sesión</a>
            </section>
          ) : (
            <section className="tarjeta">
              <h2 className="seccion-titulo">Entreno</h2>
              <p>Hoy no tienes sesión en tu plan. Descansar también suma; si quieres moverte, elige una sesión.</p>
              <a href="#/entrenar" className="btn btn-borde-entreno">Ver mi semana</a>
            </section>
          )}

          <TarjetaPreparacion p={vm.preparacion} />

          <Recuperacion
            sueno={vm.recuperacion.suenoH}
            pasos={vm.recuperacion.pasos}
            energia={vm.recuperacion.energia}
            alGuardar={h.guardarRecuperacion}
          />

          <section className="seccion">
            <div className="seccion-cab">
              <h2 className="seccion-titulo">3 mejoras para hoy</h2>
              <span className="meta">{vm.mejoras.filter((m) => m.hecha).length} de 3 hechas</span>
            </div>
            <div className="lista" style={{ padding: 0 }}>
              {vm.mejoras.map((m, i) => (
                <button key={m.id} type="button" className="mejora" aria-pressed={m.hecha} onClick={() => h.alternarMejora(i)}>
                  <span className="casilla" aria-hidden>{m.hecha && <Check size={14} strokeWidth={3} />}</span>
                  <span className="fila-texto">
                    <span className={`etiqueta-area area-${m.area}`}>{AREA[m.area]}</span>
                    <span className="mejora-texto">{m.texto}</span>
                  </span>
                </button>
              ))}
            </div>
            <div className="acciones" style={{ gap: 16 }}>
              <a href="#/asistente" className="enlace">Preguntar al asistente</a>
              <a href="#/consejos" className="enlace">Ver consejos</a>
              <a href="#/progreso" className="enlace">Ver mi evolución</a>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Recuperacion({
  sueno, pasos, energia, alGuardar,
}: {
  sueno: number | null; pasos: number | null; energia: number | null;
  alGuardar: (p: { suenoH?: number | null; pasos?: number | null; energia?: number | null }) => void;
}) {
  const [textoPasos, setTextoPasos] = useState(pasos === null ? '' : String(pasos));
  const [errorPasos, setErrorPasos] = useState<string | null>(null);
  const guardarPasos = () => {
    const t = textoPasos.trim().replace(/\./g, '');
    if (!t) return alGuardar({ pasos: null });
    const n = Number(t);
    if (!Number.isInteger(n) || n < 0 || n > 100000) return setErrorPasos('Usa un número entero entre 0 y 100.000.');
    setErrorPasos(null);
    if (n !== pasos) alGuardar({ pasos: n });
  };
  const s = sueno ?? 7;
  return (
    <section className="seccion">
      <h2 className="seccion-titulo">Recuperación</h2>
      <div className="lista">
        <div className="fila">
          <span>Sueño de anoche</span>
          <Stepper
            etiqueta="media hora de sueño"
            valor={sueno === null ? '—' : formatearNumero(sueno, sueno % 1 ? 1 : 0)}
            unidad="h"
            alRestar={() => alGuardar({ suenoH: Math.max(0, (sueno ?? 7.5) - 0.5) })}
            alSumar={() => alGuardar({ suenoH: Math.min(16, (sueno ?? 6.5) + 0.5) })}
            puedeRestar={s > 0}
            puedeSumar={s < 16}
          />
        </div>
        <div className="fila" style={{ flexWrap: 'wrap', paddingBlock: 8 }}>
          <span id="etq-energia">Energía</span>
          <div role="group" aria-labelledby="etq-energia" className="segmentado" style={{ flex: '1 1 220px' }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" className="segmento" aria-pressed={energia === n} aria-label={`Energía ${n} de 5`} onClick={() => alGuardar({ energia: energia === n ? null : n })}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div className="fila campo" style={{ flexDirection: 'row', paddingBlock: 8 }}>
          <label htmlFor="pasos" style={{ fontWeight: 400, fontSize: 16 }}>Pasos de ayer</label>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
            <input
              id="pasos"
              inputMode="numeric"
              value={textoPasos}
              onChange={(e) => {
                setTextoPasos(e.target.value);
                if (errorPasos) setErrorPasos(null);
              }}
              onBlur={guardarPasos}
              placeholder="8.000"
              aria-invalid={!!errorPasos}
              aria-describedby={errorPasos ? 'pasos-error' : undefined}
              style={{ width: 128, textAlign: 'right' }}
            />
            {errorPasos && <span id="pasos-error" className="error">{errorPasos}</span>}
          </div>
        </div>
      </div>
      <p className="meta">El asistente usa estos datos para tus mejoras y el reporte semanal.</p>
    </section>
  );
}
