import { plantillaPorId } from '@nutri/core';
import { useProgramas } from '@nutri/datos';
import { AvisoAccion, Barra, Cargando, ErrorCarga, SinPerfil } from '../componentes/comunes';
import { SubCabecera } from '../componentes/SubCabecera';

export function Programas() {
  const p = useProgramas();
  return (
    <div className="pantalla">
      <SubCabecera volver="entrenar" nombreVolver="Entrenar" titulo="Programas" meta="Plantillas de varias semanas según tu nivel y equipamiento" />
      <AvisoAccion mensaje={p.errorAccion} alCerrar={p.limpiarError} />
      {p.estado === 'cargando' && <Cargando texto="Cargando programas…" />}
      {p.estado === 'error' && <ErrorCarga mensaje={p.error ?? ''} alReintentar={p.recargar} />}
      {p.sinPerfil && <SinPerfil que="un programa a tu medida" />}

      {p.estado === 'listo' && !p.sinPerfil && (
        <>
          {p.sinCuestionario && (
            <section className="tarjeta">
              <p>Responde el cuestionario para que la recomendación considere tu nivel, equipamiento y lesiones.</p>
              <a href="#/cuestionario" className="btn btn-borde-entreno">Responder el cuestionario</a>
            </section>
          )}
          {p.actual && p.semana && (
            <section className="tarjeta" aria-label="Programa actual">
              <p className="meta">Programa actual · semana {p.semana} de {p.actual.semanas}</p>
              <h2 className="subtitulo">{p.actual.nombre}</h2>
              <Barra pct={Math.round((p.semana / p.actual.semanas) * 100)} etiqueta="Avance del programa" entreno />
              <p className="chico">{p.actual.progresion}</p>
              <button type="button" className="btn btn-neutro" onClick={() => p.elegir(null)}>Dejar el programa</button>
            </section>
          )}
          <section className="seccion">
            <h2 className="seccion-titulo">{p.actual ? 'Otros programas' : 'Recomendados para ti'}</h2>
            {p.recomendaciones.filter((r) => r.item.id !== p.actual?.id).map((r, i) => (
              <article key={r.item.id} className="tarjeta" style={{ gap: 8 }}>
                <div className="seccion-cab">
                  <h3 className="fuerte" style={{ margin: 0 }}>{r.item.nombre}</h3>
                  {i === 0 && !p.actual && <span className="chico fuerte" style={{ color: 'var(--c-entreno)' }}>Recomendado</span>}
                </div>
                <p className="chico">{r.item.descripcion}</p>
                <p className="chico suave">{r.item.semanas} semanas · {r.item.dias.min} a {r.item.dias.max} días · Sesiones: {r.item.sesiones.map((s) => plantillaPorId(s)?.nombre).join(', ')}</p>
                {r.razones.map((x) => <p key={x} className="chico" style={{ color: 'var(--c-entreno)' }}>{x}</p>)}
                <button type="button" className="btn btn-entreno" onClick={() => p.elegir(r.item.id)}>Empezar este programa</button>
              </article>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
