import { Pressable, Text, TextInput, View } from 'react-native';
import { ChevronLeft, Clock } from 'lucide-react-native';
import { formatearNumero, NOMBRE_AREA, plantillaPorId, type AreaConsejo, type Etiqueta, type Momento } from '@nutri/core';
import { useConsejos, useProgramas, useRecetas } from '@nutri/datos';
import { AvisoAccion, Barra, Boton, Cargando, color as c, CONDENSADA, ErrorCarga, s, SinPerfil, SubCabecera, T, useIr } from '../ui';

// Recetas, Programas y Consejos (subpantallas de Comidas, Entrenar y Asistente).

const MOMENTOS: { id: Momento | null; nombre: string }[] = [
  { id: null, nombre: 'Todas' }, { id: 'desayuno', nombre: 'Desayuno' }, { id: 'almuerzo', nombre: 'Almuerzo' }, { id: 'cena', nombre: 'Cena' }, { id: 'snack', nombre: 'Snack' },
];
const ETIQUETA: Partial<Record<Etiqueta, string>> = { vegana: 'Vegana', vegetariana: 'Vegetariana', pescado: 'Pescado', mariscos: 'Mariscos', lactosa: 'Con lactosa', gluten: 'Con gluten', huevo: 'Con huevo', frutos_secos: 'Con frutos secos' };
const texEtiquetas = (e: Etiqueta[]) => e.filter((x) => !(x === 'vegetariana' && e.includes('vegana'))).map((x) => ETIQUETA[x]).join(' · ');

function Chip({ texto, activo, alPresionar, acento = c.tinta }: { texto: string; activo: boolean; alPresionar: () => void; acento?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: activo }} onPress={alPresionar}
      style={{ minHeight: 44, minWidth: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: activo ? acento : c.linea, backgroundColor: activo ? acento : c.superficie, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ fontSize: 14, fontWeight: '700', color: activo ? c.blanco : c.tinta }}>{texto}</Text>
    </Pressable>
  );
}

export function Recetas() {
  const r = useRecetas();
  const a = r.abierta;
  if (a) {
    return (
      <View style={s.pantalla}>
        <Pressable accessibilityRole="button" accessibilityLabel="Volver a Recetas" onPress={() => r.abrir(null)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', marginLeft: -6 }}>
          <ChevronLeft size={20} color={c.tinta} /><Text style={{ fontSize: 14, fontWeight: '700', color: c.tinta }}>Recetas</Text>
        </Pressable>
        <View>
          <T estilo={s.meta}>{a.minutos} min · {formatearNumero(a.kcal)} kcal · {a.proteinaG} g proteína</T>
          <Text accessibilityRole="header" style={s.titulo}>{a.nombre}</Text>
          {a.etiquetas.length > 0 && <T estilo={[s.chico, s.suave]}>{texEtiquetas(a.etiquetas)}</T>}
        </View>
        <View style={s.seccion}>
          <T estilo={s.seccionTitulo} accessibilityRole="header">Ingredientes (1 porción)</T>
          <View style={s.lista}>
            {a.ingredientes.map((i, k) => (
              <View key={i.clave} style={[s.fila, { minHeight: 48 }, k === 0 && s.sinBorde]}>
                <T>{i.nombre}</T>
                <T estilo={[s.chico, s.fuerte]}>{i.unidad === 'un' ? formatearNumero(i.cantidad, i.cantidad % 1 ? 2 : 0) : `${i.cantidad} ${i.unidad}`}</T>
              </View>
            ))}
          </View>
        </View>
        <View style={s.seccion}>
          <T estilo={s.seccionTitulo} accessibilityRole="header">Preparación</T>
          <View style={s.tarjeta}>
            {a.pasos.map((p, k) => (
              <View key={p} style={{ flexDirection: 'row', gap: 8 }}>
                <Text style={{ fontSize: 16, fontFamily: CONDENSADA, color: c.nutricion, width: 20 }}>{k + 1}.</Text>
                <T estilo={{ flex: 1 }}>{p}</T>
              </View>
            ))}
          </View>
        </View>
        <View style={[s.tarjeta, { gap: 4 }]}>
          <T estilo={s.chico}>Proteína {a.proteinaG} g · Carbohidratos {a.carbosG} g · Grasas {a.grasasG} g</T>
        </View>
      </View>
    );
  }
  return (
    <View style={s.pantalla}>
      <SubCabecera volver="comidas" nombreVolver="Comidas" titulo="Recetas" meta={`${r.lista.length} de ${r.total} recetas`} />
      {r.estado === 'cargando' && <Cargando texto="Cargando recetas…" />}
      {r.estado === 'error' && <ErrorCarga mensaje={r.error ?? ''} alReintentar={r.recargar} />}
      {r.estado === 'listo' && (
        <>
          <View style={{ gap: 4 }}>
            <T estilo={s.etiqueta}>Buscar por nombre o ingrediente</T>
            <TextInput accessibilityLabel="Buscar por nombre o ingrediente" value={r.texto} onChangeText={r.setTexto} placeholder="Ej.: lentejas, pollo, avena" placeholderTextColor={c.tintaSuave} style={s.input} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {MOMENTOS.map((m) => <Chip key={m.nombre} texto={m.nombre} activo={r.momento === m.id} alPresionar={() => r.setMomento(m.id)} />)}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {r.tienePreferencias && <Chip texto="Solo para mi dieta" activo={r.soloCompatibles} acento={c.entreno} alPresionar={() => r.setSoloCompatibles(!r.soloCompatibles)} />}
            <Chip texto="15 min o menos" activo={r.soloRapidas} acento={c.entreno} alPresionar={() => r.setSoloRapidas(!r.soloRapidas)} />
          </View>
          {r.lista.length === 0 ? (
            <View style={s.vacioPunteado}><T estilo={[s.chico, s.suave]}>No hay recetas con esos filtros. Prueba quitando alguno.</T></View>
          ) : (
            <View style={[s.lista, { paddingHorizontal: 0 }]}>
              {r.lista.map((x, k) => (
                <Pressable key={x.id} accessibilityRole="button" onPress={() => r.abrir(x.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 60, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: k === 0 ? 0 : 1, borderTopColor: c.separador }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T estilo={s.fuerte}>{x.nombre}</T>
                    <T estilo={[s.chico, s.suave]}>{formatearNumero(x.kcal)} kcal · {x.proteinaG} g proteína{x.etiquetas.length ? ` · ${texEtiquetas(x.etiquetas)}` : ''}</T>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Clock size={14} color={c.tintaSuave} /><T estilo={[s.chico, s.suave]}>{x.minutos} min</T></View>
                </Pressable>
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}

export function Programas() {
  const p = useProgramas();
  const ir = useIr();
  return (
    <View style={s.pantalla}>
      <SubCabecera volver="entrenar" nombreVolver="Entrenar" titulo="Programas" meta="Plantillas de varias semanas según tu nivel y equipamiento" />
      <AvisoAccion mensaje={p.errorAccion} alCerrar={p.limpiarError} />
      {p.estado === 'cargando' && <Cargando texto="Cargando programas…" />}
      {p.estado === 'error' && <ErrorCarga mensaje={p.error ?? ''} alReintentar={p.recargar} />}
      {p.sinPerfil && <SinPerfil que="un programa a tu medida" />}
      {p.estado === 'listo' && !p.sinPerfil && (
        <>
          {p.sinCuestionario && (
            <View style={s.tarjeta}>
              <T>Responde el cuestionario para que la recomendación considere tu nivel, equipamiento y lesiones.</T>
              <Boton texto="Responder el cuestionario" variante="bordeEntreno" alPresionar={() => ir('cuestionario')} />
            </View>
          )}
          {p.actual && p.semana && (
            <View style={s.tarjeta}>
              <T estilo={s.meta}>Programa actual · semana {p.semana} de {p.actual.semanas}</T>
              <T estilo={s.subtitulo}>{p.actual.nombre}</T>
              <Barra pct={Math.round((p.semana / p.actual.semanas) * 100)} etiqueta="Avance del programa" colorRelleno={c.entreno} />
              <T estilo={s.chico}>{p.actual.progresion}</T>
              <Boton texto="Dejar el programa" variante="neutro" alPresionar={() => p.elegir(null)} />
            </View>
          )}
          <View style={s.seccion}>
            <T estilo={s.seccionTitulo} accessibilityRole="header">{p.actual ? 'Otros programas' : 'Recomendados para ti'}</T>
            {p.recomendaciones.filter((r) => r.item.id !== p.actual?.id).map((r, i) => (
              <View key={r.item.id} style={[s.tarjeta, { gap: 8 }]}>
                <View style={s.seccionCab}>
                  <T estilo={[s.fuerte, { flexShrink: 1 }]} accessibilityRole="header">{r.item.nombre}</T>
                  {i === 0 && !p.actual && <Text style={{ fontSize: 14, fontWeight: '700', color: c.entreno }}>Recomendado</Text>}
                </View>
                <T estilo={s.chico}>{r.item.descripcion}</T>
                <T estilo={[s.chico, s.suave]}>{r.item.semanas} semanas · {r.item.dias.min} a {r.item.dias.max} días · Sesiones: {r.item.sesiones.map((x) => plantillaPorId(x)?.nombre).join(', ')}</T>
                {r.razones.map((x) => <Text key={x} style={{ fontSize: 14, color: c.entreno }}>{x}</Text>)}
                <Boton texto="Empezar este programa" variante="entreno" etiqueta={`Empezar ${r.item.nombre}`} alPresionar={() => p.elegir(r.item.id)} />
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const COLOR: Record<AreaConsejo, string> = { alimentacion: c.nutricion, entreno: c.entreno, descanso: c.tintaSuave, salud: c.tinta };

export function Consejos() {
  const k = useConsejos();
  const personales = k.consejos.filter((x) => x.motivo);
  const generales = k.consejos.filter((x) => !x.motivo);
  return (
    <View style={s.pantalla}>
      <SubCabecera volver="asistente" nombreVolver="Asistente" titulo="Consejos" meta="Alimentación, salud, descanso y estado físico" />
      {k.estado === 'cargando' && <Cargando texto="Preparando tus consejos…" />}
      {k.estado === 'error' && <ErrorCarga mensaje={k.error ?? ''} alReintentar={k.recargar} />}
      {k.estado === 'listo' && (
        <>
          <View style={s.seccion}>
            <T estilo={s.seccionTitulo} accessibilityRole="header">Para ti, según tus datos</T>
            {personales.length === 0
              ? <View style={s.vacioPunteado}><T estilo={[s.chico, s.suave]}>Registra comidas, sueño y entrenos unos días y aquí verás consejos según tus datos.</T></View>
              : personales.map((x) => (
                <View key={x.id} style={[s.tarjeta, { gap: 6 }]}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: COLOR[x.area] }}>{NOMBRE_AREA[x.area]}</Text>
                  <T estilo={s.fuerte}>{x.titulo}</T>
                  <T estilo={[s.chico, s.suave]}>{x.motivo}</T>
                  <T>{x.texto}</T>
                </View>
              ))}
          </View>
          <View style={s.seccion}>
            <T estilo={s.seccionTitulo} accessibilityRole="header">Buenas prácticas</T>
            <View style={s.lista}>
              {generales.map((x, i) => (
                <View key={x.id} style={{ paddingVertical: 12, gap: 2, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.separador }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: COLOR[x.area] }}>{NOMBRE_AREA[x.area]}</Text>
                  <T estilo={s.fuerte}>{x.titulo}</T>
                  <T estilo={s.chico}>{x.texto}</T>
                </View>
              ))}
            </View>
          </View>
          <T estilo={s.meta}>Orientación general, no consejo médico. Ante dudas de salud, consulta a un profesional.</T>
        </>
      )}
    </View>
  );
}
