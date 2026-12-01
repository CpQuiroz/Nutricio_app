import { useState } from 'react';
import { Linking, Pressable, Text, TextInput, View } from 'react-native';
import { ChevronDown, PlayCircle, Trophy } from 'lucide-react-native';
import { fechaCorta, formatearNumero, urlVideo, type EstadoSesion } from '@nutri/core';
import { useEntrenar } from '@nutri/datos';
import { TarjetaPreparacion } from '../componentes/Preparacion';
import { AvisoAccion, Barra, Boton, Cabecera, Cargando, color as c, CONDENSADA, Enlace, ErrorCarga, s, SinPerfil, T, useIr } from '../ui';

const ESTADO: Record<EstadoSesion, string> = { hecha: 'Hecha', pendiente: 'Sin terminar', descanso: 'Descanso' };

export function Entrenar() {
  const e = useEntrenar();
  const ir = useIr();
  return (
    <View style={s.pantalla}>
      <Cabecera meta={e.plantilla ? `Sesión de hoy · ${e.plantilla.minutos} min` : 'Tu semana de entreno'} titulo="Entrenar" />
      <AvisoAccion mensaje={e.errorAccion} alCerrar={e.limpiarError} />
      {e.estado === 'cargando' && <Cargando texto="Cargando tu sesión…" />}
      {e.estado === 'error' && <ErrorCarga mensaje={e.error ?? ''} alReintentar={e.recargar} />}
      {e.sinPerfil && <SinPerfil que="tu rutina de la semana" />}

      {e.estado === 'listo' && !e.sinPerfil && (
        <>
          <View style={[s.tarjeta, { gap: 4 }]}>
            {e.programa ? (
              <>
                <T estilo={s.meta}>Programa · semana {e.semanaPrograma} de {e.programa.semanas}</T>
                <T estilo={s.fuerte}>{e.programa.nombre}</T>
              </>
            ) : <T estilo={s.chico}>Sin programa: rotamos sesiones de tu deporte.</T>}
            <Enlace texto={e.programa ? 'Cambiar de programa' : 'Elegir un programa'} alPresionar={() => ir('programas')} />
          </View>

          <View style={s.seccion}>
            <View style={s.seccionCab}>
              <T estilo={s.seccionTitulo} accessibilityRole="header">Tus días de entreno</T>
              <T estilo={s.meta}>{e.diasPlanificados} de 7</T>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {e.semana.map((d, i) => (
                <Pressable
                  key={d.fecha}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: d.planificado }}
                  accessibilityLabel={`${d.nombre} ${d.dia}${d.esHoy ? ', hoy' : ''}${d.planificado ? ', día de entreno' : ', descanso'}${d.hecho ? ', entrenado' : ''}`}
                  onPress={() => e.alternarDia(i)}
                  style={{ flex: 1, minHeight: 56, borderRadius: 10, borderWidth: d.esHoy ? 2 : 1, borderColor: d.esHoy ? c.tinta : d.planificado ? c.entreno : c.linea, backgroundColor: d.planificado ? c.entrenoTinte : c.superficie, alignItems: 'center', justifyContent: 'center', gap: 2 }}
                >
                  <Text style={{ fontSize: 12, color: d.planificado ? c.entreno : c.tinta }}>{d.inicial}</Text>
                  <Text style={{ fontSize: 20, fontFamily: CONDENSADA, color: d.planificado ? c.entreno : c.tinta }}>{d.dia}</Text>
                  {d.hecho && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.entreno }} />}
                </Pressable>
              ))}
            </View>
            <T estilo={s.meta}>Toca un día para sumarlo o quitarlo. El marco negro es hoy; el punto, un día entrenado.</T>
          </View>

          {e.esDescanso ? (
            <View style={s.tarjeta}>
              <T estilo={s.subtitulo}>Hoy es día de descanso</T>
              <T>El músculo se arma cuando descansas. Si quieres moverte, 20 minutos de caminata o movilidad suman sin restar recuperación.</T>
              <Boton texto="Entrenar igual" variante="bordeEntreno" alPresionar={e.entrenarIgual} />
            </View>
          ) : (
            e.plantilla && (
              <View style={{ gap: 12 }}>
                {e.preparacion && <TarjetaPreparacion p={e.preparacion} compacta />}
                <View style={[s.seccionCab, { alignItems: 'flex-end' }]}>
                  <T estilo={[s.subtitulo, { flexShrink: 1 }]} accessibilityRole="header">{e.plantilla.nombre}</T>
                  <Text style={{ fontSize: 32, fontFamily: CONDENSADA, color: c.entreno }}>{e.hechas}<Text style={{ fontSize: 16, color: c.tintaSuave }}>/{e.total} series</Text></Text>
                </View>
                <Barra pct={e.pct} etiqueta="Series completadas" colorRelleno={c.entreno} />
                {e.completa && <Text accessibilityLiveRegion="polite" style={{ backgroundColor: c.entrenoTinte, color: c.entreno, borderRadius: 12, padding: 12, fontSize: 14, fontWeight: '700', overflow: 'hidden' }}>Sesión completa. Cuéntale al asistente cómo te sentiste para ajustar la próxima.</Text>}
                {e.plantilla.ejercicios.map((ej, i) => {
                  const fila = e.series[i] ?? [];
                  const abierto = e.abierto === i;
                  return (
                    <View key={ej.nombre} style={{ backgroundColor: c.superficie, borderRadius: 14, paddingHorizontal: 16, paddingBottom: 16, paddingTop: 4, gap: 8 }}>
                      <Pressable accessibilityRole="button" accessibilityState={{ expanded: abierto }} accessibilityHint={abierto ? 'Oculta la técnica' : 'Muestra la técnica'} onPress={() => e.alternarAbierto(i)} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 56, gap: 12 }}>
                        <View style={{ flex: 1, gap: 2 }}>
                          <T estilo={s.fuerte}>{ej.nombre}</T>
                          <T estilo={[s.chico, s.suave]}>{ej.objetivo} · {fila.filter(Boolean).length} de {fila.length}</T>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Text style={{ fontSize: 14, fontWeight: '700', color: c.entreno }}>{abierto ? 'Ocultar' : 'Técnica'}</Text>
                          <ChevronDown size={16} strokeWidth={2.25} color={c.entreno} style={{ transform: [{ rotate: abierto ? '180deg' : '0deg' }] }} />
                        </View>
                      </Pressable>
                      {abierto && <T estilo={[s.chico, { backgroundColor: c.fondo, borderRadius: 10, padding: 12 }]}>{ej.tecnica}</T>}
                      <Pressable accessibilityRole="link" accessibilityLabel={`Ver video de ${ej.nombre} (abre YouTube)`} onPress={() => void Linking.openURL(urlVideo(ej))} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}>
                        <PlayCircle size={18} color={c.entreno} />
                        <Text style={{ fontSize: 14, fontWeight: '700', color: c.entreno, textDecorationLine: 'underline' }}>Ver video</Text>
                      </Pressable>
                      <CampoCarga ejercicio={ej.nombre} valor={e.cargas[i] ?? null} nuevaMarca={e.nuevaMarca[i] ?? false} alGuardar={(kg) => e.cambiarCarga(i, kg)} />
                      <View accessibilityLabel={`Series de ${ej.nombre}`} style={{ flexDirection: 'row', gap: 8 }}>
                        {fila.map((hecha, j) => (
                          <Pressable key={j} accessibilityRole="checkbox" accessibilityState={{ checked: hecha }} accessibilityLabel={`Serie ${j + 1} de ${ej.nombre}`} onPress={() => e.alternarSerie(i, j)} style={{ flex: 1, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: hecha ? c.entreno : c.linea, backgroundColor: hecha ? c.entreno : c.superficie, alignItems: 'center', justifyContent: 'center' }}>
                            <Text style={{ fontSize: 16, fontWeight: '700', color: hecha ? c.blanco : c.tinta }}>{j + 1}</Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  );
                })}
              </View>
            )
          )}

          <View style={s.seccion}>
            <T estilo={s.seccionTitulo} accessibilityRole="header">Marcas personales</T>
            {e.marcas.length === 0 ? (
              <View style={s.vacioPunteado}><T estilo={[s.chico, s.suave]}>Anota la carga que usas en cada ejercicio y aquí verás tu mejor marca.</T></View>
            ) : (
              <View style={s.lista}>
                {e.marcas.map((m, i) => (
                  <View key={m.ejercicio} style={[s.fila, i === 0 && s.sinBorde]}>
                    <View style={{ flex: 1 }}>
                      <T>{m.ejercicio}</T>
                      <T estilo={[s.chico, s.suave]}>{fechaCorta(m.fecha)}</T>
                    </View>
                    <T estilo={s.fuerte}>{formatearNumero(m.cargaKg, m.cargaKg % 1 ? 1 : 0)} kg</T>
                  </View>
                ))}
              </View>
            )}
          </View>

          <View style={s.seccion}>
            <T estilo={s.seccionTitulo} accessibilityRole="header">Últimas sesiones</T>
            {e.historial.length === 0 ? (
              <View style={s.vacioPunteado}><T estilo={[s.chico, s.suave]}>Aún no hay sesiones anteriores. Las que marques aparecerán aquí.</T></View>
            ) : (
              <View style={s.lista}>
                {e.historial.slice(0, 10).map((h, i) => (
                  <View key={h.id} style={[s.fila, i === 0 && s.sinBorde]}>
                    <View style={{ flex: 1 }}>
                      <T>{h.nombre}</T>
                      <T estilo={[s.chico, s.suave]}>{fechaCorta(h.fecha)} · {ESTADO[h.estado]}</T>
                    </View>
                    <T estilo={s.fuerte}>{h.hechas}/{h.total}</T>
                  </View>
                ))}
              </View>
            )}
          </View>
        </>
      )}
    </View>
  );
}

function CampoCarga({ ejercicio, valor, nuevaMarca, alGuardar }: { ejercicio: string; valor: number | null; nuevaMarca: boolean; alGuardar: (kg: number | null) => void }) {
  const [texto, setTexto] = useState(valor === null ? '' : String(valor).replace('.', ','));
  const [error, setError] = useState<string | null>(null);
  const guardar = () => {
    const t = texto.trim();
    if (!t) {
      setError(null);
      if (valor !== null) alGuardar(null);
      return;
    }
    const n = Number(t.replace(',', '.'));
    if (!Number.isFinite(n) || n < 0 || n > 500) return setError('Usa un número entre 0 y 500.');
    setError(null);
    if (n !== valor) alGuardar(Math.round(n * 10) / 10);
  };
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <T estilo={s.chico}>Carga usada</T>
        <TextInput accessibilityLabel={`Carga usada en ${ejercicio}, en kilos`} keyboardType="decimal-pad" placeholder="kg" placeholderTextColor={c.tintaSuave} value={texto} onChangeText={(t) => { setTexto(t); if (error) setError(null); }} onBlur={guardar} style={[s.input, { width: 96, minHeight: 44 }, error ? { borderColor: c.error } : null]} />
        <T estilo={[s.chico, s.suave]}>kg</T>
        {nuevaMarca && (
          <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.entrenoTinte, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
            <Trophy size={14} color={c.entreno} />
            <Text style={{ fontSize: 14, fontWeight: '700', color: c.entreno }}>Nueva marca</Text>
          </View>
        )}
      </View>
      {error && <T estilo={s.error}>{error}</T>}
    </View>
  );
}
