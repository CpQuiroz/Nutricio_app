import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { CATEGORIAS, fechaCorta, formatearNumero, NOMBRES_SEMANA, textoPorciones } from '@nutri/core';
import { usePlanComidas } from '@nutri/datos';
import { AvisoAccion, Boton, Cargando, color as c, CONDENSADA, Enlace, ErrorCarga, s, Segmentado, SinPerfil, SubCabecera, T } from '../ui';

const MOMENTO: Record<string, string> = { desayuno: 'Desayuno', almuerzo: 'Almuerzo', cena: 'Cena', snack: 'Snack' };

export function PlanComidas() {
  const p = usePlanComidas();
  const [dia, setDia] = useState(p.diaHoy);
  const [vista, setVista] = useState<'plan' | 'compras'>('plan');
  const [eligiendo, setEligiendo] = useState<number | null>(null);
  const [regenerar, setRegenerar] = useState(false);
  const [cambiandoTipo, setCambiandoTipo] = useState(false);
  const d = p.dias?.[dia];

  return (
    <View style={s.pantalla}>
      <SubCabecera volver="comidas" nombreVolver="Comidas" titulo="Plan de comidas" meta={`Semana del ${fechaCorta(p.semana)}`} />
      <AvisoAccion mensaje={p.errorAccion} alCerrar={p.limpiarError} />
      {p.registrado && (
        <View accessibilityLiveRegion="polite" style={[s.tarjeta, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 }]}>
          <T estilo={[s.chico, { flex: 1 }]}>{p.registrado}</T>
          <Boton texto="Listo" chico variante="neutro" alPresionar={p.limpiarRegistrado} />
        </View>
      )}
      {p.estado === 'cargando' && <Cargando texto="Cargando tu plan…" />}
      {p.estado === 'error' && <ErrorCarga mensaje={p.error ?? ''} alReintentar={p.recargar} />}
      {p.sinPerfil && <SinPerfil que="un plan de comidas a tu medida" />}

      {p.estado === 'listo' && p.meta && !p.dias && (
        <View style={s.tarjeta}>
          <T estilo={s.seccionTitulo}>Arma tu semana</T>
          <T>Te proponemos tus comidas del día, con recetas de tu plan, para llegar a {formatearNumero(p.meta.kcalObjetivo)} kcal y {p.meta.proteinaG} g de proteína. Después cambias lo que quieras.</T>
          <Boton texto="Generar mi plan" variante="nutricion" alPresionar={p.generar} />
        </View>
      )}

      {p.meta && (
        <View style={[s.tarjeta, { gap: 8 }]}>
          <T estilo={s.meta}>Tu plan de alimentación</T>
          <T estilo={s.fuerte}>{p.tipo.nombre}</T>
          <T estilo={s.chico}>{p.tipo.resumen}</T>
          <T estilo={[s.chico, s.suave]}>{p.tipo.reparto} · meta {formatearNumero(p.meta.kcalObjetivo)} kcal, {p.meta.proteinaG} g proteína</T>
          {cambiandoTipo ? (
            <View accessibilityRole="radiogroup" accessibilityLabel="Tipo de plan de alimentación" style={{ gap: 8 }}>
              <T estilo={s.chico}>Al cambiar el tipo, rearmamos la semana con recetas de ese plan.</T>
              {p.tipos.map((t) => {
                const sel = t.id === p.tipo.id;
                return (
                  <Pressable key={t.id} accessibilityRole="radio" accessibilityState={{ checked: sel }} onPress={() => { setCambiandoTipo(false); if (!sel) p.cambiarTipo(t.id); }}
                    style={{ minHeight: 56, borderRadius: 12, borderWidth: 1, borderColor: sel ? c.nutricion : c.linea, padding: 12, gap: 2 }}>
                    <T estilo={s.fuerte}>{t.nombre}</T>
                    <T estilo={s.chico}>{t.resumen}</T>
                  </Pressable>
                );
              })}
              <Boton texto="Cancelar" chico variante="neutro" alPresionar={() => setCambiandoTipo(false)} />
            </View>
          ) : <Boton texto="Cambiar tipo de plan" chico variante="bordeNutricion" alPresionar={() => setCambiandoTipo(true)} />}
        </View>
      )}

      {p.dias && d && (
        <>
          <Segmentado etiqueta="Vista" valor={vista} alCambiar={setVista} opciones={[{ id: 'plan', nombre: 'Plan' }, { id: 'compras', nombre: 'Lista de compras' }]} />
          {vista === 'plan' ? (
            <>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {p.dias.map((x, i) => {
                  const sel = i === dia;
                  return (
                    <Pressable key={x.fecha} accessibilityRole="tab" accessibilityState={{ selected: sel }} accessibilityLabel={`${NOMBRES_SEMANA[i]}${i === p.diaHoy ? ', hoy' : ''}`} onPress={() => { setDia(i); setEligiendo(null); }}
                      style={{ flex: 1, minHeight: 56, borderRadius: 10, borderWidth: i === p.diaHoy ? 2 : 1, borderColor: i === p.diaHoy ? c.tinta : sel ? c.nutricion : c.linea, backgroundColor: sel ? c.nutricionTinte : c.superficie, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontSize: 12, color: sel ? c.nutricion : c.tinta }}>{NOMBRES_SEMANA[i]?.slice(0, 2)}</Text>
                      <Text style={{ fontSize: 20, fontFamily: CONDENSADA, color: sel ? c.nutricion : c.tinta }}>{fechaCorta(x.fecha).split(' ')[0]}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={s.seccionCab}>
                <T estilo={s.seccionTitulo} accessibilityRole="header">{NOMBRES_SEMANA[dia]}</T>
                <T estilo={s.meta}>{formatearNumero(d.totales.kcal)} kcal · {d.totales.proteinaG} g proteína</T>
              </View>
              {d.comidas.map((x, m) => (
                <View key={m} style={[s.tarjeta, { gap: 8 }]}>
                  <T estilo={s.etiqueta}>{MOMENTO[x.momento]}</T>
                  <T>{x.receta?.nombre ?? 'Sin planificar'}</T>
                  {x.receta && x.celda && <T estilo={[s.chico, s.suave]}>{textoPorciones(x.celda.porciones)} · {formatearNumero(Math.round(x.receta.kcal * x.celda.porciones))} kcal · {Math.round(x.receta.proteinaG * x.celda.porciones)} g proteína</T>}
                  {eligiendo === m ? (
                    <View accessibilityRole="radiogroup" accessibilityLabel={`Elegir ${MOMENTO[x.momento]}`} style={{ gap: 6 }}>
                      {[...p.opciones(x.momento).map((r) => ({ id: r.id as string | null, nombre: r.nombre })), { id: null, nombre: 'Sin planificar' }].map((o) => {
                        const sel = (x.celda?.receta ?? null) === o.id;
                        return (
                          <Pressable key={o.id ?? 'nada'} accessibilityRole="radio" accessibilityState={{ checked: sel }} onPress={() => { p.cambiarReceta(dia, m, o.id); setEligiendo(null); }}
                            style={{ minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: sel ? c.nutricion : c.linea, backgroundColor: sel ? c.nutricionTinte : c.superficie, paddingHorizontal: 12, justifyContent: 'center' }}>
                            <Text style={{ fontSize: 14, color: c.tinta }}>{o.nombre}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : (
                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                      <Boton texto="Cambiar" chico variante="neutro" etiqueta={`Cambiar ${MOMENTO[x.momento]}`} alPresionar={() => setEligiendo(m)} />
                      {x.receta && dia === p.diaHoy && <Boton texto="Registrar en Comidas" chico variante="bordeNutricion" alPresionar={() => p.registrarHoy(m)} />}
                    </View>
                  )}
                </View>
              ))}
              {regenerar ? (
                <View style={s.tarjeta}>
                  <T>¿Reemplazar toda la semana por un plan nuevo? Perderás los cambios que hiciste.</T>
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                    <Boton texto="Cancelar" variante="neutro" alPresionar={() => setRegenerar(false)} />
                    <Boton texto="Reemplazar semana" variante="peligro" alPresionar={() => { setRegenerar(false); p.generar(); }} />
                  </View>
                </View>
              ) : (
                <Enlace texto="Generar la semana de nuevo" alPresionar={() => setRegenerar(true)} />
              )}
            </>
          ) : (
            <View style={s.seccion}>
              <T estilo={s.meta}>Para toda la semana. Marca lo que ya tienes o compraste.</T>
              {CATEGORIAS.map((cat) => {
                const items = p.lista.filter((x) => x.categoria === cat.id);
                if (!items.length) return null;
                return (
                  <View key={cat.id} style={s.seccion}>
                    <T estilo={s.seccionTitulo} accessibilityRole="header">{cat.nombre}</T>
                    <View style={[s.lista, { paddingHorizontal: 0 }]}>
                      {items.map((x, i) => (
                        <Pressable key={x.clave} accessibilityRole="checkbox" accessibilityState={{ checked: x.comprado }} accessibilityLabel={`${x.nombre}, ${x.texto}`} onPress={() => p.alternarComprado(x.clave)}
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 16, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.separador }}>
                          <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: x.comprado ? c.tinta : c.anilloInactivo, backgroundColor: x.comprado ? c.tinta : c.superficie, alignItems: 'center', justifyContent: 'center' }}>
                            {x.comprado && <Check size={14} strokeWidth={3} color={c.blanco} />}
                          </View>
                          <T estilo={[{ flex: 1 }, x.comprado ? { color: c.tintaSuave, textDecorationLine: 'line-through' } : null]}>{x.nombre}</T>
                          <T estilo={[s.chico, s.fuerte]}>{x.texto}</T>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </>
      )}
    </View>
  );
}
