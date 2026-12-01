import { useState } from 'react';
import { fechaCorta, formatearNumero } from '@nutri/core';
import type { Punto } from '@nutri/datos';

// Gráficos de evolución. Una serie por gráfico (el título la nombra, sin
// leyenda), marcas finas, línea de meta punteada, tooltip al pasar el mouse o
// enfocar y tabla equivalente para lectores de pantalla.

const W = 340;
const H = 150;
const M = { izq: 36, der: 8, arr: 14, aba: 24 };

interface Props {
  titulo: string;
  puntos: Punto[];
  unidad: string;
  decimales?: number;
  meta?: number | null;
  etiquetaMeta?: string;
  vacio: string;
  color?: string;
  /** Formato de la fecha en el eje (día o semana). */
  porSemana?: boolean;
}

function useTabla() {
  const [ver, setVer] = useState(false);
  return { ver, alternar: () => setVer((v) => !v) };
}

function Tabla({ puntos, unidad, decimales = 0, porSemana }: Pick<Props, 'puntos' | 'unidad' | 'decimales' | 'porSemana'>) {
  return (
    <table className="tabla">
      <thead><tr><th scope="col">{porSemana ? 'Semana del' : 'Fecha'}</th><th scope="col">Valor</th></tr></thead>
      <tbody>{puntos.map((p) => <tr key={p.fecha}><td>{fechaCorta(p.fecha)}</td><td>{formatearNumero(p.valor, decimales)} {unidad}</td></tr>)}</tbody>
    </table>
  );
}

/** Redondea hacia arriba a 1, 2, 2,5 o 5 × 10ⁿ para que el eje sea legible. */
function techoRedondo(v: number): number {
  const p = 10 ** Math.floor(Math.log10(Math.max(v, 1)));
  const f = [1, 2, 2.5, 5, 10].find((x) => x * p >= v) ?? 10;
  return f * p;
}

function escala(puntos: Punto[], meta: number | null | undefined, desdeCero: boolean) {
  const vals = puntos.map((p) => p.valor).concat(meta ? [meta] : []);
  let min = desdeCero ? 0 : Math.min(...vals);
  let max = Math.max(...vals, 1);
  if (!desdeCero) {
    const pad = Math.max(0.5, (max - min) * 0.15);
    min -= pad;
    max += pad;
  } else max = techoRedondo(max * 1.05);
  return { min, max, y: (v: number) => M.arr + ((max - v) * (H - M.arr - M.aba)) / (max - min || 1) };
}

function Eje({ min, max, y, decimales = 0 }: { min: number; max: number; y: (v: number) => number; decimales?: number }) {
  return (
    <>
      {[min, (min + max) / 2, max].map((v) => (
        <g key={v}>
          <line x1={M.izq} x2={W - M.der} y1={y(v)} y2={y(v)} stroke="var(--c-separador)" strokeWidth={1} />
          <text x={M.izq - 6} y={y(v) + 4} textAnchor="end" fontSize={11} fill="var(--c-tintaSuave)">{formatearNumero(v, decimales)}</text>
        </g>
      ))}
    </>
  );
}

export function GraficoLinea({ titulo, puntos, unidad, decimales = 1, vacio, color = 'var(--c-tinta)', porSemana }: Props) {
  const [activo, setActivo] = useState<number | null>(null);
  const t = useTabla();
  if (puntos.length < 2) return <section className="seccion"><h3 className="seccion-titulo" style={{ fontSize: 18 }}>{titulo}</h3><p className="vacio-punteado">{vacio}</p></section>;
  const { min, max, y } = escala(puntos, null, false);
  const x = (i: number) => M.izq + (i * (W - M.izq - M.der)) / (puntos.length - 1);
  const p0 = puntos[0]!;
  const pn = puntos.at(-1)!;
  const cambio = pn.valor - p0.valor;
  const p = activo === null ? null : puntos[activo];
  return (
    <section className="seccion">
      <div className="seccion-cab"><h3 className="seccion-titulo" style={{ fontSize: 18 }}>{titulo}</h3>
        <span className="meta">{cambio === 0 ? 'sin cambio' : `${cambio < 0 ? '−' : '+'}${formatearNumero(Math.abs(cambio), decimales)} ${unidad}`}</span></div>
      <div className="grafico" onMouseLeave={() => setActivo(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${titulo}: de ${formatearNumero(p0.valor, decimales)} a ${formatearNumero(pn.valor, decimales)} ${unidad}`}>
          <Eje min={min} max={max} y={y} decimales={decimales} />
          <text x={M.izq} y={H - 6} fontSize={11} fill="var(--c-tintaSuave)">{fechaCorta(p0.fecha)}</text>
          <text x={W - M.der} y={H - 6} fontSize={11} textAnchor="end" fill="var(--c-tintaSuave)">{fechaCorta(pn.fecha)}</text>
          {activo !== null && <line x1={x(activo)} x2={x(activo)} y1={M.arr} y2={H - M.aba} stroke="var(--c-linea)" />}
          <polyline fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" points={puntos.map((q, i) => `${x(i)},${y(q.valor)}`).join(' ')} />
          {puntos.map((q, i) => (
            <g key={q.fecha}>
              <circle cx={x(i)} cy={y(q.valor)} r={4} fill={color} stroke="var(--c-superficie)" strokeWidth={2} />
              <circle cx={x(i)} cy={y(q.valor)} r={14} fill="transparent" tabIndex={0} aria-label={`${fechaCorta(q.fecha)}: ${formatearNumero(q.valor, decimales)} ${unidad}`}
                onMouseEnter={() => setActivo(i)} onFocus={() => setActivo(i)} onBlur={() => setActivo(null)} />
            </g>
          ))}
        </svg>
        {p && activo !== null && <span className="tip" style={{ left: `${(x(activo) / W) * 100}%`, top: `${(y(p.valor) / H) * 100}%` }}>{fechaCorta(p.fecha)} · {formatearNumero(p.valor, decimales)} {unidad}</span>}
      </div>
      <button type="button" className="enlace" style={{ background: 'none', border: 'none', padding: 0 }} aria-expanded={t.ver} onClick={t.alternar}>{t.ver ? 'Ocultar tabla' : 'Ver como tabla'}</button>
      {t.ver && <Tabla puntos={puntos} unidad={unidad} decimales={decimales} porSemana={porSemana} />}
    </section>
  );
}

export function GraficoBarras({ titulo, puntos, unidad, decimales = 0, meta, etiquetaMeta = 'Meta', vacio, color = 'var(--c-nutricion)', porSemana }: Props) {
  const [activo, setActivo] = useState<number | null>(null);
  const t = useTabla();
  if (!puntos.some((p) => p.valor > 0)) return <section className="seccion"><h3 className="seccion-titulo" style={{ fontSize: 18 }}>{titulo}</h3><p className="vacio-punteado">{vacio}</p></section>;
  const { min, max, y } = escala(puntos, meta, true);
  const paso = (W - M.izq - M.der) / puntos.length;
  const ancho = Math.max(4, paso - 2); // 2 px de separación entre barras
  const conDatos = puntos.filter((p) => p.valor > 0);
  const promedio = conDatos.reduce((a, b) => a + b.valor, 0) / Math.max(1, conDatos.length);
  const p = activo === null ? null : puntos[activo];
  return (
    <section className="seccion">
      <div className="seccion-cab"><h3 className="seccion-titulo" style={{ fontSize: 18 }}>{titulo}</h3>
        <span className="meta">promedio {formatearNumero(promedio, decimales)} {unidad}</span></div>
      <div className="grafico" onMouseLeave={() => setActivo(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${titulo}: promedio ${formatearNumero(promedio, decimales)} ${unidad}${meta ? `, ${etiquetaMeta.toLowerCase()} ${formatearNumero(meta, decimales)}` : ''}`}>
          <Eje min={min} max={max} y={y} decimales={decimales} />
          {puntos.map((q, i) => {
            const alto = y(min) - y(q.valor);
            return (
              <g key={q.fecha}>
                {q.valor > 0 && <path d={`M${M.izq + i * paso + 1},${y(min)} v${-Math.max(0, alto - 4)} q0,-4 4,-4 h${ancho - 8} q4,0 4,4 v${Math.max(0, alto - 4)} z`} fill={color} opacity={activo === null || activo === i ? 1 : 0.55} />}
                <rect x={M.izq + i * paso} y={M.arr} width={paso} height={H - M.arr - M.aba} fill="transparent" tabIndex={0}
                  aria-label={`${fechaCorta(q.fecha)}: ${formatearNumero(q.valor, decimales)} ${unidad}`} onMouseEnter={() => setActivo(i)} onFocus={() => setActivo(i)} onBlur={() => setActivo(null)} />
              </g>
            );
          })}
          {meta ? (
            <g>
              <line x1={M.izq} x2={W - M.der} y1={y(meta)} y2={y(meta)} stroke="var(--c-tinta)" strokeWidth={1.5} strokeDasharray="4 3" />
              <text x={W - M.der} y={y(meta) - 4} fontSize={11} textAnchor="end" fill="var(--c-tinta)">{etiquetaMeta} {formatearNumero(meta, decimales)}</text>
            </g>
          ) : null}
          <text x={M.izq} y={H - 6} fontSize={11} fill="var(--c-tintaSuave)">{fechaCorta(puntos[0]!.fecha)}</text>
          <text x={W - M.der} y={H - 6} fontSize={11} textAnchor="end" fill="var(--c-tintaSuave)">{fechaCorta(puntos.at(-1)!.fecha)}</text>
        </svg>
        {p && activo !== null && <span className="tip" style={{ left: `${((M.izq + (activo + 0.5) * paso) / W) * 100}%`, top: `${(y(Math.max(p.valor, min)) / H) * 100}%` }}>{fechaCorta(p.fecha)} · {formatearNumero(p.valor, decimales)} {unidad}</span>}
      </div>
      <button type="button" className="enlace" style={{ background: 'none', border: 'none', padding: 0 }} aria-expanded={t.ver} onClick={t.alternar}>{t.ver ? 'Ocultar tabla' : 'Ver como tabla'}</button>
      {t.ver && <Tabla puntos={puntos} unidad={unidad} decimales={decimales} porSemana={porSemana} />}
    </section>
  );
}

export interface PuntoPesaje {
  fecha: string;
  pesoKg: number | null;
  tendencia: number;
}

/** Peso diario (puntos claros) y tendencia suavizada (línea): la tendencia es la que importa. */
export function GraficoTendencia({ titulo, serie, vacio }: { titulo: string; serie: PuntoPesaje[]; vacio: string }) {
  const [activo, setActivo] = useState<number | null>(null);
  const t = useTabla();
  const pesajes = serie.filter((p) => p.pesoKg !== null);
  if (pesajes.length < 2) return <section className="seccion"><h3 className="seccion-titulo" style={{ fontSize: 18 }}>{titulo}</h3><p className="vacio-punteado">{vacio}</p></section>;
  const valores = serie.flatMap((p) => [p.tendencia, ...(p.pesoKg === null ? [] : [p.pesoKg])]).map((v, i) => ({ fecha: String(i), valor: v }));
  const { min, max, y } = escala(valores, null, false);
  const x = (i: number) => M.izq + (i * (W - M.izq - M.der)) / Math.max(1, serie.length - 1);
  const p0 = serie[0]!;
  const pn = serie.at(-1)!;
  const cambio = Math.round((pn.tendencia - p0.tendencia) * 10) / 10;
  const p = activo === null ? null : serie[activo];
  return (
    <section className="seccion">
      <div className="seccion-cab"><h3 className="seccion-titulo" style={{ fontSize: 18 }}>{titulo}</h3>
        <span className="meta">Tendencia {cambio === 0 ? 'estable' : `${cambio < 0 ? '−' : '+'}${formatearNumero(Math.abs(cambio), 1)} kg`}</span></div>
      <div className="grafico" onMouseLeave={() => setActivo(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${titulo}: tendencia de ${formatearNumero(p0.tendencia, 1)} a ${formatearNumero(pn.tendencia, 1)} kg`}>
          <Eje min={min} max={max} y={y} decimales={1} />
          <text x={M.izq} y={H - 6} fontSize={11} fill="var(--c-tintaSuave)">{fechaCorta(p0.fecha)}</text>
          <text x={W - M.der} y={H - 6} fontSize={11} textAnchor="end" fill="var(--c-tintaSuave)">{fechaCorta(pn.fecha)}</text>
          {activo !== null && <line x1={x(activo)} x2={x(activo)} y1={M.arr} y2={H - M.aba} stroke="var(--c-linea)" />}
          {serie.map((q, i) => q.pesoKg === null ? null : <circle key={q.fecha} cx={x(i)} cy={y(q.pesoKg)} r={3} fill="var(--c-tintaSuave)" opacity={0.55} />)}
          <polyline fill="none" stroke="var(--c-nutricion)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" points={serie.map((q, i) => `${x(i)},${y(q.tendencia)}`).join(' ')} />
          {serie.map((q, i) => q.pesoKg === null ? null : (
            <circle key={`f-${q.fecha}`} cx={x(i)} cy={y(q.tendencia)} r={12} fill="transparent" tabIndex={0}
              aria-label={`${fechaCorta(q.fecha)}: pesaje ${formatearNumero(q.pesoKg, 1)} kg, tendencia ${formatearNumero(q.tendencia, 1)} kg`}
              onMouseEnter={() => setActivo(i)} onFocus={() => setActivo(i)} onBlur={() => setActivo(null)} />
          ))}
        </svg>
        {p && activo !== null && <span className="tip" style={{ left: `${(x(activo) / W) * 100}%`, top: `${(y(p.tendencia) / H) * 100}%` }}>{fechaCorta(p.fecha)} · {p.pesoKg === null ? '' : `pesaje ${formatearNumero(p.pesoKg, 1)} · `}tendencia {formatearNumero(p.tendencia, 1)} kg</span>}
      </div>
      <p className="meta">Puntos: tus pesajes. Línea: tendencia suavizada, que descuenta los cambios de agua y sal del día a día.</p>
      <button type="button" className="enlace" style={{ background: 'none', border: 'none', padding: 0 }} aria-expanded={t.ver} onClick={t.alternar}>{t.ver ? 'Ocultar tabla' : 'Ver como tabla'}</button>
      {t.ver && (
        <table className="tabla">
          <thead><tr><th scope="col">Fecha</th><th scope="col">Pesaje</th><th scope="col">Tendencia</th></tr></thead>
          <tbody>{pesajes.map((q) => <tr key={q.fecha}><td>{fechaCorta(q.fecha)}</td><td>{formatearNumero(q.pesoKg!, 1)} kg</td><td>{formatearNumero(q.tendencia, 1)} kg</td></tr>)}</tbody>
        </table>
      )}
    </section>
  );
}
