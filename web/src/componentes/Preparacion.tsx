import { fechaCorta, formatearNumero, MARGEN_ERROR_GRASA, type Composicion, type Preparacion as Prep } from '@nutri/core';
import { Barra } from './comunes';
import { GraficoLinea } from './Graficos';

const COLOR = { alta: 'var(--c-nutricion)', media: 'var(--c-entreno)', baja: 'var(--c-error)' } as const;

/** Preparación de hoy (Hoy, Entrenar). `compacta` muestra solo el aviso cuando conviene bajar la intensidad. */
export function TarjetaPreparacion({ p, compacta }: { p: Prep; compacta?: boolean }) {
  if (compacta) {
    if (p.estado !== 'ok' || p.nivel === 'alta') return null;
    return (
      <section className="tarjeta" aria-label="Preparación de hoy" style={{ borderLeft: `4px solid ${COLOR[p.nivel!]}` }}>
        <strong>{p.titulo} ({p.puntaje}/100)</strong>
        <p className="chico">{p.recomendacion}</p>
      </section>
    );
  }
  return (
    <section className="tarjeta" aria-labelledby="prep-titulo">
      <div className="seccion-cab">
        <h2 id="prep-titulo" className="seccion-titulo">Preparación de hoy</h2>
        {p.puntaje !== null && <span className="cifra" style={{ fontSize: 28, color: COLOR[p.nivel!] }}>{p.puntaje}<span className="chico suave">/100</span></span>}
      </div>
      {p.estado === 'ok' ? (
        <>
          <p role="status"><strong>{p.titulo}.</strong> {p.recomendacion}</p>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
            {p.factores.map((f) => (
              <li key={f.id} className="seccion" style={{ gap: 4 }}>
                <span className="chico"><strong>{f.nombre}</strong> · {f.texto}</span>
                <Barra pct={f.puntaje} etiqueta={`${f.nombre}: ${f.puntaje} de 100`} />
              </li>
            ))}
          </ul>
          {p.faltan.length > 0 && <p className="meta">Para afinarlo falta: {p.faltan.join(', ')}.</p>}
        </>
      ) : <p>{p.recomendacion}</p>}
      <p className="meta">Guía aproximada con tu sueño, tu energía y tu carga de las últimas 4 semanas. No mide variabilidad cardíaca como una pulsera. Si sientes dolor o malestar, descansa y consulta a un profesional.</p>
    </section>
  );
}

/** Composición corporal estimada (Progreso). */
export function ComposicionCorporal({ serie, faltan, bascula = [] }: { serie: Composicion[]; faltan: string[]; bascula?: { fecha: string; valor: number }[] }) {
  const ultimaBascula = bascula.at(-1);
  const ultima = serie.at(-1);
  return (
    <section className="seccion" aria-labelledby="comp-titulo">
      <h2 id="comp-titulo" className="seccion-titulo">Composición corporal</h2>
      <div className="tarjeta">
        {ultima ? (
          <>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
              <div><div className="etq chico suave">Grasa estimada</div><div className="cifra" style={{ fontSize: 28 }}>{formatearNumero(ultima.grasaPct, 1)} %</div></div>
              {ultima.magraKg !== null && <div><div className="etq chico suave">Masa magra</div><div className="cifra" style={{ fontSize: 28 }}>{formatearNumero(ultima.magraKg, 1)} kg</div></div>}
              {ultima.grasaKg !== null && <div><div className="etq chico suave">Grasa</div><div className="cifra" style={{ fontSize: 28 }}>{formatearNumero(ultima.grasaKg, 1)} kg</div></div>}
            </div>
            <p className="meta">Estimación con el método de la Marina de EE.UU. (cintura, cuello, altura y, en mujeres, cadera). Margen de ±{MARGEN_ERROR_GRASA} puntos: úsala para ver la tendencia, no como un valor exacto.{ultima.magraKg === null ? ' Registra tu peso cerca de la fecha de la medición para ver la masa magra.' : ''}</p>
          </>
        ) : null}
        {ultimaBascula && <p className="chico"><strong>Medido por tu báscula:</strong> {formatearNumero(ultimaBascula.valor, 1)} % ({fechaCorta(ultimaBascula.fecha)}). Las básculas de bioimpedancia también tienen margen de error y varían con la hidratación.</p>}
        {!ultima && (
          <p>Para estimar tu grasa corporal registra {faltan.length ? faltan.join(', ') : 'cintura y cuello'} en Medidas (abajo). Mide el cuello bajo la nuez, con la cinta horizontal.</p>
        )}
      </div>
      {bascula.length >= 2 && <div className="tarjeta"><GraficoLinea titulo="Grasa medida por báscula" puntos={bascula} unidad="%" vacio="" color="var(--c-tintaSuave)" /></div>}
      {serie.length >= 2 && (
        <>
          <div className="tarjeta"><GraficoLinea titulo="Grasa corporal estimada" puntos={serie.map((x) => ({ fecha: x.fecha, valor: x.grasaPct }))} unidad="%" vacio="" color="var(--c-entreno)" /></div>
          {serie.filter((x) => x.magraKg !== null).length >= 2 && (
            <div className="tarjeta"><GraficoLinea titulo="Masa magra estimada" puntos={serie.flatMap((x) => (x.magraKg === null ? [] : [{ fecha: x.fecha, valor: x.magraKg }]))} unidad="kg" vacio="" color="var(--c-nutricion)" /></div>
          )}
        </>
      )}
    </section>
  );
}
