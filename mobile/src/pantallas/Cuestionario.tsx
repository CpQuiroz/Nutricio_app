import { Pressable, Text, View } from 'react-native';
import { formatearNumero, LIMITES, NOMBRES_SEMANA, repartirDias, type Pregunta } from '@nutri/core';
import { useCuestionario } from '@nutri/datos';
import { AvisoAccion, Barra, Boton, Cargando, color as c, CONDENSADA, ErrorCarga, s, Segmentado, Stepper, SubCabecera, T, useIr } from '../ui';

export function Cuestionario() {
  const q = useCuestionario();
  const ir = useIr();

  if (q.estado !== 'listo' || !q.resp) {
    return (
      <View style={s.pantalla}>
        <SubCabecera volver="objetivo" nombreVolver="Mi objetivo" titulo="Cuestionario" />
        {q.estado === 'error' ? <ErrorCarga mensaje={q.error ?? ''} alReintentar={q.recargar} /> : <Cargando texto="Preparando el cuestionario…" />}
      </View>
    );
  }
  if (q.listo) {
    return (
      <View style={s.pantalla}>
        <SubCabecera volver="objetivo" nombreVolver="Mi objetivo" titulo="Tu plan está listo" />
        <View style={s.tarjeta}>
          <T accessibilityLiveRegion="polite" estilo={s.ok}>Guardamos tu perfil, tu plan de alimentación y tu programa.</T>
          <T>Armamos tu semana de comidas con recetas que calzan con tu dieta. Puedes cambiar cualquier comida.</T>
          <Boton texto="Ver mi plan de comidas" variante="nutricion" alPresionar={() => ir('plan')} />
          <Boton texto="Ver mi entreno" variante="bordeEntreno" alPresionar={() => ir('entrenar')} />
        </View>
      </View>
    );
  }

  const { paso, total, resp } = q;
  const enDatos = paso === 0;
  const enResultado = paso === total - 1;
  const bloque = !enDatos && !enResultado ? q.pasos[paso - 1]! : null;
  const errores = Object.values(q.errores);
  const etq = { fontSize: 12, color: c.oscuroTexto } as const;
  const dato = { fontSize: 20, fontWeight: '700', color: c.blanco } as const;

  return (
    <View style={s.pantalla}>
      <SubCabecera volver="objetivo" nombreVolver="Mi objetivo" titulo={enDatos ? 'Tus datos' : enResultado ? 'Tu recomendación' : bloque!.titulo} meta={`Paso ${paso + 1} de ${total}`} />
      <Barra pct={Math.round(((paso + 1) / total) * 100)} etiqueta="Avance del cuestionario" />
      <AvisoAccion mensaje={q.errorAccion} alCerrar={q.limpiarError} />

      {enDatos && (
        <View style={s.seccion}>
          <T estilo={[s.chico, s.suave]}>Con esto calculamos cuánto gastas al día.</T>
          <View style={s.lista}>
            {([['pesoKg', 'Peso', 'kg', 0.5], ['alturaCm', 'Altura', 'cm', 1], ['edad', 'Edad', 'años', 1]] as const).map(([k, nombre, unidad, d], i) => (
              <View key={k} style={[s.fila, i === 0 && s.sinBorde]}>
                <T>{nombre}</T>
                <Stepper etiqueta={nombre.toLowerCase()} valor={formatearNumero(resp.datos[k], resp.datos[k] % 1 ? 1 : 0)} unidad={unidad}
                  alRestar={() => q.cambiarDato({ [k]: Math.max(LIMITES[k].min, resp.datos[k] - d) })} alSumar={() => q.cambiarDato({ [k]: Math.min(LIMITES[k].max, resp.datos[k] + d) })}
                  puedeRestar={resp.datos[k] > LIMITES[k].min} puedeSumar={resp.datos[k] < LIMITES[k].max} />
              </View>
            ))}
            <View style={s.fila}>
              <T>Sexo</T>
              <Segmentado etiqueta="Sexo" valor={resp.datos.sexo} alCambiar={(sexo) => q.cambiarDato({ sexo })} opciones={[{ id: 'm', nombre: 'Hombre' }, { id: 'f', nombre: 'Mujer' }]} estilo={{ width: 180 }} />
            </View>
          </View>
          {errores.length > 0 && <T accessibilityRole="alert" estilo={s.error}>{errores.join(' ')}</T>}
        </View>
      )}

      {bloque?.preguntas.map((p) => <PreguntaVista key={p.id} p={p} valor={q.valor(p.id)} alResponder={(v) => q.responder(p.id, v, p.multiple)} />)}
      {bloque?.id === 'entreno' && <T estilo={s.meta}>Días sugeridos: {repartirDias(resp.dias).map((x, i) => (x ? NOMBRES_SEMANA[i] : null)).filter(Boolean).join(', ')}. Los cambias después en Entrenar.</T>}

      {enResultado && q.metas && (
        <>
          <View accessibilityLabel="Tus metas diarias" style={{ backgroundColor: c.oscuro, borderRadius: 20, padding: 20, gap: 8 }}>
            <Text style={{ fontSize: 14, color: c.oscuroTexto }}>Meta diaria · {q.planes.find((x) => x.item.id === q.planId)?.item.nombre}</Text>
            <Text style={{ fontSize: 56, lineHeight: 60, fontFamily: CONDENSADA, color: c.nutricionSobreOscuro }}>{formatearNumero(q.metas.kcalObjetivo)}<Text style={{ fontSize: 20, color: c.oscuroTexto }}> kcal / día</Text></Text>
            <View style={{ flexDirection: 'row', gap: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.oscuroLinea }}>
              <View style={{ flex: 1 }}><Text style={etq}>Proteína</Text><Text style={dato}>{q.metas.proteinaG} g</Text></View>
              <View style={{ flex: 1 }}><Text style={etq}>Carbos</Text><Text style={dato}>{q.metas.carbosG} g</Text></View>
              <View style={{ flex: 1 }}><Text style={etq}>Grasas</Text><Text style={dato}>{q.metas.grasasG} g</Text></View>
            </View>
            {q.metas.avisos.map((a) => <Text key={a.codigo} style={{ fontSize: 14, lineHeight: 20, color: c.oscuroAviso }}>{a.texto}</Text>)}
          </View>
          <View style={s.seccion}>
            <T estilo={s.seccionTitulo} accessibilityRole="header">Plan de alimentación</T>
            <T estilo={s.meta}>Elegimos el que mejor calza con tus respuestas. Puedes elegir otro.</T>
            {q.planes.map((r, i) => <OpcionTarjeta key={r.item.id} elegida={q.planId === r.item.id} recomendada={i === 0} titulo={r.item.nombre} texto={r.item.resumen} detalle={r.item.reparto} razones={r.razones} alElegir={() => q.elegirPlan(r.item.id)} />)}
          </View>
          <View style={s.seccion}>
            <T estilo={s.seccionTitulo} accessibilityRole="header">Programa de entrenamiento</T>
            {q.programas.slice(0, 3).map((r, i) => <OpcionTarjeta key={r.item.id} entreno elegida={q.programaId === r.item.id} recomendada={i === 0} titulo={r.item.nombre} texto={r.item.descripcion} detalle={`${r.item.semanas} semanas · ${r.item.dias.min} a ${r.item.dias.max} días`} razones={r.razones} alElegir={() => q.elegirPrograma(r.item.id)} />)}
            <OpcionTarjeta entreno elegida={q.programaId === null} titulo="Sin programa" texto="Rotamos sesiones de tu deporte en tus días de entreno." alElegir={() => q.elegirPrograma(null)} />
          </View>
        </>
      )}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {paso > 0 ? <Boton texto="Atrás" variante="neutro" alPresionar={q.anterior} /> : <View />}
        {enResultado
          ? <Boton texto={q.guardando ? 'Guardando…' : 'Guardar mi plan'} variante="nutricion" desactivado={q.guardando} alPresionar={() => void q.guardar()} />
          : <Boton texto="Siguiente" variante="tinta" desactivado={enDatos && errores.length > 0} alPresionar={q.siguiente} />}
      </View>
    </View>
  );
}

function PreguntaVista({ p, valor, alResponder }: { p: Pregunta; valor: unknown; alResponder: (v: string | number) => void }) {
  const elegidas = p.multiple ? ((valor as (string | number)[]) ?? []) : [valor];
  const detalle = p.opciones.find((o) => elegidas.includes(o.id))?.detalle;
  return (
    <View style={s.seccion}>
      <T estilo={s.seccionTitulo} accessibilityRole="header">{p.texto}</T>
      {p.multiple && <T estilo={s.meta}>Elige todas las que correspondan, o ninguna.</T>}
      <View accessibilityRole={p.multiple ? undefined : 'radiogroup'} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {p.opciones.map((o) => {
          const sel = elegidas.includes(o.id);
          return (
            <Pressable key={String(o.id)} accessibilityRole={p.multiple ? 'checkbox' : 'radio'} accessibilityState={{ checked: sel, selected: sel }} accessibilityLabel={o.detalle ? `${o.nombre}: ${o.detalle}` : o.nombre} onPress={() => alResponder(o.id)}
              style={{ minHeight: 44, minWidth: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: sel ? c.entreno : c.linea, backgroundColor: sel ? c.entreno : c.superficie, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: sel ? c.blanco : c.tinta }}>{o.nombre}</Text>
            </Pressable>
          );
        })}
      </View>
      {detalle ? <T estilo={s.meta}>{detalle}</T> : null}
      {p.ayuda ? <T estilo={s.meta}>{p.ayuda}</T> : null}
    </View>
  );
}

function OpcionTarjeta({ elegida, recomendada, titulo, texto, detalle, razones, alElegir, entreno }: { elegida: boolean; recomendada?: boolean; titulo: string; texto: string; detalle?: string; razones?: string[]; alElegir: () => void; entreno?: boolean }) {
  const acento = entreno ? c.entreno : c.nutricion;
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: elegida }} accessibilityLabel={`${titulo}${recomendada ? ', recomendado' : ''}. ${texto}`} onPress={alElegir}
      style={[s.tarjeta, { gap: 6, borderWidth: 2, borderColor: elegida ? acento : 'transparent' }]}>
      <View style={s.seccionCab}>
        <T estilo={[s.fuerte, { flexShrink: 1 }]}>{titulo}</T>
        {recomendada && <Text style={{ fontSize: 14, fontWeight: '700', color: acento }}>Recomendado</Text>}
      </View>
      <T estilo={s.chico}>{texto}</T>
      {detalle && <T estilo={[s.chico, s.suave]}>{detalle}</T>}
      {elegida && razones?.map((r) => <Text key={r} style={{ fontSize: 14, color: acento }}>{r}</Text>)}
    </Pressable>
  );
}
