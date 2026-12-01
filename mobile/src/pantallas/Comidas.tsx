import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Calculator, Minus, Plus, ScanBarcode, X } from 'lucide-react-native';
import { ALIMENTOS_FRECUENTES, BORRADOR_ALIMENTO_VACIO, buscarAlimento, calcularAlimento, fechaLarga, formatearNumero, FUENTE_OPEN_FOOD_FACTS, productoABorrador, propioAProducto, type BorradorAlimento, type Momento, type Producto } from '@nutri/core';
import { BORRADOR_VACIO, useApp, useBuscadorAlimentos, useComidas, validarComida, VASOS_META, type BorradorComida, type ErroresComida } from '@nutri/datos';
import { Escaner } from '../componentes/Escaner';
import { FormAlimento } from '../componentes/FormAlimento';
import { AvisoAccion, Barra, Boton, BotonIcono, Cabecera, Cargando, color as c, CONDENSADA, Confirmar, Enlace, ErrorCarga, s, Segmentado, T, useIr } from '../ui';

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

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Boton texto="Plan y compras" variante="bordeNutricion" estilo={{ flex: 1 }} alPresionar={() => ir('plan')} />
            <Boton texto="Recetas" variante="bordeNutricion" estilo={{ flex: 1 }} alPresionar={() => ir('recetas')} />
          </View>
          <Boton texto="Mis alimentos" variante="bordeNutricion" ancho alPresionar={() => ir('mis-alimentos')} />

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
                abierta !== sec.id && (
                  <View style={[s.vacioPunteado, { gap: 8 }]}>
                    <T estilo={[s.chico, s.suave]}>Sin registros en {sec.nombre.toLowerCase()}.</T>
                    {sec.ayer.cantidad > 0 && (
                      <Boton texto={`Repetir lo de ayer (${formatearNumero(sec.ayer.kcal)} kcal)`} chico variante="neutro" desactivado={m.guardando}
                        etiqueta={`Repetir ${sec.nombre.toLowerCase()} de ayer: ${sec.ayer.cantidad} ${sec.ayer.cantidad === 1 ? 'registro' : 'registros'}, ${formatearNumero(sec.ayer.kcal)} kcal`}
                        alPresionar={() => void m.copiarDeAyer(sec.id)} />
                    )}
                  </View>
                )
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

  const usarCalculo = (k: { nombre: string; kcal: number; proteinaG: number; carbosG: number; grasasG: number }) => {
    const nuevo = { nombre: k.nombre, kcal: String(k.kcal), proteinaG: String(k.proteinaG), carbosG: String(k.carbosG), grasasG: String(k.grasasG) };
    setB(nuevo);
    setErrores(validarComida(nuevo));
  };

  return (
    <View accessibilityLabel={`Agregar comida a ${momento}`} style={s.tarjeta}>
      <Calculadora alUsar={usarCalculo} />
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

function FilaProducto({ p, alElegir }: { p: Producto; alElegir: (p: Producto) => void }) {
  const origen = p.origen === 'propio' ? ' · Mío' : p.origen === 'openfoodfacts' ? ` · ${p.marca ?? 'Producto'}` : '';
  const detalle = p.faltantes.length ? 'Faltan datos: los completas antes de usarlo' : `${p.kcal} kcal por 100 g${p.porcion.gramos !== 100 || p.porcion.nombre !== '100 g' ? ` · ${p.porcion.nombre} = ${p.porcion.gramos} g` : ''}`;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${p.nombre}${origen}. ${detalle}`} onPress={() => alElegir(p)} style={{ minHeight: 52, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: c.superficie }}>
      <T>{p.nombre}<Text style={{ fontSize: 14, color: c.tintaSuave }}>{origen}</Text></T>
      <T estilo={[s.chico, s.suave]}>{detalle}</T>
    </Pressable>
  );
}

type Valores = { nombre: string; kcal: number; proteinaG: number; carbosG: number; grasasG: number };

function Calculadora({ alUsar }: { alUsar: (k: Valores) => void }) {
  const [abierta, setAbierta] = useState(false);
  if (!abierta) return <Boton texto="Calcular calorías de un alimento" chico variante="bordeNutricion" icono={<Calculator size={16} color={c.nutricion} />} alPresionar={() => setAbierta(true)} />;
  return <CalculadoraAbierta alUsar={(v) => { alUsar(v); setAbierta(false); }} alCerrar={() => setAbierta(false)} />;
}

function CalculadoraAbierta({ alUsar, alCerrar }: { alUsar: (k: Valores) => void; alCerrar: () => void }) {
  const b = useBuscadorAlimentos();
  const [texto, setTexto] = useState('');
  const [codigo, setCodigo] = useState('');
  const [msgCodigo, setMsgCodigo] = useState<string | null>(null);
  const [buscandoCodigo, setBuscandoCodigo] = useState(false);
  const [escaneando, setEscaneando] = useState(false);
  const [elegido, setElegido] = useState<Producto | null>(null);
  const [completar, setCompletar] = useState<{ borrador: BorradorAlimento; aviso: string } | null>(null);
  const [guardado, setGuardado] = useState<string | null>(null);
  const [cantidad, setCantidad] = useState('1');
  const [unidad, setUnidad] = useState<'porcion' | 'g'>('porcion');

  const elegir = (p: Producto) => {
    setGuardado(null);
    if (p.faltantes.length) return setCompletar({ borrador: productoABorrador(p), aviso: `A "${p.nombre}" le faltan datos o tiene valores dudosos en la base. Revísalos con la etiqueta del envase y guárdalo en tus alimentos.` });
    setElegido(p);
    setCantidad('1');
    setUnidad('porcion');
  };
  const buscarCodigo = async (cod: string) => {
    setBuscandoCodigo(true);
    setMsgCodigo(null);
    const r = await b.buscarCodigo(cod);
    setBuscandoCodigo(false);
    if (r.error) return setMsgCodigo(r.error);
    if (r.producto) return elegir(r.producto);
    setCompletar({ borrador: { ...BORRADOR_ALIMENTO_VACIO, codigo: cod.replace(/\D/g, '') }, aviso: 'Este código no está en la base de productos. Guárdalo con los datos de la etiqueta y la próxima vez lo encontrarás al tiro.' });
  };

  if (escaneando) return <Escaner alCerrar={() => setEscaneando(false)} alLeer={(cod) => { setEscaneando(false); setCodigo(cod); void buscarCodigo(cod); }} />;
  if (completar) {
    return (
      <FormAlimento inicial={completar.borrador} aviso={completar.aviso} textoGuardar="Guardar y usar" ocupado={b.ocupado} alCancelar={() => setCompletar(null)}
        alGuardar={async (br) => {
          const r = await b.guardarPropio(br);
          if (r.guardado) { setCompletar(null); setElegido(propioAProducto(r.guardado)); setCantidad('1'); setUnidad('porcion'); setGuardado('Guardado en Mis alimentos.'); }
          return r.errores;
        }} />
    );
  }

  const n = Number(cantidad.replace(',', '.'));
  const valida = Number.isFinite(n) && n > 0 && n <= (unidad === 'g' ? 3000 : 20);
  const calc = elegido && valida ? calcularAlimento(elegido, n, unidad) : null;
  const locales = elegido ? [] : b.locales(texto);

  return (
    <View accessibilityLabel="Calculadora de calorías" style={{ gap: 8, padding: 12, borderRadius: 12, backgroundColor: c.fondo }}>
      <AvisoAccion mensaje={b.errorAccion} alCerrar={b.limpiarError} />
      {!elegido ? (
        <>
          <Boton texto={buscandoCodigo ? 'Buscando el producto…' : 'Escanear código de barras'} variante="nutricion" desactivado={buscandoCodigo} icono={<ScanBarcode size={18} color={buscandoCodigo ? c.tintaSuave : c.blanco} />} alPresionar={() => setEscaneando(true)} />
          {msgCodigo && <T accessibilityLiveRegion="polite" estilo={s.error}>{msgCodigo}</T>}
          <T estilo={s.etiqueta}>Buscar alimento o producto</T>
          <TextInput accessibilityLabel="Buscar alimento o producto" value={texto} maxLength={60} onChangeText={(t) => { setTexto(t); b.limpiarInternet(); }} placeholder="Ej.: arroz, yogur, galletas" placeholderTextColor={c.tintaSuave} style={s.input} />
          {locales.map((p) => <FilaProducto key={p.id} p={p} alElegir={elegir} />)}
          {texto.trim().length >= 2 && b.internetDisponible && b.red === 'inactivo' && <Boton texto={`Buscar «${texto.trim()}» en productos envasados`} chico variante="bordeNutricion" alPresionar={() => void b.buscarEnInternet(texto)} />}
          {b.red === 'buscando' && <T accessibilityLiveRegion="polite" estilo={[s.chico, s.suave]}>Buscando productos…</T>}
          {b.red === 'error' && <T estilo={s.error}>{b.errorRed}</T>}
          {b.red === 'listo' && (b.enInternet.length ? (
            <>
              {b.enInternet.map((p) => <FilaProducto key={p.id} p={p} alElegir={elegir} />)}
              <T estilo={s.meta}>Datos de productos: {FUENTE_OPEN_FOOD_FACTS}. Pueden tener errores: compáralos con la etiqueta.</T>
            </>
          ) : <T estilo={[s.chico, s.suave]}>No encontramos productos con ese nombre. Prueba con menos palabras o escanea el código.</T>)}
          <T estilo={s.etiqueta}>O escribe el código de barras</T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput accessibilityLabel="Código de barras" keyboardType="number-pad" maxLength={14} value={codigo} onChangeText={(t) => { setCodigo(t.replace(/\D/g, '')); setMsgCodigo(null); }} placeholder="13 dígitos" placeholderTextColor={c.tintaSuave} style={[s.input, { flex: 1 }]} />
            <Boton texto="Buscar" chico variante="bordeNutricion" desactivado={codigo.length < 8 || buscandoCodigo} alPresionar={() => void buscarCodigo(codigo)} />
          </View>
          <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap' }}>
            <Enlace texto="Crear un alimento nuevo" alPresionar={() => setCompletar({ borrador: { ...BORRADOR_ALIMENTO_VACIO, nombre: texto.trim() }, aviso: '' })} />
            <Enlace texto="Cerrar calculadora" alPresionar={alCerrar} />
          </View>
        </>
      ) : (
        <>
          <View style={s.seccionCab}><T estilo={[s.fuerte, { flexShrink: 1 }]}>{elegido.nombre}{elegido.origen === 'propio' ? ' · Mío' : elegido.marca ? ` · ${elegido.marca}` : ''}</T><Enlace texto="Cambiar" alPresionar={() => setElegido(null)} /></View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <View style={{ flex: 1, gap: 4 }}>
              <T estilo={s.etiqueta}>Cantidad</T>
              <TextInput accessibilityLabel="Cantidad" keyboardType="decimal-pad" value={cantidad} onChangeText={setCantidad} style={[s.input, !valida ? { borderColor: c.error } : null]} />
            </View>
            <Segmentado etiqueta="Unidad" valor={unidad} alCambiar={(u) => { setUnidad(u); setCantidad(u === 'g' ? String(elegido.porcion.gramos) : '1'); }} opciones={[{ id: 'porcion', nombre: 'Porción' }, { id: 'g', nombre: 'Gramos' }]} estilo={{ flex: 1 }} />
          </View>
          {!valida && <T estilo={s.error}>{unidad === 'g' ? 'Usa entre 1 y 3.000 g.' : 'Usa entre 0,25 y 20 porciones.'}</T>}
          {unidad === 'porcion' && <T estilo={s.meta}>1 porción = {elegido.porcion.nombre} ({elegido.porcion.gramos} g)</T>}
          {calc && <T accessibilityLiveRegion="polite" estilo={s.chico}>{formatearNumero(calc.kcal)} kcal · {formatearNumero(calc.proteinaG, 1)} g proteína · {formatearNumero(calc.carbosG, 1)} g carbos · {formatearNumero(calc.grasasG, 1)} g grasas ({calc.gramos} g)</T>}
          {elegido.origen === 'openfoodfacts' && <T estilo={s.meta}>Fuente: {FUENTE_OPEN_FOOD_FACTS}.</T>}
          {guardado && <T accessibilityLiveRegion="polite" estilo={s.ok}>{guardado}</T>}
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Boton texto="Usar estos valores" chico variante="nutricion" desactivado={!calc} alPresionar={() => { if (calc) alUsar(calc); }} />
            {elegido.origen === 'openfoodfacts' && <Boton texto="Guardar en mis alimentos" chico variante="neutro" desactivado={b.ocupado} alPresionar={async () => {
              const r = await b.guardarPropio(productoABorrador(elegido));
              if (r.guardado) { setElegido(propioAProducto(r.guardado)); setGuardado('Guardado en Mis alimentos.'); }
            }} />}
          </View>
        </>
      )}
    </View>
  );
}
