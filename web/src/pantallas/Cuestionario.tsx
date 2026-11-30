import { formatearNumero, LIMITES, NOMBRES_SEMANA, repartirDias, type Opcion, type Pregunta } from '@nutri/core';
import { useCuestionario } from '@nutri/datos';
import { AvisoAccion, Barra, Cargando, ErrorCarga, Segmentado, Stepper } from '../componentes/comunes';
import { SubCabecera } from '../componentes/SubCabecera';

export function Cuestionario() {
  const q = useCuestionario();

  if (q.estado !== 'listo' || !q.resp) {
    return (
      <div className="pantalla">
        <SubCabecera volver="objetivo" nombreVolver="Mi objetivo" titulo="Cuestionario" />
        {q.estado === 'error' ? <ErrorCarga mensaje={q.error ?? ''} alReintentar={q.recargar} /> : <Cargando texto="Preparando el cuestionario…" />}
      </div>
    );
  }

  if (q.listo) {
    return (
      <div className="pantalla">
        <SubCabecera volver="objetivo" nombreVolver="Mi objetivo" titulo="Tu plan está listo" />
        <section className="tarjeta">
          <p role="status" className="ok-texto">Guardamos tu perfil, tu plan de alimentación y tu programa.</p>
          <p>Armamos tu semana de comidas con recetas que calzan con tu dieta. Puedes cambiar cualquier comida.</p>
          <div className="acciones">
            <a href="#/plan" className="btn btn-nutricion">Ver mi plan de comidas</a>
            <a href="#/entrenar" className="btn btn-borde-entreno">Ver mi entreno</a>
          </div>
        </section>
      </div>
    );
  }

  const { paso, total, resp } = q;
  const enDatos = paso === 0;
  const enResultado = paso === total - 1;
  const bloque = !enDatos && !enResultado ? q.pasos[paso - 1]! : null;
  const titulo = enDatos ? 'Tus datos' : enResultado ? 'Tu recomendación' : bloque!.titulo;
  const errores = Object.values(q.errores);

  return (
    <div className="pantalla">
      <SubCabecera volver="objetivo" nombreVolver="Mi objetivo" titulo={titulo} meta={`Paso ${paso + 1} de ${total}`} />
      <Barra pct={Math.round(((paso + 1) / total) * 100)} etiqueta="Avance del cuestionario" />
      <AvisoAccion mensaje={q.errorAccion} alCerrar={q.limpiarError} />

      {enDatos && (
        <section className="seccion">
          <p className="chico suave">Con esto calculamos cuánto gastas al día.</p>
          <div className="lista">
            {([['pesoKg', 'Peso', 'kg', 0.5], ['alturaCm', 'Altura', 'cm', 1], ['edad', 'Edad', 'años', 1]] as const).map(([k, nombre, unidad, d]) => (
              <div key={k} className="fila">
                <span>{nombre}</span>
                <Stepper etiqueta={nombre.toLowerCase()} valor={formatearNumero(resp.datos[k], resp.datos[k] % 1 ? 1 : 0)} unidad={unidad}
                  alRestar={() => q.cambiarDato({ [k]: Math.max(LIMITES[k].min, resp.datos[k] - d) })}
                  alSumar={() => q.cambiarDato({ [k]: Math.min(LIMITES[k].max, resp.datos[k] + d) })}
                  puedeRestar={resp.datos[k] > LIMITES[k].min} puedeSumar={resp.datos[k] < LIMITES[k].max} />
              </div>
            ))}
            <div className="fila">
              <span>Sexo</span>
              <Segmentado etiqueta="Sexo" valor={resp.datos.sexo} alCambiar={(sexo) => q.cambiarDato({ sexo })} opciones={[{ id: 'm', nombre: 'Hombre' }, { id: 'f', nombre: 'Mujer' }]} />
            </div>
          </div>
          {errores.length > 0 && <p role="alert" className="error chico">{errores.join(' ')}</p>}
        </section>
      )}

      {bloque && bloque.preguntas.map((p) => <PreguntaVista key={p.id} p={p} valor={q.valor(p.id)} alResponder={(v) => q.responder(p.id, v, p.multiple)} />)}
      {bloque?.id === 'entreno' && (
        <p className="meta">Días sugeridos: {repartirDias(resp.dias).map((x, i) => (x ? NOMBRES_SEMANA[i] : null)).filter(Boolean).join(', ')}. Los cambias después en Entrenar.</p>
      )}

      {enResultado && q.metas && (
        <>
          <section aria-label="Tus metas diarias" className="marcador marcador-solo">
            <span className="etq">Meta diaria · {q.planes.find((x) => x.item.id === q.planId)?.item.nombre}</span>
            <span className="num num-nutricion">{formatearNumero(q.metas.kcalObjetivo)}<small style={{ color: 'var(--c-oscuroTexto)' }}>kcal / día</small></span>
            <div className="marcador-datos">
              <div><div className="etq" style={{ fontSize: 12 }}>Proteína</div><div className="dato">{q.metas.proteinaG} g</div></div>
              <div><div className="etq" style={{ fontSize: 12 }}>Carbos</div><div className="dato">{q.metas.carbosG} g</div></div>
              <div><div className="etq" style={{ fontSize: 12 }}>Grasas</div><div className="dato">{q.metas.grasasG} g</div></div>
            </div>
            {q.metas.avisos.map((a) => <p key={a.codigo} role="status" className="aviso-oscuro">{a.texto}</p>)}
          </section>

          <section className="seccion">
            <h2 className="seccion-titulo">Plan de alimentación</h2>
            <p className="meta">Elegimos el que mejor calza con tus respuestas. Puedes elegir otro.</p>
            <div role="radiogroup" aria-label="Plan de alimentación" className="seccion">
              {q.planes.map((r, i) => (
                <OpcionTarjeta key={r.item.id} elegida={q.planId === r.item.id} recomendada={i === 0} titulo={r.item.nombre} texto={r.item.resumen} detalle={r.item.reparto} razones={r.razones} alElegir={() => q.elegirPlan(r.item.id)} />
              ))}
            </div>
          </section>

          <section className="seccion">
            <h2 className="seccion-titulo">Programa de entrenamiento</h2>
            <div role="radiogroup" aria-label="Programa de entrenamiento" className="seccion">
              {q.programas.slice(0, 3).map((r, i) => (
                <OpcionTarjeta key={r.item.id} elegida={q.programaId === r.item.id} recomendada={i === 0} titulo={r.item.nombre} texto={r.item.descripcion} detalle={`${r.item.semanas} semanas · ${r.item.dias.min} a ${r.item.dias.max} días`} razones={r.razones} alElegir={() => q.elegirPrograma(r.item.id)} entreno />
              ))}
              <OpcionTarjeta elegida={q.programaId === null} titulo="Sin programa" texto="Rotamos sesiones de tu deporte en tus días de entreno." alElegir={() => q.elegirPrograma(null)} entreno />
            </div>
          </section>
        </>
      )}

      <div className="acciones" style={{ justifyContent: 'space-between' }}>
        {paso > 0 ? <button type="button" className="btn btn-neutro" onClick={q.anterior}>Atrás</button> : <span />}
        {enResultado ? (
          <button type="button" className="btn btn-nutricion" onClick={() => void q.guardar()} disabled={q.guardando}>{q.guardando ? 'Guardando…' : 'Guardar mi plan'}</button>
        ) : (
          <button type="button" className="btn btn-tinta" onClick={q.siguiente} disabled={enDatos && errores.length > 0}>Siguiente</button>
        )}
      </div>
    </div>
  );
}

function PreguntaVista({ p, valor, alResponder }: { p: Pregunta; valor: unknown; alResponder: (v: string | number) => void }) {
  const elegidas = p.multiple ? ((valor as (string | number)[]) ?? []) : [valor];
  return (
    <section className="seccion">
      <h2 className="seccion-titulo" id={`p-${p.id}`}>{p.texto}</h2>
      {p.multiple && <p className="meta">Elige todas las que correspondan, o ninguna.</p>}
      <div role={p.multiple ? 'group' : 'radiogroup'} aria-labelledby={`p-${p.id}`} className="chips">
        {p.opciones.map((o: Opcion<string | number>) => (
          <button key={String(o.id)} type="button" className="chip entreno" aria-pressed={elegidas.includes(o.id)} onClick={() => alResponder(o.id)} title={o.detalle}>
            {o.nombre}{o.detalle && <span className="sr-only">: {o.detalle}</span>}
          </button>
        ))}
      </div>
      {p.opciones.some((o) => o.detalle) && <p className="meta">{p.opciones.find((o) => elegidas.includes(o.id))?.detalle ?? ''}</p>}
      {p.ayuda && <p className="meta">{p.ayuda}</p>}
    </section>
  );
}

function OpcionTarjeta({ elegida, recomendada, titulo, texto, detalle, razones, alElegir, entreno }: { elegida: boolean; recomendada?: boolean; titulo: string; texto: string; detalle?: string; razones?: string[]; alElegir: () => void; entreno?: boolean }) {
  const acento = entreno ? 'var(--c-entreno)' : 'var(--c-nutricion)';
  return (
    <button type="button" role="radio" aria-checked={elegida} onClick={alElegir} className="tarjeta"
      style={{ textAlign: 'left', border: `2px solid ${elegida ? acento : 'transparent'}`, gap: 6, cursor: 'pointer' }}>
      <span className="seccion-cab">
        <span className="fuerte">{titulo}</span>
        {recomendada && <span className="chico fuerte" style={{ color: acento }}>Recomendado</span>}
      </span>
      <span className="chico">{texto}</span>
      {detalle && <span className="chico suave">{detalle}</span>}
      {razones && elegida && razones.map((r) => <span key={r} className="chico" style={{ color: acento }}>{r}</span>)}
    </button>
  );
}
