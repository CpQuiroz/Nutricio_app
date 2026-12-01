import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { fechaCorta, formatearNumero, MIN_DIAS_REGISTRADOS, MIN_PESAJES, type Plan } from '@nutri/core';
import { useRevisionSemanal } from '@nutri/datos';
import { AvisoAccion, Boton, Cargando, color as c, Confirmar, Enlace, ErrorCarga, s, T, useIr } from '../ui';
import { GraficoTendencia } from './Graficos';

function Comparacion({ actual, propuesto }: { actual: Plan; propuesto: Plan }) {
  const filas = [
    { nombre: 'Calorías', a: actual.kcalObjetivo, b: propuesto.kcalObjetivo, u: 'kcal' },
    { nombre: 'Proteína', a: actual.proteinaG, b: propuesto.proteinaG, u: 'g' },
    { nombre: 'Carbohidratos', a: actual.carbosG, b: propuesto.carbosG, u: 'g' },
    { nombre: 'Grasas', a: actual.grasasG, b: propuesto.grasasG, u: 'g' },
  ];
  return (
    <View>
      {filas.map((f, i) => (
        <View key={f.nombre} accessible accessibilityLabel={`${f.nombre}: ahora ${formatearNumero(f.a)} ${f.u}, propuesta ${formatearNumero(f.b)} ${f.u}`} style={[s.fila, { minHeight: 40 }, i === 0 && s.sinBorde]}>
          <T estilo={s.chico}>{f.nombre}</T>
          <T estilo={s.chico}>{formatearNumero(f.a)} → <T estilo={[s.chico, s.fuerte]}>{formatearNumero(f.b)} {f.u}</T></T>
        </View>
      ))}
    </View>
  );
}

/** Revisión semanal del plan adaptativo (pantalla Mi objetivo). */
export function RevisionSemanal({ alCambiar }: { alCambiar?: () => void }) {
  const r = useRevisionSemanal();
  const [confirmar, setConfirmar] = useState(false);
  const [hecho, setHecho] = useState<string | null>(null);
  if (r.estado === 'cargando') return <Cargando texto="Revisando tu gasto real…" />;
  if (r.estado === 'error') return <ErrorCarga mensaje={r.error ?? ''} alReintentar={r.recargar} />;
  if (!r.revision) return null;
  const rev = r.revision;
  const e = rev.estimacion;

  return (
    <View style={s.seccion}>
      <T estilo={s.seccionTitulo} accessibilityRole="header">Tu gasto real</T>
      <AvisoAccion mensaje={r.errorAccion} alCerrar={r.limpiarError} />
      <View style={s.tarjeta}>
        <T estilo={[s.chico, s.suave]}>Ahora tu plan usa {rev.planActual.fuenteGasto === 'medido' ? 'tu gasto medido' : 'el gasto estimado por fórmula'}: {formatearNumero(rev.planActual.gasto)} kcal al día.</T>

        {rev.estado === 'propuesta' && rev.planPropuesto && (
          <>
            <T accessibilityLiveRegion="polite">{rev.texto}</T>
            {e.confianza && <T estilo={[s.chico, s.suave]}>Confianza {e.confianza}: {e.diasRegistrados} días con comidas completas y {e.pesajes} pesajes en las últimas 3 semanas.</T>}
            <Comparacion actual={rev.planActual} propuesto={rev.planPropuesto} />
            {rev.planPropuesto.avisos.map((a) => <T key={a.codigo} estilo={s.chico}>{a.texto}</T>)}
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Boton texto="Usar la nueva meta" variante="nutricion" desactivado={r.ocupado} alPresionar={async () => { if (await r.aceptar()) { setHecho('Listo: tu meta se actualizó en toda la app.'); alCambiar?.(); } }} />
              <Boton texto="Mantener mi meta" variante="neutro" desactivado={r.ocupado} alPresionar={async () => { if (await r.mantener()) setHecho('Mantienes tu meta. Volvemos a revisar en una semana.'); }} />
            </View>
          </>
        )}

        {rev.estado === 'sin_cambio' && (
          <>
            <T accessibilityLiveRegion="polite">{rev.texto}</T>
            <Boton texto="Entendido" variante="neutro" desactivado={r.ocupado} alPresionar={async () => { if (await r.mantener()) setHecho('Perfecto. Volvemos a revisar en una semana.'); }} />
          </>
        )}

        {rev.estado === 'sin_datos' && (
          <>
            <T>{rev.texto}</T>
            {e.estado === 'faltan_datos' && (
              <>
                <T estilo={s.chico}>• Días con comidas completas: {Math.min(e.diasRegistrados, MIN_DIAS_REGISTRADOS)} de {MIN_DIAS_REGISTRADOS}{e.diasIncompletos > 0 ? ` (${e.diasIncompletos} días con muy pocas calorías no cuentan)` : ''}</T>
                <T estilo={s.chico}>• Pesajes: {Math.min(e.pesajes, MIN_PESAJES)} de {MIN_PESAJES}, repartidos en 10 días o más</T>
              </>
            )}
          </>
        )}

        {rev.estado === 'no_toca' && <T estilo={s.chico}>Próxima revisión semanal: {rev.proximaRevision ? fechaCorta(rev.proximaRevision) : '—'}.</T>}
        {hecho && <T accessibilityLiveRegion="polite" estilo={s.ok}>{hecho}</T>}

        {r.usaGastoMedido && (confirmar ? (
          <Confirmar pregunta="¿Volver a calcular tu meta solo con la fórmula?" alCancelar={() => setConfirmar(false)}
            alConfirmar={async () => { setConfirmar(false); if (await r.volverAFormula()) { setHecho('Tu meta vuelve a calcularse con la fórmula.'); alCambiar?.(); } }} />
        ) : <Enlace texto="Volver a usar solo la fórmula" alPresionar={() => setConfirmar(true)} />)}

        <T estilo={[s.chico, s.suave]}>Cómo funciona: con lo que comes y cómo cambia tu peso de tendencia calculamos cuánto gastas de verdad, y una vez por semana te proponemos ajustar la meta (máximo 250 kcal por semana, nunca bajo el mínimo seguro). Pésate en ayunas y anota tus comidas completas para que sea preciso.</T>
      </View>
      <GraficoTendencia titulo="Peso y tendencia (8 semanas)" serie={r.tendencia} vacio="Registra tu peso al menos 2 veces para ver tu tendencia." />
    </View>
  );
}

/** Aviso corto para Hoy cuando hay una propuesta pendiente. */
export function AvisoRevision() {
  const r = useRevisionSemanal();
  const ir = useIr();
  if (r.revision?.estado !== 'propuesta') return null;
  const d = r.revision.diferenciaKcal;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Revisión semanal: conviene ${d > 0 ? 'subir' : 'bajar'} tu meta ${formatearNumero(Math.abs(d))} kcal. Abrir Mi objetivo.`}
      onPress={() => ir('objetivo')} style={[s.tarjeta, { minHeight: 56, borderWidth: 1, borderColor: c.nutricion }]}>
      <T estilo={s.etiqueta}>Revisión semanal</T>
      <T estilo={s.chico}>Según tus datos, conviene {d > 0 ? 'subir' : 'bajar'} tu meta {formatearNumero(Math.abs(d))} kcal. Toca para revisarlo.</T>
    </Pressable>
  );
}
