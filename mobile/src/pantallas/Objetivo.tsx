import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { X } from 'lucide-react-native';
import { DEPORTES, fechaCorta, formatearNumero, LIMITES, type Perfil, type Ritmo } from '@nutri/core';
import { useApp, useObjetivo, type PuntoTendencia } from '@nutri/datos';
import { RevisionSemanal } from '../componentes/RevisionSemanal';
import { AvisoAccion, Boton, BotonIcono, Cabecera, Cargando, color as c, CONDENSADA, Confirmar, Enlace, ErrorCarga, s, Segmentado, Stepper, T, useIr } from '../ui';

type CampoNum = 'pesoKg' | 'alturaCm' | 'edad';
const METRICAS: { k: CampoNum; nombre: string; unidad: string; paso: number }[] = [
  { k: 'pesoKg', nombre: 'Peso', unidad: 'kg', paso: 0.5 },
  { k: 'alturaCm', nombre: 'Altura', unidad: 'cm', paso: 1 },
  { k: 'edad', nombre: 'Edad', unidad: 'años', paso: 1 },
];
const RITMOS: { id: Ritmo; nombre: string }[] = [{ id: 'suave', nombre: 'Suave' }, { id: 'moderado', nombre: 'Moderado' }, { id: 'agresivo', nombre: 'Agresivo' }, { id: 'mantener', nombre: 'Mantener' }, { id: 'volumen', nombre: 'Ganar' }];

export function Objetivo() {
  const { modo } = useApp();
  const ir = useIr();
  const o = useObjetivo();
  const [borrando, setBorrando] = useState<string | null>(null);

  if (o.estado !== 'listo') {
    return (
      <View style={s.pantalla}>
        <Cabecera meta="Ajusta tus datos y el plan se recalcula" titulo="Mi objetivo" />
        {o.estado === 'cargando' ? <Cargando texto="Cargando tu plan…" /> : <ErrorCarga mensaje={o.error ?? ''} alReintentar={o.recargar} />}
      </View>
    );
  }
  const p = o.perfil;
  const plan = o.plan;
  const ajustar = (k: CampoNum, d: number) => {
    const { min, max } = LIMITES[k];
    o.cambiar({ [k]: Math.min(max, Math.max(min, Math.round((p[k] + d) * 10) / 10)) } as Partial<Perfil>);
  };
  const errores = Object.values(o.errores);
  const etq = { fontSize: 12, color: c.oscuroTexto } as const;
  const dato = { fontSize: 20, fontWeight: '700', color: c.blanco } as const;

  return (
    <View style={s.pantalla}>
      <Cabecera meta={o.esNuevo ? 'Completa tus datos para calcular tu plan' : 'Ajusta tus datos y el plan se recalcula'} titulo="Mi objetivo" />
      <AvisoAccion mensaje={o.errorAccion} alCerrar={o.limpiarError} />

      <View accessibilityLabel="Tu plan" accessibilityLiveRegion="polite" style={{ backgroundColor: c.oscuro, borderRadius: 20, padding: 20, gap: 8 }}>
        <Text style={{ fontSize: 14, color: c.oscuroTexto }}>Meta diaria · {p.plazoMeses} meses · {o.planAlimentacion.nombre}</Text>
        <Text style={{ fontSize: 56, lineHeight: 60, fontFamily: CONDENSADA, color: c.nutricionSobreOscuro, fontVariant: ['tabular-nums'] }}>
          {formatearNumero(plan.kcalObjetivo)}<Text style={{ fontSize: 20, color: c.oscuroTexto }}> kcal / día</Text>
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.oscuroLinea }}>
          <View style={{ flex: 1 }}><Text style={etq}>Proteína</Text><Text style={dato}>{plan.proteinaG} g</Text></View>
          <View style={{ flex: 1 }}><Text style={etq}>{plan.deficitAplicado < 0 ? 'Superávit' : 'Déficit'}</Text><Text style={dato}>{Math.abs(plan.deficitAplicado)} kcal</Text></View>
          <View style={{ flex: 1 }}><Text style={etq}>{plan.perdidaEstimadaKg < 0 ? 'Peso estimado' : 'Grasa estimada'}</Text><Text style={dato}>{plan.perdidaEstimadaKg < 0 ? '+' : plan.perdidaEstimadaKg > 0 ? '−' : ''}{formatearNumero(Math.abs(plan.perdidaEstimadaKg), 1)} kg</Text></View>
        </View>
        <Text style={etq}>{plan.fuenteGasto === 'medido' ? `Gasto medido con tus datos ${formatearNumero(plan.gasto)} kcal (fórmula: ${formatearNumero(plan.gastoFormula)} kcal).` : `Gasto estimado ${formatearNumero(plan.gasto)} kcal (Mifflin-St Jeor + ${p.diasSemana.filter(Boolean).length} días de entreno).`} Carbos {plan.carbosG} g · grasas {plan.grasasG} g.</Text>
        {plan.avisos.map((a) => <Text key={a.codigo} accessibilityLiveRegion="polite" style={{ fontSize: 14, lineHeight: 20, color: c.oscuroAviso }}>{a.texto}</Text>)}
      </View>

      <View style={s.seccion}>
        <T estilo={s.seccionTitulo} accessibilityRole="header">Mis datos</T>
        <View style={s.lista}>
          {METRICAS.map((m, i) => (
            <View key={m.k} style={[s.fila, { minHeight: 60 }, i === 0 && s.sinBorde]}>
              <T>{m.nombre}</T>
              <Stepper etiqueta={m.nombre.toLowerCase()} valor={formatearNumero(p[m.k], p[m.k] % 1 ? 1 : 0)} unidad={m.unidad} alRestar={() => ajustar(m.k, -m.paso)} alSumar={() => ajustar(m.k, m.paso)} puedeRestar={p[m.k] > LIMITES[m.k].min} puedeSumar={p[m.k] < LIMITES[m.k].max} />
            </View>
          ))}
          <View style={[s.fila, { minHeight: 60 }]}>
            <T>Sexo</T>
            <Segmentado etiqueta="Sexo" valor={p.sexo} alCambiar={(sexo) => o.cambiar({ sexo })} opciones={[{ id: 'm', nombre: 'Hombre' }, { id: 'f', nombre: 'Mujer' }]} estilo={{ width: 180 }} />
          </View>
        </View>
        {errores.length > 0 && <T accessibilityRole="alert" estilo={s.error}>{errores.join(' ')}</T>}
      </View>

      <View style={s.seccion}>
        <T estilo={s.seccionTitulo} accessibilityRole="header">Plazo y ritmo</T>
        <Segmentado etiqueta="Plazo" valor={p.plazoMeses} alCambiar={(plazoMeses) => o.cambiar({ plazoMeses })} opciones={[{ id: 3, nombre: '3 meses' }, { id: 6, nombre: '6 meses' }]} />
        <View accessibilityRole="radiogroup" accessibilityLabel="Ritmo" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {RITMOS.map((r) => {
            const sel = p.ritmo === r.id;
            return (
              <Pressable key={r.id} accessibilityRole="radio" accessibilityState={{ checked: sel }} onPress={() => o.cambiar({ ritmo: r.id })}
                style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: sel ? c.entreno : c.linea, backgroundColor: sel ? c.entreno : c.superficie, justifyContent: 'center' }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: sel ? c.blanco : c.tinta }}>{r.nombre}</Text>
              </Pressable>
            );
          })}
        </View>
        <T estilo={s.meta}>Suave: −300 kcal. Moderado: −450. Agresivo: −700, limitado al 25 % de tu gasto y al mínimo seguro. Mantener: tu gasto. Ganar: +250 kcal.</T>
      </View>

      <View style={s.seccion}>
        <T estilo={s.seccionTitulo} accessibilityRole="header">Entreno</T>
        <View style={s.tarjeta}>
          <View accessibilityLabel="Deporte principal" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {DEPORTES.map((d) => {
              const sel = p.deporte === d.id;
              return (
                <Pressable key={d.id} accessibilityRole="radio" accessibilityState={{ selected: sel, checked: sel }} onPress={() => o.cambiar({ deporte: d.id })} style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: sel ? c.entreno : c.linea, backgroundColor: sel ? c.entreno : c.superficie, justifyContent: 'center' }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: sel ? c.blanco : c.tinta }}>{d.nombre}</Text>
                </Pressable>
              );
            })}
          </View>
          <T estilo={[s.chico, s.suave]}>{DEPORTES.find((d) => d.id === p.deporte)?.resumen}</T>
          <T estilo={[s.chico, { paddingTop: 12, borderTopWidth: 1, borderTopColor: c.separador }]}>{p.diasSemana.filter(Boolean).length} días de entreno por semana.</T>
          <Enlace texto="Elegir los días en Entrenar" alPresionar={() => ir('entrenar')} />
        </View>
      </View>

      <View style={s.seccion}>
        <Boton texto={o.guardando ? 'Guardando…' : o.esNuevo ? 'Guardar mi plan' : 'Guardar cambios'} variante="nutricion" ancho desactivado={!o.sucio || errores.length > 0 || o.guardando} alPresionar={() => void o.guardar()} />
        {o.guardadoRecien && <T accessibilityLiveRegion="polite" estilo={s.ok}>Plan guardado. Tu peso de hoy quedó en el historial.</T>}
      </View>

      <View style={s.seccion}>
        <T estilo={s.seccionTitulo} accessibilityRole="header">Progreso del peso</T>
        <View style={s.tarjeta}><Tendencia puntos={o.tendencia} /></View>
        {o.pesos.length > 0 && (
          <View style={s.lista}>
            {[...o.pesos].reverse().slice(0, 8).map((reg, i) => (
              <View key={reg.id} style={[s.fila, i === 0 && s.sinBorde]}>
                {borrando === reg.id ? (
                  <Confirmar pregunta={`¿Quitar el registro del ${fechaCorta(reg.fecha)}?`} alCancelar={() => setBorrando(null)} alConfirmar={() => { setBorrando(null); o.borrarPeso(reg.id); }} />
                ) : (
                  <>
                    <T>{fechaCorta(reg.fecha)}</T>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <T estilo={s.fuerte}>{formatearNumero(reg.pesoKg, 1)} kg</T>
                      <BotonIcono etiqueta={`Quitar registro del ${fechaCorta(reg.fecha)}`} sinBorde alPresionar={() => setBorrando(reg.id)}><X size={18} color={c.tintaSuave} /></BotonIcono>
                    </View>
                  </>
                )}
              </View>
            ))}
          </View>
        )}
      </View>

      {!o.esNuevo && <RevisionSemanal alCambiar={o.recargar} />}
      <Boton texto="Ver evolución, medidas y fotos" ancho alPresionar={() => ir('progreso')} />
      <Boton texto={o.tieneCuestionario ? 'Responder el cuestionario de nuevo' : 'Responder el cuestionario'} variante="bordeNutricion" ancho alPresionar={() => ir('cuestionario')} />

      <View style={s.seccion}>
        <T estilo={s.seccionTitulo} accessibilityRole="header">Cuenta</T>
        <View style={s.tarjeta}>
          {modo === 'demo' && <T estilo={s.chico}>Modo demo: tus datos quedan solo en este teléfono. Configura Supabase para guardarlos en tu cuenta.</T>}
          <Boton texto="Cuenta y datos" alPresionar={() => ir('cuenta')} />
          <T estilo={[s.chico, s.suave]}>Esta app no reemplaza a un profesional de la salud. Ante dudas médicas, consulta a tu médico o nutricionista.</T>
        </View>
      </View>
    </View>
  );
}

/** Tendencia semanal: una serie, línea de 2 px, puntos de 8 px; texto equivalente para lectores de pantalla. */
function Tendencia({ puntos }: { puntos: PuntoTendencia[] }) {
  if (puntos.length < 2) return <T estilo={[s.chico, s.suave]}>Registra tu peso al menos 2 semanas para ver la tendencia.</T>;
  const W = 320, H = 120, M = 10;
  const vals = puntos.map((x) => x.pesoKg);
  const min = Math.min(...vals) - 0.5, max = Math.max(...vals) + 0.5;
  const x = (i: number) => M + (i * (W - 2 * M)) / (puntos.length - 1);
  const y = (v: number) => M + ((max - v) * (H - 2 * M)) / (max - min);
  const primero = puntos[0]!, ultimo = puntos.at(-1)!;
  const cambio = Math.round((ultimo.pesoKg - primero.pesoKg) * 10) / 10;
  const resumen = `${cambio === 0 ? 'Sin cambio' : `${cambio < 0 ? 'Bajaste' : 'Subiste'} ${formatearNumero(Math.abs(cambio), 1)} kg`} en ${puntos.length} semanas: de ${formatearNumero(primero.pesoKg, 1)} a ${formatearNumero(ultimo.pesoKg, 1)} kg (promedio semanal).`;
  return (
    <View style={{ gap: 8 }}>
      <T estilo={[s.chico, s.suave]}>{resumen}</T>
      <View accessible accessibilityRole="image" accessibilityLabel={`Gráfico de peso. ${resumen}`}>
        <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
          <Polyline points={puntos.map((pt, i) => `${x(i)},${y(pt.pesoKg)}`).join(' ')} fill="none" stroke={c.tinta} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {puntos.map((pt, i) => <Circle key={pt.semana} cx={x(i)} cy={y(pt.pesoKg)} r={4} fill={c.tinta} stroke={c.superficie} strokeWidth={2} />)}
        </Svg>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 12, color: c.tintaSuave }}>{fechaCorta(primero.semana)}</Text>
        <Text style={{ fontSize: 12, color: c.tintaSuave }}>{fechaCorta(ultimo.semana)}</Text>
      </View>
    </View>
  );
}
