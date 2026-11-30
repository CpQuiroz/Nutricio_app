import { ChevronDown } from 'lucide-react';
import { fechaCorta, type EstadoSesion } from '@nutri/core';
import { useEntrenar } from '@nutri/datos';
import { AvisoAccion, Barra, Cabecera, Cargando, ErrorCarga, SinPerfil } from '../componentes/comunes';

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
            )
          )}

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
