import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { fechaLarga, formatearNumero, type EstadoSesion } from '@nutri/core';
import { useApp, useHoy } from '@nutri/datos';
import { useSincronizacionDiaria } from '../healthConnect';
import { AvisoRevision } from '../componentes/RevisionSemanal';
import { TarjetaPreparacion } from '../componentes/Preparacion';
import { AvisoAccion, Barra, Boton, Cabecera, Cargando, color as c, CONDENSADA, Enlace, ErrorCarga, s, Segmentado, SinPerfil, Stepper, T, useIr } from '../ui';

const ESTADO: Record<EstadoSesion, string> = { pendiente: 'Pendiente', hecha: 'Hecho', descanso: 'Descansaste' };
const AREA: Record<string, { nombre: string; color: string }> = {
  nutricion: { nombre: 'Nutrición', color: c.nutricion },
  recuperacion: { nombre: 'Recuperación', color: c.tintaSuave },
  entreno: { nombre: 'Entreno', color: c.entreno },
};

export function Hoy() {
  const { hoy } = useApp();
  const ir = useIr();
  const h = useHoy();
  const vm = h.vm;
  useSincronizacionDiaria(h.recargar);

  return (
    <View style={s.pantalla}>
      <Cabecera
        meta={fechaLarga(hoy)}
        titulo="Hoy"
        derecha={
          <Pressable accessibilityRole="button" accessibilityLabel="Mi objetivo y datos" onPress={() => ir('objetivo')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.tinta, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: c.blanco, fontWeight: '700' }}>Yo</Text>
          </Pressable>
        }
      />
      <AvisoAccion mensaje={h.errorAccion} alCerrar={h.limpiarError} />
      {h.estado === 'cargando' && <Cargando texto="Cargando tu día…" />}
      {h.estado === 'error' && <ErrorCarga mensaje={h.error ?? ''} alReintentar={h.recargar} />}
      {h.sinPerfil && <SinPerfil que="tus 3 mejoras de cada día" />}

      {vm && (
        <>
          <AvisoRevision />
          {vm.sinCuestionario && (
            <View style={s.tarjeta}>
              <T estilo={s.seccionTitulo}>Personaliza tu plan</T>
              <T>Responde el cuestionario (2 minutos) y te armamos un plan de alimentación y un programa de entreno a tu medida.</T>
              <Boton texto="Responder el cuestionario" variante="nutricion" alPresionar={() => ir('cuestionario')} />
            </View>
          )}
          <View accessibilityLabel="Marcador del día" style={{ backgroundColor: c.oscuro, borderRadius: 20, paddingVertical: 20, flexDirection: 'row' }}>
            <Pressable accessibilityRole="link" accessibilityLabel={`${vm.kcalPasadas ? 'Pasaste tu meta por' : 'Por comer'} ${vm.kcalPasadas || vm.kcalRestantes} kcal de ${vm.plan.kcalObjetivo}. Abrir comidas`} onPress={() => ir('comidas')} style={{ flex: 1, paddingHorizontal: 20, gap: 4, borderRightWidth: 1, borderRightColor: c.oscuroLinea }}>
              <Text style={{ fontSize: 14, color: c.oscuroTexto }}>{vm.kcalPasadas ? 'Pasaste tu meta' : 'Por comer'}</Text>
              <Text style={{ fontSize: 56, lineHeight: 60, fontFamily: CONDENSADA, color: c.nutricionSobreOscuro, fontVariant: ['tabular-nums'] }}>{formatearNumero(vm.kcalPasadas || vm.kcalRestantes)}</Text>
              <Text style={{ fontSize: 14, color: c.oscuroTexto }}>kcal de {formatearNumero(vm.plan.kcalObjetivo)}</Text>
              <View style={{ marginTop: 8 }}><Barra pct={vm.pctKcal} etiqueta="Calorías consumidas" colorRelleno={c.nutricionSobreOscuro} fondo={c.oscuroLinea} /></View>
            </Pressable>
            <Pressable accessibilityRole="link" accessibilityLabel={vm.plantilla ? `Entreno: ${vm.plantilla.nombre}, ${vm.plantilla.minutos} minutos, ${ESTADO[vm.estadoSesion]}. Abrir entrenar` : 'Sin entreno en tu plan. Abrir entrenar'} onPress={() => ir('entrenar')} style={{ flex: 1, paddingHorizontal: 20, gap: 4 }}>
              <Text style={{ fontSize: 14, color: c.oscuroTexto }}>Entreno</Text>
              {vm.plantilla ? (
                <>
                  <Text style={{ fontSize: 56, lineHeight: 60, fontFamily: CONDENSADA, color: c.entrenoSobreOscuro }}>{vm.plantilla.minutos}<Text style={{ fontSize: 20 }}> min</Text></Text>
                  <Text style={{ fontSize: 14, color: c.oscuroTexto }}>{vm.plantilla.nombre}</Text>
                  <Text style={{ marginTop: 8, alignSelf: 'flex-start', fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden', backgroundColor: vm.estadoSesion === 'hecha' ? c.entrenoSobreOscuro : c.oscuroLinea, color: vm.estadoSesion === 'hecha' ? c.tinta : c.blanco }}>{ESTADO[vm.estadoSesion]}</Text>
                </>
              ) : (
                <>
                  <Text style={{ fontSize: 44, lineHeight: 60, fontFamily: CONDENSADA, color: c.entrenoSobreOscuro }}>Libre</Text>
                  <Text style={{ fontSize: 14, color: c.oscuroTexto }}>Sin entreno en tu plan</Text>
                </>
              )}
            </Pressable>
          </View>

          {vm.sinComidas ? (
            <View style={s.tarjeta}>
              <T estilo={s.seccionTitulo}>Comidas</T>
              <T>Aún no registras comidas hoy. Anota lo último que comiste y te mostramos cuánto te queda.</T>
              <Boton texto="Registrar comida" variante="nutricion" alPresionar={() => ir('comidas')} />
            </View>
          ) : (
            <View style={s.seccion}>
              <T estilo={s.seccionTitulo} accessibilityRole="header">Macros</T>
              <View style={s.lista}>
                {vm.macros.map((m, i) => (
                  <View key={m.id} style={[s.fila, { minHeight: 48 }, i === 0 && s.sinBorde]}>
                    <T estilo={[s.chico, { width: 96 }]}>{m.nombre}</T>
                    <View style={{ flex: 1 }}><Barra pct={m.pct} etiqueta={`${m.nombre} consumida`} /></View>
                    <T estilo={[s.chico, s.fuerte, { width: 88, textAlign: 'right' }]}>{m.valor} / {m.meta} g</T>
                  </View>
                ))}
              </View>
            </View>
          )}

          {vm.plantilla ? (
            <View style={s.seccion}>
              <T estilo={s.seccionTitulo} accessibilityRole="header">¿Cómo va el entreno?</T>
              <Segmentado etiqueta="Estado del entrenamiento de hoy" valor={vm.estadoSesion} alCambiar={h.cambiarEstado} opciones={[{ id: 'hecha', nombre: 'Entrené' }, { id: 'pendiente', nombre: 'Pendiente' }, { id: 'descanso', nombre: 'Descansé' }]} />
              <Boton texto="Abrir sesión" variante="entreno" ancho alPresionar={() => ir('entrenar')} />
            </View>
          ) : (
            <View style={s.tarjeta}>
              <T estilo={s.seccionTitulo}>Entreno</T>
              <T>Hoy no tienes sesión en tu plan. Descansar también suma; si quieres moverte, elige una sesión.</T>
              <Boton texto="Ver mi semana" variante="bordeEntreno" alPresionar={() => ir('entrenar')} />
            </View>
          )}

          <TarjetaPreparacion p={vm.preparacion} />
          <Recuperacion sueno={vm.recuperacion.suenoH} pasos={vm.recuperacion.pasos} energia={vm.recuperacion.energia} alGuardar={h.guardarRecuperacion} />

          <View style={s.seccion}>
            <View style={s.seccionCab}>
              <T estilo={s.seccionTitulo} accessibilityRole="header">3 mejoras para hoy</T>
              <T estilo={s.meta}>{vm.mejoras.filter((m) => m.hecha).length} de 3 hechas</T>
            </View>
            <View style={[s.lista, { paddingHorizontal: 0 }]}>
              {vm.mejoras.map((m, i) => (
                <Pressable
                  key={m.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: m.hecha }}
                  accessibilityLabel={`${AREA[m.area]?.nombre}: ${m.texto}`}
                  onPress={() => h.alternarMejora(i)}
                  style={{ flexDirection: 'row', gap: 12, paddingVertical: 14, paddingHorizontal: 16, minHeight: 56, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.separador }}
                >
                  <View style={{ marginTop: 2, width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: m.hecha ? c.tinta : c.anilloInactivo, backgroundColor: m.hecha ? c.tinta : c.superficie, alignItems: 'center', justifyContent: 'center' }}>
                    {m.hecha && <Check size={14} strokeWidth={3} color={c.blanco} />}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: AREA[m.area]?.color }}>{AREA[m.area]?.nombre}</Text>
                    <T estilo={m.hecha ? { color: c.tintaSuave, textDecorationLine: 'line-through' } : undefined}>{m.texto}</T>
                  </View>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 }}>
              <Enlace texto="Preguntar al asistente" alPresionar={() => ir('asistente')} />
              <Enlace texto="Ver consejos" alPresionar={() => ir('consejos')} />
              <Enlace texto="Ver mi evolución" alPresionar={() => ir('progreso')} />
            </View>
          </View>
        </>
      )}
    </View>
  );
}

function Recuperacion({ sueno, pasos, energia, alGuardar }: { sueno: number | null; pasos: number | null; energia: number | null; alGuardar: (p: { suenoH?: number | null; pasos?: number | null; energia?: number | null }) => void }) {
  const [texto, setTexto] = useState(pasos === null ? '' : String(pasos));
  const [error, setError] = useState<string | null>(null);
  const guardarPasos = () => {
    const t = texto.trim().replace(/\./g, '');
    if (!t) return alGuardar({ pasos: null });
    const n = Number(t);
    if (!Number.isInteger(n) || n < 0 || n > 100000) return setError('Usa un número entero entre 0 y 100.000.');
    setError(null);
    if (n !== pasos) alGuardar({ pasos: n });
  };
  const v = sueno ?? 7;
  return (
    <View style={s.seccion}>
      <T estilo={s.seccionTitulo} accessibilityRole="header">Recuperación</T>
      <View style={s.lista}>
        <View style={[s.fila, s.sinBorde]}>
          <T>Sueño de anoche</T>
          <Stepper etiqueta="media hora de sueño" valor={sueno === null ? '—' : formatearNumero(sueno, sueno % 1 ? 1 : 0)} unidad="h" alRestar={() => alGuardar({ suenoH: Math.max(0, (sueno ?? 7.5) - 0.5) })} alSumar={() => alGuardar({ suenoH: Math.min(16, (sueno ?? 6.5) + 0.5) })} puedeRestar={v > 0} puedeSumar={v < 16} />
        </View>
        <View style={[s.fila, { flexWrap: 'wrap', paddingVertical: 8 }]}>
          <T>Energía</T>
          <Segmentado
            etiqueta="Energía de hoy, de 1 a 5"
            valor={energia}
            alCambiar={(n) => alGuardar({ energia: energia === n ? null : n })}
            opciones={[1, 2, 3, 4, 5].map((n) => ({ id: n, nombre: String(n), aria: `Energía ${n} de 5` }))}
            estilo={{ flexBasis: 220, flexGrow: 1 }}
          />
        </View>
        <View style={[s.fila, { paddingVertical: 8, alignItems: 'flex-start' }]}>
          <T estilo={{ marginTop: 12 }} nativeID="etq-pasos">Pasos de ayer</T>
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <TextInput
              accessibilityLabelledBy="etq-pasos"
              accessibilityLabel="Pasos de ayer"
              keyboardType="number-pad"
              value={texto}
              onChangeText={(t) => {
                setTexto(t);
                if (error) setError(null);
              }}
              onBlur={guardarPasos}
              placeholder="8.000"
              placeholderTextColor={c.tintaSuave}
              style={[s.input, { width: 128, textAlign: 'right' }, error ? { borderColor: c.error } : null]}
            />
            {error && <T estilo={s.error}>{error}</T>}
          </View>
        </View>
      </View>
      <T estilo={s.meta}>El asistente usa estos datos para tus mejoras y el reporte semanal.</T>
    </View>
  );
}
