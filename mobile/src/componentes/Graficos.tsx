import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Polyline, Text as SvgText } from 'react-native-svg';
import { fechaCorta, formatearNumero } from '@nutri/core';
import type { Punto } from '@nutri/datos';
import { color as c, CONDENSADA, Enlace, s, T } from '../ui';

// Gráficos nativos: una serie, línea de meta punteada, resumen accesible y
// tabla equivalente.

const W = 320;
const H = 140;
const M = { izq: 34, der: 6, arr: 14, aba: 20 };

interface Props { titulo: string; puntos: Punto[]; unidad: string; decimales?: number; meta?: number | null; etiquetaMeta?: string; vacio: string; colorSerie?: string }

function techo(v: number) {
  const p = 10 ** Math.floor(Math.log10(Math.max(v, 1)));
  return ([1, 2, 2.5, 5, 10].find((x) => x * p >= v) ?? 10) * p;
}

function Marco({ titulo, derecha, resumen, puntos, unidad, decimales = 0, children }: { titulo: string; derecha: string; resumen: string; puntos: Punto[]; unidad: string; decimales?: number; children: React.ReactNode }) {
  const [tabla, setTabla] = useState(false);
  return (
    <View style={[s.tarjeta, { gap: 8 }]}>
      <View style={s.seccionCab}>
        <Text accessibilityRole="header" style={{ fontSize: 18, fontFamily: CONDENSADA, color: c.tinta }}>{titulo}</Text>
        <T estilo={s.meta}>{derecha}</T>
      </View>
      <View accessible accessibilityRole="image" accessibilityLabel={resumen}>{children}</View>
      <Enlace texto={tabla ? 'Ocultar tabla' : 'Ver como tabla'} alPresionar={() => setTabla((v) => !v)} />
      {tabla && puntos.map((p) => (
        <View key={p.fecha} style={[s.fila, { minHeight: 36 }]}>
          <T estilo={s.chico}>{fechaCorta(p.fecha)}</T>
          <T estilo={[s.chico, s.fuerte]}>{formatearNumero(p.valor, decimales)} {unidad}</T>
        </View>
      ))}
    </View>
  );
}

const Vacio = ({ titulo, texto }: { titulo: string; texto: string }) => (
  <View style={[s.tarjeta, { gap: 8 }]}>
    <Text accessibilityRole="header" style={{ fontSize: 18, fontFamily: CONDENSADA, color: c.tinta }}>{titulo}</Text>
    <View style={s.vacioPunteado}><T estilo={[s.chico, s.suave]}>{texto}</T></View>
  </View>
);

export function GraficoLinea({ titulo, puntos, unidad, decimales = 1, vacio, colorSerie = c.tinta }: Props) {
  if (puntos.length < 2) return <Vacio titulo={titulo} texto={vacio} />;
  const vals = puntos.map((p) => p.valor);
  const pad = Math.max(0.5, (Math.max(...vals) - Math.min(...vals)) * 0.15);
  const min = Math.min(...vals) - pad;
  const max = Math.max(...vals) + pad;
  const x = (i: number) => M.izq + (i * (W - M.izq - M.der)) / (puntos.length - 1);
  const y = (v: number) => M.arr + ((max - v) * (H - M.arr - M.aba)) / (max - min);
  const p0 = puntos[0]!;
  const pn = puntos.at(-1)!;
  const cambio = pn.valor - p0.valor;
  return (
    <Marco titulo={titulo} derecha={cambio === 0 ? 'sin cambio' : `${cambio < 0 ? '−' : '+'}${formatearNumero(Math.abs(cambio), decimales)} ${unidad}`}
      resumen={`${titulo}: de ${formatearNumero(p0.valor, decimales)} a ${formatearNumero(pn.valor, decimales)} ${unidad}`} puntos={puntos} unidad={unidad} decimales={decimales}>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        {[min, (min + max) / 2, max].map((v) => (
          <Line key={v} x1={M.izq} x2={W - M.der} y1={y(v)} y2={y(v)} stroke={c.separador} strokeWidth={1} />
        ))}
        {[min, max].map((v) => <SvgText key={`t${v}`} x={M.izq - 4} y={y(v) + 4} fontSize={10} textAnchor="end" fill={c.tintaSuave}>{formatearNumero(v, decimales)}</SvgText>)}
        <SvgText x={M.izq} y={H - 4} fontSize={10} fill={c.tintaSuave}>{fechaCorta(p0.fecha)}</SvgText>
        <SvgText x={W - M.der} y={H - 4} fontSize={10} textAnchor="end" fill={c.tintaSuave}>{fechaCorta(pn.fecha)}</SvgText>
        <Polyline points={puntos.map((p, i) => `${x(i)},${y(p.valor)}`).join(' ')} fill="none" stroke={colorSerie} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {puntos.map((p, i) => <Circle key={p.fecha} cx={x(i)} cy={y(p.valor)} r={4} fill={colorSerie} stroke={c.superficie} strokeWidth={2} />)}
      </Svg>
    </Marco>
  );
}

export function GraficoBarras({ titulo, puntos, unidad, decimales = 0, meta, etiquetaMeta = 'Meta', vacio, colorSerie = c.nutricion }: Props) {
  const con = puntos.filter((p) => p.valor > 0);
  if (!con.length) return <Vacio titulo={titulo} texto={vacio} />;
  const max = techo(Math.max(...puntos.map((p) => p.valor), meta ?? 0) * 1.05);
  const y = (v: number) => M.arr + ((max - v) * (H - M.arr - M.aba)) / max;
  const paso = (W - M.izq - M.der) / puntos.length;
  const ancho = Math.max(4, paso - 2);
  const prom = con.reduce((a, b) => a + b.valor, 0) / con.length;
  return (
    <Marco titulo={titulo} derecha={`promedio ${formatearNumero(prom, decimales)} ${unidad}`}
      resumen={`${titulo}: promedio ${formatearNumero(prom, decimales)} ${unidad}${meta ? `, ${etiquetaMeta.toLowerCase()} ${formatearNumero(meta, decimales)}` : ''}`} puntos={puntos} unidad={unidad} decimales={decimales}>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        {[0, max / 2, max].map((v) => (
          <Line key={v} x1={M.izq} x2={W - M.der} y1={y(v)} y2={y(v)} stroke={c.separador} strokeWidth={1} />
        ))}
        {[0, max].map((v) => <SvgText key={`t${v}`} x={M.izq - 4} y={y(v) + 4} fontSize={10} textAnchor="end" fill={c.tintaSuave}>{formatearNumero(v, decimales)}</SvgText>)}
        {puntos.map((p, i) => {
          const alto = y(0) - y(p.valor);
          if (p.valor <= 0) return null;
          return <Path key={p.fecha} d={`M${M.izq + i * paso + 1},${y(0)} v${-Math.max(0, alto - 4)} q0,-4 4,-4 h${ancho - 8} q4,0 4,4 v${Math.max(0, alto - 4)} z`} fill={colorSerie} />;
        })}
        {meta ? (
          <>
            <Line x1={M.izq} x2={W - M.der} y1={y(meta)} y2={y(meta)} stroke={c.tinta} strokeWidth={1.5} strokeDasharray="4 3" />
            <SvgText x={W - M.der} y={y(meta) - 4} fontSize={10} textAnchor="end" fill={c.tinta}>{etiquetaMeta} {formatearNumero(meta, decimales)}</SvgText>
          </>
        ) : null}
        <SvgText x={M.izq} y={H - 4} fontSize={10} fill={c.tintaSuave}>{fechaCorta(puntos[0]!.fecha)}</SvgText>
        <SvgText x={W - M.der} y={H - 4} fontSize={10} textAnchor="end" fill={c.tintaSuave}>{fechaCorta(puntos.at(-1)!.fecha)}</SvgText>
      </Svg>
    </Marco>
  );
}

export interface PuntoPesaje { fecha: string; pesoKg: number | null; tendencia: number }

/** Pesajes (puntos claros) y tendencia suavizada (línea). */
export function GraficoTendencia({ titulo, serie, vacio }: { titulo: string; serie: PuntoPesaje[]; vacio: string }) {
  const pesajes = serie.filter((p) => p.pesoKg !== null);
  if (pesajes.length < 2) return <Vacio titulo={titulo} texto={vacio} />;
  const vals = serie.flatMap((p) => [p.tendencia, ...(p.pesoKg === null ? [] : [p.pesoKg])]);
  const pad = Math.max(0.5, (Math.max(...vals) - Math.min(...vals)) * 0.15);
  const min = Math.min(...vals) - pad;
  const max = Math.max(...vals) + pad;
  const x = (i: number) => M.izq + (i * (W - M.izq - M.der)) / Math.max(1, serie.length - 1);
  const y = (v: number) => M.arr + ((max - v) * (H - M.arr - M.aba)) / (max - min);
  const p0 = serie[0]!;
  const pn = serie.at(-1)!;
  const cambio = Math.round((pn.tendencia - p0.tendencia) * 10) / 10;
  return (
    <Marco titulo={titulo} derecha={`tendencia ${cambio === 0 ? 'estable' : `${cambio < 0 ? '−' : '+'}${formatearNumero(Math.abs(cambio), 1)} kg`}`}
      resumen={`${titulo}: tendencia de ${formatearNumero(p0.tendencia, 1)} a ${formatearNumero(pn.tendencia, 1)} kg`}
      puntos={pesajes.map((p) => ({ fecha: p.fecha, valor: p.pesoKg! }))} unidad="kg" decimales={1}>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        {[min, (min + max) / 2, max].map((v) => <Line key={v} x1={M.izq} x2={W - M.der} y1={y(v)} y2={y(v)} stroke={c.separador} strokeWidth={1} />)}
        {[min, max].map((v) => <SvgText key={`t${v}`} x={M.izq - 4} y={y(v) + 4} fontSize={10} textAnchor="end" fill={c.tintaSuave}>{formatearNumero(v, 1)}</SvgText>)}
        <SvgText x={M.izq} y={H - 4} fontSize={10} fill={c.tintaSuave}>{fechaCorta(p0.fecha)}</SvgText>
        <SvgText x={W - M.der} y={H - 4} fontSize={10} textAnchor="end" fill={c.tintaSuave}>{fechaCorta(pn.fecha)}</SvgText>
        {serie.map((p, i) => (p.pesoKg === null ? null : <Circle key={p.fecha} cx={x(i)} cy={y(p.pesoKg)} r={3} fill={c.tintaSuave} opacity={0.55} />))}
        <Polyline points={serie.map((p, i) => `${x(i)},${y(p.tendencia)}`).join(' ')} fill="none" stroke={c.nutricion} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      </Svg>
      <T estilo={s.meta}>Puntos: tus pesajes. Línea: tendencia suavizada, sin los cambios de agua y sal del día a día.</T>
    </Marco>
  );
}
