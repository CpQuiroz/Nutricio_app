import { useState } from 'react';
import { fechaCorta, formatearNumero, MIN_DIAS_REGISTRADOS, MIN_PESAJES, type Plan } from '@nutri/core';
import { useRevisionSemanal } from '@nutri/datos';
import { AvisoAccion, Cargando, ErrorCarga } from './comunes';
import { Confirmar } from './Confirmar';
import { GraficoTendencia } from './Graficos';

const CONFIANZA = { baja: 'baja', media: 'media', alta: 'alta' } as const;

function Comparacion({ actual, propuesto }: { actual: Plan; propuesto: Plan }) {
  const filas: { nombre: string; a: number; b: number; u: string }[] = [
    { nombre: 'Calorías', a: actual.kcalObjetivo, b: propuesto.kcalObjetivo, u: 'kcal' },
    { nombre: 'Proteína', a: actual.proteinaG, b: propuesto.proteinaG, u: 'g' },
    { nombre: 'Carbohidratos', a: actual.carbosG, b: propuesto.carbosG, u: 'g' },
    { nombre: 'Grasas', a: actual.grasasG, b: propuesto.grasasG, u: 'g' },
  ];
  return (
    <table className="tabla">
      <thead><tr><th scope="col">Meta diaria</th><th scope="col">Ahora</th><th scope="col">Propuesta</th></tr></thead>
      <tbody>{filas.map((f) => <tr key={f.nombre}><td>{f.nombre}</td><td>{formatearNumero(f.a)} {f.u}</td><td><strong>{formatearNumero(f.b)} {f.u}</strong></td></tr>)}</tbody>
    </table>
  );
}

/** Revisión semanal del plan adaptativo (pantalla Mi objetivo). */
export function RevisionSemanal({ alCambiar }: { alCambiar?: () => void }) {
  const r = useRevisionSemanal();
  const [confirmarFormula, setConfirmarFormula] = useState(false);
  const [hecho, setHecho] = useState<string | null>(null);

  if (r.estado === 'cargando') return <Cargando texto="Revisando tu gasto real…" filas={2} />;
  if (r.estado === 'error') return <ErrorCarga mensaje={r.error ?? ''} alReintentar={r.recargar} />;
  if (!r.revision) return null;
  const rev = r.revision;
  const e = rev.estimacion;

  return (
    <section className="seccion" aria-labelledby="revision-titulo">
      <h2 id="revision-titulo" className="seccion-titulo">Tu gasto real</h2>
      <AvisoAccion mensaje={r.errorAccion} alCerrar={r.limpiarError} />
      <div className="tarjeta">
        <p className="chico suave">
          Ahora tu plan usa {rev.planActual.fuenteGasto === 'medido' ? <strong>tu gasto medido</strong> : 'el gasto estimado por fórmula'}: {formatearNumero(rev.planActual.gasto)} kcal al día.
        </p>

        {rev.estado === 'propuesta' && rev.planPropuesto && (
          <>
            <p role="status">{rev.texto}</p>
            {e.confianza && <p className="chico suave">Confianza {CONFIANZA[e.confianza]}: {e.diasRegistrados} días con comidas completas y {e.pesajes} pesajes en las últimas 3 semanas.</p>}
            <Comparacion actual={rev.planActual} propuesto={rev.planPropuesto} />
            {rev.planPropuesto.avisos.map((a) => <p key={a.codigo} className="chico" role="note">{a.texto}</p>)}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-nutricion" disabled={r.ocupado} onClick={async () => { if (await r.aceptar()) { setHecho('Listo: tu meta se actualizó en toda la app.'); alCambiar?.(); } }}>Usar la nueva meta</button>
              <button type="button" className="btn btn-neutro" disabled={r.ocupado} onClick={async () => { if (await r.mantener()) setHecho('Mantienes tu meta. Volvemos a revisar en una semana.'); }}>Mantener mi meta</button>
            </div>
          </>
        )}

        {rev.estado === 'sin_cambio' && (
          <>
            <p role="status">{rev.texto}</p>
            <button type="button" className="btn btn-neutro" disabled={r.ocupado} onClick={async () => { if (await r.mantener()) setHecho('Perfecto. Volvemos a revisar en una semana.'); }}>Entendido</button>
          </>
        )}

        {rev.estado === 'sin_datos' && (
          <>
            <p>{rev.texto}</p>
            {e.estado === 'faltan_datos' && <ul className="chico" style={{ margin: 0, paddingLeft: 20 }}>
              <li>Días con comidas completas: {Math.min(e.diasRegistrados, MIN_DIAS_REGISTRADOS)} de {MIN_DIAS_REGISTRADOS}{e.diasIncompletos > 0 ? ` (${e.diasIncompletos} días con muy pocas calorías no cuentan)` : ''}</li>
              <li>Pesajes: {Math.min(e.pesajes, MIN_PESAJES)} de {MIN_PESAJES}, repartidos en 10 días o más</li>
            </ul>}
          </>
        )}

        {rev.estado === 'no_toca' && <p className="chico">Próxima revisión semanal: {rev.proximaRevision ? fechaCorta(rev.proximaRevision) : '—'}.</p>}

        {hecho && <p role="status" className="ok-texto">{hecho}</p>}

        {r.usaGastoMedido && (confirmarFormula ? (
          <Confirmar pregunta="¿Volver a calcular tu meta solo con la fórmula?" accion="Volver a la fórmula" alCancelar={() => setConfirmarFormula(false)}
            alConfirmar={async () => { setConfirmarFormula(false); if (await r.volverAFormula()) { setHecho('Tu meta vuelve a calcularse con la fórmula.'); alCambiar?.(); } }} />
        ) : (
          <button type="button" className="enlace" style={{ background: 'none', border: 'none', padding: 0, alignSelf: 'flex-start' }} onClick={() => setConfirmarFormula(true)}>Volver a usar solo la fórmula</button>
        ))}

        <p className="chico suave">Cómo funciona: con lo que comes y cómo cambia tu peso de tendencia calculamos cuánto gastas de verdad, y una vez por semana te proponemos ajustar la meta (máximo 250 kcal por semana, nunca bajo el mínimo seguro). Pésate en ayunas y anota tus comidas completas para que sea preciso.</p>
      </div>
      <GraficoTendencia titulo="Peso y tendencia (8 semanas)" serie={r.tendencia} vacio="Registra tu peso al menos 2 veces para ver tu tendencia." />
    </section>
  );
}

/** Aviso corto para Hoy cuando hay una propuesta pendiente. */
export function AvisoRevision() {
  const r = useRevisionSemanal();
  if (r.revision?.estado !== 'propuesta') return null;
  const d = r.revision.diferenciaKcal;
  return (
    <a href="#/objetivo" className="tarjeta" style={{ textDecoration: 'none', color: 'inherit' }}>
      <span className="etiqueta-area">Revisión semanal</span>
      <span>Según tus datos, conviene {d > 0 ? 'subir' : 'bajar'} tu meta {formatearNumero(Math.abs(d))} kcal. Revísalo en Mi objetivo.</span>
    </a>
  );
}
