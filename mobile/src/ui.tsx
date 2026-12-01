import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, findNodeHandle, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { ChevronLeft, Minus, Plus, X } from 'lucide-react-native';
import { tema } from '@nutri/core';

// Componentes nativos equivalentes a los de la web, con los mismos tokens.
const c = tema.color;
export { c as color };

/** Archivo Narrow: títulos y cifras grandes, como el ancho condensado de la web. */
export const CONDENSADA = 'ArchivoNarrow_700Bold';

export type Pestana = 'hoy' | 'objetivo' | 'entrenar' | 'comidas' | 'asistente';
export type Ruta = Pestana | 'progreso' | 'plan' | 'cuenta' | 'privacidad' | 'cuestionario' | 'recetas' | 'programas' | 'consejos' | 'mis-alimentos';
export const PADRE: Record<Ruta, Pestana> = { hoy: 'hoy', objetivo: 'objetivo', entrenar: 'entrenar', comidas: 'comidas', asistente: 'asistente', progreso: 'objetivo', cuenta: 'objetivo', privacidad: 'objetivo', plan: 'comidas', cuestionario: 'objetivo', recetas: 'comidas', programas: 'entrenar', consejos: 'asistente', 'mis-alimentos': 'comidas' };
export const NavCtx = createContext<(r: Ruta) => void>(() => {});
export const useIr = () => useContext(NavCtx);

export const s = StyleSheet.create({
  pantalla: { gap: 24, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 },
  meta: { fontSize: 14, lineHeight: 20, color: c.tintaSuave },
  titulo: { fontSize: 34, lineHeight: 38, fontFamily: CONDENSADA, color: c.tinta },
  seccion: { gap: 8 },
  seccionCab: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  seccionTitulo: { fontSize: 21, lineHeight: 26, fontFamily: CONDENSADA, color: c.tinta },
  subtitulo: { fontSize: 25, lineHeight: 30, fontFamily: CONDENSADA, color: c.tinta },
  texto: { fontSize: 16, lineHeight: 24, color: c.tinta },
  chico: { fontSize: 14, lineHeight: 20, color: c.tinta },
  suave: { color: c.tintaSuave },
  fuerte: { fontWeight: '700' },
  tarjeta: { backgroundColor: c.superficie, borderRadius: 14, padding: 16, gap: 12 },
  lista: { backgroundColor: c.superficie, borderRadius: 14, paddingHorizontal: 16 },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: 56, paddingVertical: 8, borderTopWidth: 1, borderTopColor: c.separador },
  sinBorde: { borderTopWidth: 0 },
  vacioPunteado: { minHeight: 48, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.lineaPunteada, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16 },
  esqueleto: { height: 16, borderRadius: 8, backgroundColor: c.esqueleto },
  input: { minHeight: 48, borderWidth: 1, borderColor: c.linea, borderRadius: 10, paddingHorizontal: 12, backgroundColor: c.superficie, fontSize: 16, color: c.tinta },
  etiqueta: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: c.tinta },
  error: { fontSize: 14, lineHeight: 20, color: c.error },
  ok: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: c.nutricion },
});

export function T({ estilo, children, ...props }: { estilo?: StyleProp<TextStyle>; children: ReactNode } & Omit<React.ComponentProps<typeof Text>, 'style'>) {
  return <Text style={[s.texto, estilo]} {...props}>{children}</Text>;
}

export function Cabecera({ meta, titulo, derecha }: { meta?: string; titulo: string; derecha?: ReactNode }) {
  const ref = useRef<Text>(null);
  // Al entrar a la pestaña, el lector de pantalla parte por el título.
  useEffect(() => {
    if (Platform.OS === 'web') return; // findNodeHandle no existe en react-native-web
    const n = ref.current ? findNodeHandle(ref.current) : null;
    if (n) AccessibilityInfo.setAccessibilityFocus(n);
  }, []);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
      <View style={{ flexShrink: 1 }}>
        {meta ? <T estilo={s.meta}>{meta}</T> : null}
        <Text ref={ref} accessibilityRole="header" style={s.titulo}>{titulo}</Text>
      </View>
      {derecha}
    </View>
  );
}

type Variante = 'borde' | 'entreno' | 'nutricion' | 'bordeEntreno' | 'bordeNutricion' | 'tinta' | 'peligro' | 'neutro';
const VAR: Record<Variante, { bg: string; borde: string; fg: string }> = {
  borde: { bg: c.superficie, borde: c.tinta, fg: c.tinta },
  entreno: { bg: c.entreno, borde: c.entreno, fg: c.blanco },
  nutricion: { bg: c.nutricion, borde: c.nutricion, fg: c.blanco },
  bordeEntreno: { bg: 'transparent', borde: c.entreno, fg: c.entreno },
  bordeNutricion: { bg: 'transparent', borde: c.nutricion, fg: c.nutricion },
  tinta: { bg: c.tinta, borde: c.tinta, fg: c.blanco },
  peligro: { bg: c.error, borde: c.error, fg: c.blanco },
  neutro: { bg: c.superficie, borde: c.linea, fg: c.tinta },
};

export function Boton({
  texto, alPresionar, variante = 'borde', ancho, chico, desactivado, etiqueta, icono, estilo,
}: {
  texto: string; alPresionar: () => void; variante?: Variante; ancho?: boolean; chico?: boolean; desactivado?: boolean; etiqueta?: string; icono?: ReactNode; estilo?: StyleProp<ViewStyle>;
}) {
  const v = desactivado ? { bg: c.hundido, borde: c.hundido, fg: c.tintaSuave } : VAR[variante];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: !!desactivado }}
      disabled={desactivado}
      onPress={alPresionar}
      style={({ pressed }) => [
        {
          minHeight: ancho ? 48 : 44, paddingHorizontal: chico ? 12 : 16, borderRadius: ancho ? 12 : 10, borderWidth: 1,
          backgroundColor: v.bg, borderColor: v.borde, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
          alignSelf: ancho ? 'stretch' : 'flex-start', opacity: pressed ? 0.8 : 1,
        },
        estilo,
      ]}
    >
      {icono}
      <Text style={{ color: v.fg, fontSize: chico ? 14 : 16, fontWeight: '700' }}>{texto}</Text>
    </Pressable>
  );
}

export function BotonIcono({ etiqueta, alPresionar, children, sinBorde, desactivado }: { etiqueta: string; alPresionar: () => void; children: ReactNode; sinBorde?: boolean; desactivado?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: !!desactivado }}
      disabled={desactivado}
      onPress={alPresionar}
      style={{ width: 44, height: 44, borderRadius: 22, borderWidth: sinBorde ? 0 : 1, borderColor: c.linea, backgroundColor: sinBorde ? 'transparent' : c.superficie, alignItems: 'center', justifyContent: 'center', opacity: desactivado ? 0.4 : 1 }}
    >
      {children}
    </Pressable>
  );
}

export function Enlace({ texto, alPresionar }: { texto: string; alPresionar: () => void }) {
  return (
    <Pressable accessibilityRole="link" onPress={alPresionar} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}>
      <Text style={{ fontSize: 14, fontWeight: '700', textDecorationLine: 'underline', color: c.tinta }}>{texto}</Text>
    </Pressable>
  );
}

export function Barra({ pct, etiqueta, colorRelleno = c.nutricion, fondo = c.hundido }: { pct: number; etiqueta: string; colorRelleno?: string; fondo?: string }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={etiqueta} accessibilityValue={{ min: 0, max: 100, now: pct }} style={{ height: 6, borderRadius: 3, backgroundColor: fondo, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height: '100%', backgroundColor: colorRelleno }} />
    </View>
  );
}

export function Stepper({
  etiqueta, valor, unidad, alRestar, alSumar, puedeRestar = true, puedeSumar = true,
}: { etiqueta: string; valor: string; unidad?: string; alRestar: () => void; alSumar: () => void; puedeRestar?: boolean; puedeSumar?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <BotonIcono etiqueta={`Restar ${etiqueta}`} alPresionar={alRestar} desactivado={!puedeRestar}><Minus size={18} color={c.tinta} /></BotonIcono>
      <Text accessibilityLiveRegion="polite" style={{ minWidth: 72, textAlign: 'center', fontSize: 20, fontWeight: '700', color: c.tinta, fontVariant: ['tabular-nums'] }}>
        {valor}{unidad ? <Text style={{ fontSize: 14, fontWeight: '500', color: c.tintaSuave }}> {unidad}</Text> : null}
      </Text>
      <BotonIcono etiqueta={`Sumar ${etiqueta}`} alPresionar={alSumar} desactivado={!puedeSumar}><Plus size={18} color={c.tinta} /></BotonIcono>
    </View>
  );
}

export function Segmentado<V extends string | number>({ etiqueta, opciones, valor, alCambiar, estilo }: { etiqueta: string; opciones: { id: V; nombre: string; aria?: string }[]; valor: V | null; alCambiar: (v: V) => void; estilo?: StyleProp<ViewStyle> }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={etiqueta} style={[{ flexDirection: 'row', gap: 4, backgroundColor: c.hundido, borderRadius: 12, padding: 4 }, estilo]}>
      {opciones.map((o) => {
        const sel = o.id === valor;
        return (
          <Pressable
            key={String(o.id)}
            accessibilityRole="radio"
            accessibilityLabel={o.aria ?? o.nombre}
            accessibilityState={{ selected: sel, checked: sel }}
            onPress={() => alCambiar(o.id)}
            style={{ flex: 1, minHeight: 44, paddingHorizontal: 8, borderRadius: 9, backgroundColor: sel ? c.superficie : 'transparent', alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ fontSize: 14, fontWeight: sel ? '700' : '500', color: c.tinta }}>{o.nombre}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Cargando({ texto }: { texto: string }) {
  return (
    <View accessibilityLiveRegion="polite" style={s.tarjeta}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <ActivityIndicator color={c.tintaSuave} />
        <T estilo={s.meta}>{texto}</T>
      </View>
      {[85, 62, 74].map((w) => <View key={w} style={[s.esqueleto, { width: `${w}%` }]} />)}
    </View>
  );
}

export function ErrorCarga({ mensaje, alReintentar }: { mensaje: string; alReintentar: () => void }) {
  return (
    <View accessibilityRole="alert" style={s.tarjeta}>
      <T>{mensaje}</T>
      <Boton texto="Reintentar" alPresionar={alReintentar} />
    </View>
  );
}

export function AvisoAccion({ mensaje, alCerrar }: { mensaje: string | null; alCerrar: () => void }) {
  if (!mensaje) return null;
  return (
    <View accessibilityRole="alert" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, backgroundColor: c.superficie, borderWidth: 1, borderColor: c.errorBorde, borderRadius: 12, paddingLeft: 16, padding: 4 }}>
      <T estilo={[s.chico, { flex: 1 }]}>{mensaje}</T>
      <BotonIcono etiqueta="Cerrar aviso" alPresionar={alCerrar} sinBorde><X size={18} color={c.tintaSuave} /></BotonIcono>
    </View>
  );
}

export function SinPerfil({ que }: { que: string }) {
  const ir = useIr();
  return (
    <View style={s.tarjeta}>
      <T estilo={s.seccionTitulo}>Primero, tu objetivo</T>
      <T>Con tu peso, altura, edad y días de entreno calculamos tu meta de calorías y {que}.</T>
      <Boton texto="Responder el cuestionario" variante="nutricion" alPresionar={() => ir('cuestionario')} />
      <T estilo={s.meta}>Son 5 pasos cortos. Al final te recomendamos un plan de alimentación y un programa de entrenamiento.</T>
    </View>
  );
}

/** Confirmación en línea antes de borrar. */
export function Confirmar({ pregunta, alCancelar, alConfirmar }: { pregunta: string; alCancelar: () => void; alConfirmar: () => void }) {
  return (
    <View accessibilityLabel={pregunta} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingVertical: 8 }}>
      <T estilo={[s.chico, s.fuerte, { color: c.error, flexShrink: 1 }]}>{pregunta}</T>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <Boton texto="Cancelar" chico variante="neutro" alPresionar={alCancelar} />
        <Boton texto="Quitar" chico variante="peligro" alPresionar={alConfirmar} />
      </View>
    </View>
  );
}

/** Cabecera de subpantalla con botón de vuelta a su pestaña. */
export function SubCabecera({ volver, nombreVolver, titulo, meta }: { volver: Ruta; nombreVolver: string; titulo: string; meta?: string }) {
  const ir = useIr();
  return (
    <View style={{ gap: 4 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Volver a ${nombreVolver}`} onPress={() => ir(volver)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginLeft: -6 }}>
        <ChevronLeft size={20} color={c.tinta} />
        <Text style={{ fontSize: 14, fontWeight: '700', color: c.tinta }}>{nombreVolver}</Text>
      </Pressable>
      <Cabecera titulo={titulo} meta={meta} />
    </View>
  );
}
