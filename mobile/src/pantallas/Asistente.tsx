import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { ArrowUp } from 'lucide-react-native';
import { PREGUNTAS_RAPIDAS } from '@nutri/core';
import { useAsistente } from '@nutri/datos';
import { Boton, Cabecera, Cargando, color as c, Enlace, ErrorCarga, s, T, useIr } from '../ui';

const burbujaIA = { alignSelf: 'flex-start', maxWidth: '86%', backgroundColor: c.superficie, borderRadius: 16, borderTopLeftRadius: 4, paddingVertical: 12, paddingHorizontal: 14, gap: 4 } as const;

export function Asistente() {
  const a = useAsistente();
  const ir = useIr();
  const [borrador, setBorrador] = useState('');
  const puede = borrador.trim().length > 0 && !a.escribiendo;
  const enviar = () => {
    if (!puede) return;
    const t = borrador;
    setBorrador('');
    void a.enviar(t);
  };

  return (
    <View style={[s.pantalla, { gap: 16 }]}>
      <Cabecera meta="Lee tus comidas y entrenos de los últimos 7 días" titulo="Asistente" />
      {a.estado === 'cargando' && <Cargando texto="Cargando la conversación…" />}
      {a.estado === 'error' && <ErrorCarga mensaje={a.error ?? ''} alReintentar={a.recargar} />}

      {a.estado === 'listo' && (
        <>
          <View accessibilityLabel="Preguntas rápidas" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {PREGUNTAS_RAPIDAS.map((p) => (
              <Pressable key={p.id} accessibilityRole="button" accessibilityState={{ disabled: a.escribiendo }} disabled={a.escribiendo} onPress={() => void a.enviar(p.texto, p.id)} style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: c.linea, backgroundColor: c.superficie, justifyContent: 'center' }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: c.tinta }}>{p.texto}</Text>
              </Pressable>
            ))}
          </View>

          <View accessibilityLiveRegion="polite" style={{ gap: 12 }}>
            {a.mensajes.length === 0 && (
              <View style={burbujaIA}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: c.tintaSuave }}>Asistente</Text>
                <T>{a.saludo}</T>
              </View>
            )}
            {a.mensajes.map((m) =>
              m.rol === 'usuario' ? (
                <Text key={m.id} style={{ alignSelf: 'flex-end', maxWidth: '80%', backgroundColor: c.tinta, color: c.blanco, borderRadius: 16, borderTopRightRadius: 4, paddingVertical: 12, paddingHorizontal: 14, fontSize: 16, lineHeight: 24, overflow: 'hidden' }}>{m.texto}</Text>
              ) : (
                <View key={m.id} style={burbujaIA}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: c.tintaSuave }}>Asistente</Text>
                  <T>{m.texto}</T>
                </View>
              ),
            )}
            {a.escribiendo && <View style={burbujaIA}><T estilo={[s.chico, s.suave]}>Revisando tus datos…</T></View>}
            {a.fallo && (
              <View accessibilityRole="alert" style={[burbujaIA, { borderWidth: 1, borderColor: c.errorBorde, gap: 8 }]}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: c.error }}>No pude responder ahora</Text>
                <T>{a.fallo.error} Tu pregunta quedó guardada.</T>
                <Boton texto="Reintentar" chico alPresionar={() => void a.reintentar()} />
              </View>
            )}
          </View>

          <Enlace texto="Ver consejos de alimentación, salud y estado físico" alPresionar={() => ir('consejos')} />
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TextInput
              accessibilityLabel="Tu consulta"
              value={borrador}
              onChangeText={setBorrador}
              onSubmitEditing={enviar}
              returnKeyType="send"
              placeholder="Ej.: ¿por qué no bajo de peso?"
              placeholderTextColor={c.tintaSuave}
              maxLength={1000}
              style={[s.input, { flex: 1, borderRadius: 24, paddingHorizontal: 16 }]}
            />
            <Pressable accessibilityRole="button" accessibilityLabel="Enviar consulta" accessibilityState={{ disabled: !puede }} disabled={!puede} onPress={enviar} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: puede ? c.tinta : c.hundido, alignItems: 'center', justifyContent: 'center' }}>
              <ArrowUp size={20} strokeWidth={2.25} color={puede ? c.blanco : c.tintaSuave} />
            </Pressable>
          </View>
          <T estilo={s.meta}>Orientación general, no consejo médico. Ante síntomas o lesiones, consulta a un profesional.</T>
        </>
      )}
    </View>
  );
}
