import { useState } from 'react';
import { ChevronDown, PlayCircle, Trophy } from 'lucide-react';
import { fechaCorta, formatearNumero, urlVideo, type EstadoSesion } from '@nutri/core';
import { useEntrenar } from '@nutri/datos';
import { AvisoAccion, Barra, Cabecera, Cargando, ErrorCarga, SinPerfil } from '../componentes/comunes';
import { TarjetaPreparacion } from '../componentes/Preparacion';

const ESTADO: Record<EstadoSesion, string> = { hecha: 'Hecha', pendiente: 'Sin terminar', descanso: 'Descanso' };

export function Entrenar() {
  const e = useEntrenar();

  return (
    <div className="pantalla">
      <Cabecera meta={e.plantilla ? `Sesión de hoy · ${e.plantilla.minutos} min` : 'Tu semana de entreno'} titulo="Entrenar" />
      <AvisoAccion mensaje={e.errorAccion} alCerrar={e.limpiarError} />
      {e.estado === 'cargando' && <Cargando texto="Cargando tu sesión…" />}
      {e.estado === 'error' && <ErrorCarga mensaje={e.error ?? ''} alReintentar={e.recargar} />}
      {e.sinPerfil && <SinPerfil que="tu rutina de la semana" />}

      {e.estado === 'listo' && !e.sinPerfil && (
        <>
          <section className="tarjeta" style={{ gap: 8 }}>
            {e.programa ? (
              <>
                <p className="meta">Programa · semana {e.semanaPrograma} de {e.programa.semanas}</p>
                <p className="fuerte">{e.programa.nombre}</p>
              </>
            ) : (
              <p className="chico">Sin programa: rotamos sesiones de tu deporte.</p>
            )}
            <a href="#/programas" className="enlace">{e.programa ? 'Cambiar de programa' : 'Elegir un programa'}</a>
          </section>

          <section className="seccion">
            <div className="seccion-cab">
              <h2 className="seccion-titulo">Tus días de entreno</h2>
              <span className="meta">{e.diasPlanificados} de 7</span>
            </div>
            <div role="group" aria-label="Días de entreno de esta semana" className="semana">
              {e.semana.map((d, i) => (
                <button
                  key={d.fecha}
                  type="button"
                  className={`dia${d.esHoy ? ' hoy' : ''}`}
                  aria-pressed={d.planificado}
                  aria-label={`${d.nombre} ${d.dia}${d.esHoy ? ', hoy' : ''}${d.planificado ? ', día de entreno' : ', descanso'}${d.hecho ? ', entrenado' : ''}`}
                  onClick={() => e.alternarDia(i)}
                >
                  <span className="ini">{d.inicial}</span>
                  <span className="nro">{d.dia}</span>
                  {d.hecho && <span className="marca" aria-hidden />}
                </button>
              ))}
            </div>
            <p className="meta">Toca un día para sumarlo o quitarlo. El marco negro es hoy; el punto, un día entrenado.</p>
          </section>

          {e.esDescanso ? (
            <section className="tarjeta">
              <h2 className="subtitulo">Hoy es día de descanso</h2>
              <p>El músculo se arma cuando descansas. Si quieres moverte, 20 minutos de caminata o movilidad suman sin restar recuperación.</p>
              <button type="button" className="btn btn-borde-entreno" onClick={e.entrenarIgual}>Entrenar igual</button>
            </section>
          ) : (
            e.plantilla && (
              <>
              {e.preparacion && <TarjetaPreparacion p={e.preparacion} compacta />}
              <section className="seccion" style={{ gap: 12 }}>
                <div className="seccion-cab" style={{ alignItems: 'flex-end' }}>
                  <h2 className="subtitulo">{e.plantilla.nombre}</h2>
                  <span className="cifra contador">{e.hechas}<small>/{e.total} series</small></span>
                </div>
                <Barra pct={e.pct} etiqueta="Series completadas" entreno />
                {e.completa && <p role="status" className="exito-entreno">Sesión completa. Cuéntale al asistente cómo te sentiste para ajustar la próxima.</p>}
                {e.plantilla.ejercicios.map((ej, i) => {
                  const fila = e.series[i] ?? [];
                  const abierto = e.abierto === i;
                  return (
                    <div key={ej.nombre} className="ejercicio">
                      <button type="button" className="ejercicio-cab" aria-expanded={abierto} onClick={() => e.alternarAbierto(i)}>
                        <span className="fila-texto">
                          <span className="fuerte">{ej.nombre}</span>
                          <span className="chico suave">{ej.objetivo} · {fila.filter(Boolean).length} de {fila.length}</span>
                        </span>
                        <span className="accion">
                          {abierto ? 'Ocultar' : 'Técnica'}
                          <ChevronDown size={16} strokeWidth={2.25} aria-hidden style={{ transform: abierto ? 'rotate(180deg)' : undefined }} />
                        </span>
                      </button>
                      {abierto && <p className="tecnica">{ej.tecnica}</p>}
                      <a href={urlVideo(ej)} target="_blank" rel="noopener noreferrer" className="enlace" style={{ gap: 6, color: 'var(--c-entreno)' }} aria-label={`Ver video de ${ej.nombre} (abre YouTube)`}>
                        <PlayCircle size={18} aria-hidden />Ver video
                      </a>
                      <CampoCarga
                        ejercicio={ej.nombre}
                        valor={e.cargas[i] ?? null}
                        nuevaMarca={e.nuevaMarca[i] ?? false}
                        alGuardar={(kg) => e.cambiarCarga(i, kg)}
                      />
                      <div role="group" aria-label={`Series de ${ej.nombre}`} className="series">
                        {fila.map((hecha, j) => (
                          <button key={j} type="button" className="serie" aria-pressed={hecha} aria-label={`Serie ${j + 1} de ${ej.nombre}`} onClick={() => e.alternarSerie(i, j)}>
                            {j + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </section>
              </>
            )
          )}

          <section className="seccion">
            <h2 className="seccion-titulo">Marcas personales</h2>
            {e.marcas.length === 0 ? (
              <p className="vacio-punteado">Anota la carga que usas en cada ejercicio y aquí verás tu mejor marca.</p>
            ) : (
              <div className="lista">
                {e.marcas.map((m) => (
                  <div key={m.ejercicio} className="fila">
                    <span className="fila-texto">
                      <span>{m.ejercicio}</span>
                      <span className="chico suave">{fechaCorta(m.fecha)}</span>
                    </span>
                    <span className="fuerte">{formatearNumero(m.cargaKg, m.cargaKg % 1 ? 1 : 0)} kg</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="seccion">
            <h2 className="seccion-titulo">Últimas sesiones</h2>
            {e.historial.length === 0 ? (
              <p className="vacio-punteado">Aún no hay sesiones anteriores. Las que marques aparecerán aquí.</p>
            ) : (
              <div className="lista">
                {e.historial.slice(0, 10).map((s) => (
                  <div key={s.id} className="fila">
                    <span className="fila-texto">
                      <span>{s.nombre}</span>
                      <span className="chico suave">{fechaCorta(s.fecha)} · {ESTADO[s.estado]}</span>
                    </span>
                    <span className="fuerte">{s.hechas}/{s.total}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function CampoCarga({ ejercicio, valor, nuevaMarca, alGuardar }: { ejercicio: string; valor: number | null; nuevaMarca: boolean; alGuardar: (kg: number | null) => void }) {
  const [texto, setTexto] = useState(valor === null ? '' : String(valor).replace('.', ','));
  const [error, setError] = useState<string | null>(null);
  const id = `carga-${ejercicio.replace(/\W+/g, '-')}`;
  const guardar = () => {
    const t = texto.trim();
    if (!t) {
      setError(null);
      if (valor !== null) alGuardar(null);
      return;
    }
    const n = Number(t.replace(',', '.'));
    if (!Number.isFinite(n) || n < 0 || n > 500) return setError('Usa un número entre 0 y 500.');
    setError(null);
    if (n !== valor) alGuardar(Math.round(n * 10) / 10);
  };
  return (
    <div className="campo" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <label htmlFor={id} style={{ fontWeight: 400 }}>Carga usada</label>
      <input id={id} inputMode="decimal" placeholder="kg" value={texto} onChange={(ev) => { setTexto(ev.target.value); if (error) setError(null); }} onBlur={guardar}
        aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} style={{ width: 96, minHeight: 44 }} />
      <span className="chico suave">kg</span>
      {nuevaMarca && <span role="status" className="exito-entreno" style={{ padding: '4px 10px', display: 'inline-flex', gap: 4, alignItems: 'center' }}><Trophy size={14} aria-hidden />Nueva marca</span>}
      {error && <span id={`${id}-e`} className="error" style={{ flexBasis: '100%' }}>{error}</span>}
    </div>
  );
}
