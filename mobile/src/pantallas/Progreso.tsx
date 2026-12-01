import { useState } from 'react';
import { Image, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { decode } from 'base64-arraybuffer';
import { Camera, Image as IconoImagen, X } from 'lucide-react-native';
import { CAMPOS_MEDIDA, fechaCorta, formatearNumero, validarMedida } from '@nutri/core';
import { useEvolucion, useProgreso, type BorradorMedida } from '@nutri/datos';
import { GraficoBarras, GraficoLinea } from '../componentes/Graficos';
import { ComposicionCorporal } from '../componentes/Preparacion';
import { AvisoAccion, Boton, BotonIcono, Cargando, color as c, Confirmar, ErrorCarga, s, SubCabecera, T } from '../ui';

export function Progreso() {
  const p = useProgreso();
  const ev = useEvolucion();
  const [b, setB] = useState<BorradorMedida>({});
  const [tocados, setTocados] = useState(false);
  const [borrando, setBorrando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const v = validarMedida(b);

  const guardar = async () => {
    setTocados(true);
    if (v.vacia || Object.keys(v.errores).length) return;
    if (await p.guardarMedida(b)) {
      setB({});
      setTocados(false);
      setAviso('Medidas guardadas.');
    }
  };

  const foto = async (origen: 'camara' | 'galeria') => {
    const permiso = origen === 'camara' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      setAviso(origen === 'camara' ? 'Sin permiso de cámara. Actívalo en los ajustes del teléfono.' : 'Sin permiso de fotos. Actívalo en los ajustes del teléfono.');
      return;
    }
    const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [3, 4], quality: 0.7, base64: true };
    const r = origen === 'camara' ? await ImagePicker.launchCameraAsync(opciones) : await ImagePicker.launchImageLibraryAsync(opciones);
    const a = r.assets?.[0];
    if (r.canceled || !a?.base64) return;
    const tipo = a.mimeType === 'image/png' ? 'image/png' : a.mimeType === 'image/webp' ? 'image/webp' : 'image/jpeg';
    const datos = decode(a.base64);
    if (datos.byteLength > 5 * 1024 * 1024) return setAviso('La foto pesa más de 5 MB. Prueba con otra.');
    await p.subirFoto({ datos, tipo, vistaPrevia: a.uri });
  };

  return (
    <View style={s.pantalla}>
      <SubCabecera volver="objetivo" nombreVolver="Mi objetivo" titulo="Progreso" meta="Tu evolución, medidas y fotos" />
      {ev.datos && (
        <View style={s.seccion}>
          <T estilo={s.seccionTitulo} accessibilityRole="header">Evolución</T>
          <GraficoLinea titulo="Peso (promedio semanal)" puntos={ev.datos.peso} unidad="kg" vacio="Registra tu peso al menos 2 semanas para ver la tendencia." />
          <GraficoLinea titulo="Cintura" puntos={ev.datos.cintura} unidad="cm" colorSerie={c.nutricion} vacio="Registra tu cintura 2 veces para ver la tendencia." />
          <ComposicionCorporal serie={ev.datos.composicion} faltan={ev.datos.faltanComposicion} bascula={ev.datos.bascula} />
          <GraficoBarras titulo="Calorías, últimos 14 días" puntos={ev.datos.kcal} unidad="kcal" meta={ev.datos.metaKcal} vacio="Registra tus comidas para ver tus calorías por día." />
          <GraficoBarras titulo="Proteína, últimos 14 días" puntos={ev.datos.proteina} unidad="g" meta={ev.datos.metaProteina} vacio="Registra tus comidas para ver tu proteína por día." />
          <GraficoBarras titulo="Entrenos por semana" puntos={ev.datos.entrenos} unidad="sesiones" meta={ev.datos.metaEntrenos} etiquetaMeta="Plan" colorSerie={c.entreno} vacio="Marca tus sesiones en Entrenar para ver tu constancia." />
          <GraficoBarras titulo="Sueño, últimos 14 días" puntos={ev.datos.sueno} unidad="h" decimales={1} meta={7} etiquetaMeta="Mínimo" colorSerie={c.tintaSuave} vacio="Registra tu sueño en Hoy para verlo aquí." />
        </View>
      )}
      <AvisoAccion mensaje={p.errorAccion} alCerrar={p.limpiarError} />
      {p.estado === 'cargando' && <Cargando texto="Cargando tu progreso…" />}
      {p.estado === 'error' && <ErrorCarga mensaje={p.error ?? ''} alReintentar={p.recargar} />}

      {p.estado === 'listo' && (
        <>
          <View style={s.seccion}>
            <T estilo={s.seccionTitulo} accessibilityRole="header">Medidas</T>
            {p.cambios.length === 0 ? (
              <View style={s.vacioPunteado}><T estilo={[s.chico, s.suave]}>Aún no registras medidas. La cintura cambia antes que el peso: mídela cada 2 semanas.</T></View>
            ) : (
              <View style={s.lista}>
                {p.cambios.map((m, i) => (
                  <View key={m.k} style={[s.fila, i === 0 && s.sinBorde]}>
                    <T>{m.nombre}</T>
                    <View style={{ alignItems: 'flex-end' }}>
                      <T estilo={s.fuerte}>{formatearNumero(m.actual, m.actual % 1 ? 1 : 0)} cm</T>
                      {m.cambio !== null && <T estilo={[s.chico, s.suave]}>{m.cambio === 0 ? 'sin cambio' : `${m.cambio < 0 ? '−' : '+'}${formatearNumero(Math.abs(m.cambio), 1)} cm desde el inicio`}</T>}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          <View style={s.tarjeta}>
            <T estilo={s.seccionTitulo}>{p.hoyTieneMedida ? 'Corregir medidas de hoy' : 'Registrar medidas de hoy'}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {CAMPOS_MEDIDA.map((m) => {
                const err = tocados ? v.errores[m.k] : undefined;
                return (
                  <View key={m.k} style={{ flexBasis: '47%', flexGrow: 1, gap: 4 }}>
                    <T estilo={s.etiqueta}>{m.nombre} (cm)</T>
                    <TextInput accessibilityLabel={`${m.nombre} en centímetros`} keyboardType="decimal-pad" value={b[m.k] ?? ''} onChangeText={(t) => { setAviso(null); setB({ ...b, [m.k]: t }); }} onBlur={() => setTocados(true)} style={[s.input, err ? { borderColor: c.error } : null]} />
                    {err && <T estilo={s.error}>{err}</T>}
                  </View>
                );
              })}
            </View>
            <T estilo={s.meta}>Mide en ayunas, con la cinta horizontal. Puedes dejar campos vacíos.</T>
            {tocados && v.vacia && <T accessibilityRole="alert" estilo={s.error}>Completa al menos una medida.</T>}
            {aviso && <T accessibilityLiveRegion="polite" estilo={s.ok}>{aviso}</T>}
            <Boton texto="Guardar medidas" variante="nutricion" desactivado={p.ocupado} alPresionar={() => void guardar()} />
          </View>

          {p.medidas.length > 0 && (
            <View style={s.seccion}>
              <T estilo={s.seccionTitulo} accessibilityRole="header">Historial de medidas</T>
              <View style={s.lista}>
                {[...p.medidas].reverse().map((m, i) => (
                  <View key={m.id} style={[s.fila, i === 0 && s.sinBorde]}>
                    {borrando === m.id ? (
                      <Confirmar pregunta={`¿Quitar las medidas del ${fechaCorta(m.fecha)}?`} alCancelar={() => setBorrando(null)} alConfirmar={() => { setBorrando(null); p.borrarMedida(m.id); }} />
                    ) : (
                      <>
                        <View style={{ flex: 1 }}>
                          <T>{fechaCorta(m.fecha)}</T>
                          <T estilo={[s.chico, s.suave]}>{CAMPOS_MEDIDA.filter((x) => m[x.k] !== null).map((x) => `${x.nombre} ${formatearNumero(m[x.k]!, 1)}`).join(' · ')}</T>
                        </View>
                        <BotonIcono etiqueta={`Quitar medidas del ${fechaCorta(m.fecha)}`} sinBorde alPresionar={() => setBorrando(m.id)}><X size={18} color={c.tintaSuave} /></BotonIcono>
                      </>
                    )}
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={s.seccion}>
            <T estilo={s.seccionTitulo} accessibilityRole="header">Fotos de progreso</T>
            <T estilo={s.meta}>Privadas: solo tú las ves. Misma luz y misma pose cada 2 semanas para compararlas.</T>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Boton texto="Tomar foto" chico variante="bordeNutricion" icono={<Camera size={16} color={c.nutricion} />} desactivado={p.ocupado} alPresionar={() => void foto('camara')} />
              <Boton texto="Elegir de la galería" chico variante="bordeNutricion" icono={<IconoImagen size={16} color={c.nutricion} />} desactivado={p.ocupado} alPresionar={() => void foto('galeria')} />
            </View>
            {p.ocupado && <T accessibilityLiveRegion="polite" estilo={s.meta}>Subiendo…</T>}
            {p.fotos.length === 0 ? (
              <View style={s.vacioPunteado}><T estilo={[s.chico, s.suave]}>Aún no hay fotos. La primera sirve de punto de partida.</T></View>
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {p.fotos.map((f) => (
                  <View key={f.id} style={[s.tarjeta, { padding: 8, gap: 4, width: '48%' }]}>
                    <Image source={{ uri: f.url }} accessibilityLabel={`Foto de progreso del ${fechaCorta(f.fecha)}`} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 10, backgroundColor: c.hundido }} />
                    {borrando === f.id ? (
                      <Confirmar pregunta="¿Borrar la foto?" alCancelar={() => setBorrando(null)} alConfirmar={() => { setBorrando(null); p.borrarFoto(f.id); }} />
                    ) : (
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ fontSize: 14, color: c.tinta }}>{fechaCorta(f.fecha)}</Text>
                        <BotonIcono etiqueta={`Borrar foto del ${fechaCorta(f.fecha)}`} sinBorde alPresionar={() => setBorrando(f.id)}><X size={18} color={c.tintaSuave} /></BotonIcono>
                      </View>
                    )}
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
