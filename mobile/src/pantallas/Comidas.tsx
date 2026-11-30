import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Minus, Plus, X } from 'lucide-react-native';
import { ALIMENTOS_FRECUENTES, buscarAlimento, fechaLarga, formatearNumero, type Momento } from '@nutri/core';
import { BORRADOR_VACIO, useApp, useComidas, validarComida, VASOS_META, type BorradorComida, type ErroresComida } from '@nutri/datos';
import { AvisoAccion, Barra, Boton, BotonIcono, Cabecera, Cargando, color as c, CONDENSADA, Confirmar, ErrorCarga, s, T, useIr } from '../ui';

export function Comidas() {
  const { hoy } = useApp();
  const m = useComidas();
  const ir = useIr();
  const [abierta, setAbierta] = useState<Momento | null>(null);
  const [borrando, setBorrando] = useState<string | null>(null);

  return (
    <View style={s.pantalla}>
      <Cabecera
        meta={fechaLarga(hoy)}
        titulo="Comidas"
        derecha={m.estado === 'listo' ? (
          <Text style={{ fontSize: 28, fontFamily: CONDENSADA, color: c.nutricion }}>
            {formatearNumero(m.totalKcal)}<Text style={{ fontSize: 14, color: c.tintaSuave }}>{m.metaKcal ? ` / ${formatearNumero(m.metaKcal)}` : ''} kcal</Text>
          </Text>
        ) : undefined}
      />
      <AvisoAccion mensaje={m.errorAccion} alCerrar={m.limpiarError} />
      {m.estado === 'cargando' && <Cargando texto="Cargando tus comidas…" />}
      {m.estado === 'error' && <ErrorCarga mensaje={m.error ?? ''} alReintentar={m.recargar} />}

      {m.estado === 'listo' && (
        <>
          <View style={s.lista}>
            <View style={{ paddingVertical: 14, gap: 8 }}>
              <View style={s.seccionCab}>
                <T estilo={s.chico}>Proteína</T>
                <T estilo={[s.chico, s.fuerte]}>{m.totalProteina}{m.metaProteina ? ` / ${m.metaProteina}` : ''} g</T>
              </View>
              <Barra pct={m.pctProteina} etiqueta="Proteína consumida" />
            </View>
            <View style={s.fila}>
              <View style={{ gap: 6 }}>
                <T estilo={s.chico}>Agua · {m.vasos} de {VASOS_META} vasos</T>
                <View style={{ flexDirection: 'row', gap: 4 }} importantForAccessibility="no-hide-descendants">
                  {Array.from({ length: VASOS_META }, (_, i) => <View key={i} style={{ width: 12, height: 16, borderRadius: 3, borderWidth: 1.5, borderColor: c.nutricion, backgroundColor: i < m.vasos ? c.nutricion : 'transparent' }} />)}
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <BotonIcono etiqueta="Quitar un vaso de agua" desactivado={m.vasos === 0} alPresionar={() => m.cambiarAgua(-1)}><Minus size={18} color={c.tinta} /></BotonIcono>
                <BotonIcono etiqueta="Agregar un vaso de agua" alPresionar={() => m.cambiarAgua(1)}><Plus size={18} color={c.tinta} /></BotonIcono>
              </View>
            </View>
          </View>

          <Boton texto="Plan de la semana y lista de compras" variante="bordeNutricion" ancho alPresionar={() => ir('plan')} />

          {m.diaVacio && (
            <T estilo={{ padding: 16, borderRadius: 14, backgroundColor: c.nutricionTinte, overflow: 'hidden' }}>
              Aún no registras comidas hoy. Empieza por lo último que comiste: con una sola comida el asistente ya puede darte ideas.
            </T>
          )}
          {!m.metaKcal && <T estilo={s.meta}>Define tu objetivo para ver cuánto te queda de calorías y proteína.</T>}

          {m.secciones.map((sec) => (
            <View key={sec.id} style={s.seccion}>
              <View style={[s.seccionCab, { alignItems: 'center' }]}>
                <T estilo={s.seccionTitulo} accessibilityRole="header">
                  {sec.nombre}{sec.kcal > 0 ? <Text style={{ fontSize: 14, fontWeight: '500', color: c.tintaSuave }}> {formatearNumero(sec.kcal)} kcal</Text> : null}
                </T>
                {abierta !== sec.id && <Boton texto="Agregar" chico variante="bordeNutricion" etiqueta={`Agregar a ${sec.nombre}`} icono={<Plus size={16} strokeWidth={2.25} color={c.nutricion} />} alPresionar={() => setAbierta(sec.id)} />}
              </View>
              {abierta === sec.id && (
                <FormComida momento={sec.nombre} guardando={m.guardando} alCancelar={() => setAbierta(null)} alGuardar={async (b) => { if (await m.agregar(sec.id, b)) setAbierta(null); }} />
              )}
              {sec.items.length > 0 ? (
                <View style={s.lista}>
                  {sec.items.map((it, i) => (
                    <View key={it.id} style={[s.fila, { minHeight: 60 }, i === 0 && s.sinBorde]}>
                      {borrando === it.id ? (
                        <Confirmar pregunta={`¿Quitar ${it.nombre}?`} alCancelar={() => setBorrando(null)} alConfirmar={() => { setBorrando(null); m.borrar(it.id); }} />
                      ) : (
                        <>
                          <View style={{ flex: 1 }}>
                            <T>{it.nombre}</T>
                            <T estilo={[s.chico, s.suave]}>{formatearNumero(it.kcal)} kcal · {formatearNumero(it.proteinaG, it.proteinaG % 1 ? 1 : 0)} g proteína</T>
                          </View>
                          <BotonIcono etiqueta={`Quitar ${it.nombre}`} sinBorde alPresionar={() => setBorrando(it.id)}><X size={18} color={c.tintaSuave} /></BotonIcono>
                        </>
                      )}
                    </View>
                  ))}
                </View>
              ) : (
                abierta !== sec.id && <View style={s.vacioPunteado}><T estilo={[s.chico, s.suave]}>Sin registros en {sec.nombre.toLowerCase()}.</T></View>
              )}
            </View>
          ))}
        </>
      )}
    </View>
  );
}

const CAMPOS: { k: keyof BorradorComida; etiqueta: string; teclado: 'default' | 'number-pad' | 'decimal-pad' }[] = [
  { k: 'kcal', etiqueta: 'Calorías (kcal)', teclado: 'number-pad' },
  { k: 'proteinaG', etiqueta: 'Proteína (g)', teclado: 'decimal-pad' },
  { k: 'carbosG', etiqueta: 'Carbohidratos (g)', teclado: 'decimal-pad' },
  { k: 'grasasG', etiqueta: 'Grasas (g)', teclado: 'decimal-pad' },
];

function FormComida({ momento, guardando, alCancelar, alGuardar }: { momento: string; guardando: boolean; alCancelar: () => void; alGuardar: (b: BorradorComida) => Promise<void> }) {
  const [b, setB] = useState<BorradorComida>(BORRADOR_VACIO);
  const [errores, setErrores] = useState<ErroresComida>({});
  const [tocados, setTocados] = useState<Partial<Record<keyof BorradorComida, boolean>>>({});
  const sugerencias = b.nombre.trim().length >= 2 && !buscarAlimento(b.nombre)
    ? ALIMENTOS_FRECUENTES.filter((a) => a.nombre.toLowerCase().includes(b.nombre.trim().toLowerCase())).slice(0, 4)
    : [];

  const cambiar = (k: keyof BorradorComida, v: string) => {
    const nuevo = { ...b, [k]: v };
    setB(nuevo);
    if (errores[k]) setErrores((e) => ({ ...e, [k]: validarComida(nuevo)[k] }));
  };
  const elegir = (nombre: string) => {
    const a = buscarAlimento(nombre);
    if (!a) return;
    const nuevo = { nombre: a.nombre, kcal: String(a.kcal), proteinaG: String(a.proteinaG), carbosG: String(a.carbosG), grasasG: String(a.grasasG) };
    setB(nuevo);
    setErrores(validarComida(nuevo));
  };
  const salir = (k: keyof BorradorComida) => {
    setTocados((t) => ({ ...t, [k]: true }));
    setErrores((e) => ({ ...e, [k]: validarComida(b)[k] }));
  };
  const enviar = async () => {
    const e = validarComida(b);
    setErrores(e);
    setTocados({ nombre: true, kcal: true, proteinaG: true, carbosG: true, grasasG: true });
    if (Object.keys(e).length === 0) await alGuardar(b);
  };
  const campo = (k: keyof BorradorComida, etiqueta: string, teclado: 'default' | 'number-pad' | 'decimal-pad', ancho?: boolean) => {
    const err = tocados[k] ? errores[k] : undefined;
    return (
      <View key={k} style={{ gap: 4, flexBasis: ancho ? '100%' : '47%', flexGrow: 1 }}>
        <T estilo={s.etiqueta} nativeID={`etq-${k}`}>{etiqueta}</T>
        <TextInput accessibilityLabel={etiqueta} accessibilityLabelledBy={`etq-${k}`} value={b[k]} onChangeText={(v) => cambiar(k, v)} onBlur={() => salir(k)} keyboardType={teclado} autoFocus={k === 'nombre'} style={[s.input, err ? { borderColor: c.error } : null]} />
        {err && <T estilo={s.error}>{err}</T>}
      </View>
    );
  };

  return (
    <View accessibilityLabel={`Agregar comida a ${momento}`} style={s.tarjeta}>
      {campo('nombre', 'Qué comiste', 'default', true)}
      {sugerencias.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {sugerencias.map((a) => (
            <Pressable key={a.nombre} accessibilityRole="button" accessibilityLabel={`Usar ${a.nombre}, ${a.kcal} kcal`} onPress={() => elegir(a.nombre)} style={{ minHeight: 44, paddingHorizontal: 12, borderRadius: 22, borderWidth: 1, borderColor: c.linea, justifyContent: 'center' }}>
              <Text style={{ fontSize: 14, color: c.tinta }}>{a.nombre}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{CAMPOS.map((f) => campo(f.k, f.etiqueta, f.teclado))}</View>
      <T estilo={s.meta}>Escribe un alimento frecuente y tócalo para completar los valores, o escríbelos tú.</T>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Boton texto="Cancelar" variante="neutro" alPresionar={alCancelar} />
        <Boton texto={guardando ? 'Guardando…' : 'Guardar comida'} variante="nutricion" desactivado={guardando} alPresionar={() => void enviar()} />
      </View>
    </View>
  );
}
