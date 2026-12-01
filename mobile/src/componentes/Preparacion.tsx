import { View } from 'react-native';
import { formatearNumero, MARGEN_ERROR_GRASA, type Composicion, type Preparacion as Prep } from '@nutri/core';
import { Barra, color as c, CONDENSADA, s, T } from '../ui';
import { GraficoLinea } from './Graficos';

const COLOR = { alta: c.nutricion, media: c.entreno, baja: c.error } as const;

/** Preparación de hoy. `compacta`: solo el aviso cuando conviene bajar la intensidad. */
export function TarjetaPreparacion({ p, compacta }: { p: Prep; compacta?: boolean }) {
  if (compacta) {
    if (p.estado !== 'ok' || p.nivel === 'alta') return null;
    return (
      <View accessible accessibilityLabel={`${p.titulo}, ${p.puntaje} de 100. ${p.recomendacion}`} style={[s.tarjeta, { borderLeftWidth: 4, borderLeftColor: COLOR[p.nivel!] }]}>
        <T estilo={s.fuerte}>{p.titulo} ({p.puntaje}/100)</T>
        <T estilo={s.chico}>{p.recomendacion}</T>
      </View>
    );
  }
  return (
    <View style={s.tarjeta}>
      <View style={s.seccionCab}>
        <T estilo={s.seccionTitulo} accessibilityRole="header">Preparación de hoy</T>
        {p.puntaje !== null && <T estilo={{ fontSize: 28, fontFamily: CONDENSADA, color: COLOR[p.nivel!] }} accessibilityLabel={`${p.puntaje} de 100`}>{p.puntaje}<T estilo={[s.chico, s.suave]}>/100</T></T>}
      </View>
      {p.estado === 'ok' ? (
        <>
          <T accessibilityLiveRegion="polite"><T estilo={s.fuerte}>{p.titulo}.</T> {p.recomendacion}</T>
          {p.factores.map((f) => (
            <View key={f.id} style={{ gap: 4 }}>
              <T estilo={s.chico}><T estilo={[s.chico, s.fuerte]}>{f.nombre}</T> · {f.texto}</T>
              <Barra pct={f.puntaje} etiqueta={`${f.nombre}: ${f.puntaje} de 100`} />
            </View>
          ))}
          {p.faltan.length > 0 && <T estilo={s.meta}>Para afinarlo falta: {p.faltan.join(', ')}.</T>}
        </>
      ) : <T>{p.recomendacion}</T>}
      <T estilo={s.meta}>Guía aproximada con tu sueño, tu energía y tu carga de las últimas 4 semanas. No mide variabilidad cardíaca como una pulsera. Si sientes dolor o malestar, descansa y consulta a un profesional.</T>
    </View>
  );
}

/** Composición corporal estimada (Progreso). */
export function ComposicionCorporal({ serie, faltan, bascula = [] }: { serie: Composicion[]; faltan: string[]; bascula?: { fecha: string; valor: number }[] }) {
  const ultimaBascula = bascula.at(-1);
  const ultima = serie.at(-1);
  const Dato = ({ etq, valor }: { etq: string; valor: string }) => (
    <View><T estilo={[s.chico, s.suave]}>{etq}</T><T estilo={{ fontSize: 26, fontFamily: CONDENSADA, color: c.tinta }}>{valor}</T></View>
  );
  return (
    <View style={s.seccion}>
      <T estilo={s.seccionTitulo} accessibilityRole="header">Composición corporal</T>
      <View style={s.tarjeta}>
        {ultima ? (
          <>
            <View style={{ flexDirection: 'row', gap: 24, flexWrap: 'wrap' }}>
              <Dato etq="Grasa estimada" valor={`${formatearNumero(ultima.grasaPct, 1)} %`} />
              {ultima.magraKg !== null && <Dato etq="Masa magra" valor={`${formatearNumero(ultima.magraKg, 1)} kg`} />}
              {ultima.grasaKg !== null && <Dato etq="Grasa" valor={`${formatearNumero(ultima.grasaKg, 1)} kg`} />}
            </View>
            <T estilo={s.meta}>Estimación con el método de la Marina de EE.UU. (cintura, cuello, altura y, en mujeres, cadera). Margen de ±{MARGEN_ERROR_GRASA} puntos: úsala para ver la tendencia, no como un valor exacto.{ultima.magraKg === null ? ' Registra tu peso cerca de la fecha de la medición para ver la masa magra.' : ''}</T>
          </>
        ) : null}
        {ultimaBascula && <T estilo={s.chico}><T estilo={[s.chico, s.fuerte]}>Medido por tu báscula:</T> {formatearNumero(ultimaBascula.valor, 1)} %. Las básculas de bioimpedancia también tienen margen de error y varían con la hidratación.</T>}
        {!ultima && <T>Para estimar tu grasa corporal registra {faltan.length ? faltan.join(', ') : 'cintura y cuello'} en Medidas (abajo). Mide el cuello bajo la nuez, con la cinta horizontal.</T>}
      </View>
      {serie.length >= 2 && <GraficoLinea titulo="Grasa corporal estimada" puntos={serie.map((x) => ({ fecha: x.fecha, valor: x.grasaPct }))} unidad="%" colorSerie={c.entreno} vacio="" />}
      {bascula.length >= 2 && <GraficoLinea titulo="Grasa medida por báscula" puntos={bascula} unidad="%" colorSerie={c.tintaSuave} vacio="" />}
      {serie.filter((x) => x.magraKg !== null).length >= 2 && <GraficoLinea titulo="Masa magra estimada" puntos={serie.flatMap((x) => (x.magraKg === null ? [] : [{ fecha: x.fecha, valor: x.magraKg }]))} unidad="kg" colorSerie={c.nutricion} vacio="" />}
    </View>
  );
}
