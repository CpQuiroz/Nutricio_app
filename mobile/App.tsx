import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Dumbbell, MessageCircle, Sun, Target, Utensils } from 'lucide-react-native';
import type { Session } from '@supabase/supabase-js';
import { useFonts } from 'expo-font';
import { ArchivoNarrow_700Bold } from '@expo-google-fonts/archivo-narrow';
import { ProveedorApp } from '@nutri/datos';
import { crearContexto, supabase } from './src/config';
import { Asistente } from './src/pantallas/Asistente';
import { Comidas } from './src/pantallas/Comidas';
import { Entrenar } from './src/pantallas/Entrenar';
import { Hoy } from './src/pantallas/Hoy';
import { Ingresar } from './src/pantallas/Ingresar';
import { Objetivo } from './src/pantallas/Objetivo';
import { Cuenta, Privacidad } from './src/pantallas/Cuenta';
import { PlanComidas } from './src/pantallas/PlanComidas';
import { Progreso } from './src/pantallas/Progreso';
import { Cuestionario } from './src/pantallas/Cuestionario';
import { Consejos, Programas, Recetas } from './src/pantallas/Biblioteca';
import { MisAlimentos } from './src/pantallas/MisAlimentos';
import { color as c, NavCtx, PADRE, type Pestana, type Ruta } from './src/ui';

const TABS: { id: Pestana; nombre: string; Icono: typeof Sun }[] = [
  { id: 'hoy', nombre: 'Hoy', Icono: Sun },
  { id: 'objetivo', nombre: 'Objetivo', Icono: Target },
  { id: 'entrenar', nombre: 'Entrenar', Icono: Dumbbell },
  { id: 'comidas', nombre: 'Comidas', Icono: Utensils },
  { id: 'asistente', nombre: 'Asistente', Icono: MessageCircle },
];

function Pantallas({ alCerrarSesion, correo }: { alCerrarSesion?: () => void; correo?: string }) {
  const [ruta, setRuta] = useState<Ruta>('hoy');
  const scroll = useRef<ScrollView>(null);
  const ir = (r: Ruta) => {
    setRuta(r);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  return (
    <NavCtx.Provider value={ir}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: 8 }}>
          {/* key: cada pestaña se monta de nuevo y relee sus datos */}
          {ruta === 'hoy' && <Hoy key="hoy" />}
          {ruta === 'objetivo' && <Objetivo key="objetivo" />}
          {ruta === 'progreso' && <Progreso key="progreso" />}
          {ruta === 'cuenta' && <Cuenta key="cuenta" correo={correo} alCerrarSesion={alCerrarSesion} />}
          {ruta === 'privacidad' && <Privacidad key="privacidad" />}
          {ruta === 'plan' && <PlanComidas key="plan" />}
          {ruta === 'cuestionario' && <Cuestionario key="cuestionario" />}
          {ruta === 'recetas' && <Recetas key="recetas" />}
          {ruta === 'mis-alimentos' && <MisAlimentos key="mis-alimentos" />}
          {ruta === 'programas' && <Programas key="programas" />}
          {ruta === 'consejos' && <Consejos key="consejos" />}
          {ruta === 'entrenar' && <Entrenar key="entrenar" />}
          {ruta === 'comidas' && <Comidas key="comidas" />}
          {ruta === 'asistente' && <Asistente key="asistente" />}
        </ScrollView>
      </KeyboardAvoidingView>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 4, paddingHorizontal: 8, paddingTop: 6, paddingBottom: 6, backgroundColor: c.superficie, borderTopWidth: 1, borderTopColor: c.linea }}>
        {TABS.map(({ id, nombre, Icono }) => {
          const activa = id === PADRE[ruta];
          return (
            <Pressable key={id} accessibilityRole="tab" accessibilityLabel={nombre} accessibilityState={{ selected: activa }} onPress={() => ir(id)} style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
              <View style={{ width: 48, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: activa ? c.hundido : 'transparent' }}>
                <Icono size={22} strokeWidth={activa ? 2 : 1.75} color={activa ? c.tinta : c.tintaSuave} />
              </View>
              <Text style={{ fontSize: 12, lineHeight: 16, fontWeight: activa ? '700' : '500', color: activa ? c.tinta : c.tintaSuave }}>{nombre}</Text>
            </Pressable>
          );
        })}
      </View>
    </NavCtx.Provider>
  );
}

export default function App() {
  const [sesion, setSesion] = useState<Session | null | 'cargando'>(supabase ? 'cargando' : null);
  const [hoyVersion, setHoyVersion] = useState(0);
  // Si la fuente no carga (sin red la primera vez), seguimos con la del sistema.
  const [fuentesListas, errorFuentes] = useFonts({ ArchivoNarrow_700Bold });

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => setSesion(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s));
    // Supabase recomienda refrescar el token solo con la app en primer plano.
    const sub = AppState.addEventListener('change', (st) => (st === 'active' ? supabase!.auth.startAutoRefresh() : supabase!.auth.stopAutoRefresh()));
    return () => {
      data.subscription.unsubscribe();
      sub.remove();
    };
  }, []);

  // Si la app queda abierta pasada la medianoche, "hoy" se recalcula al volver.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st === 'active' && setHoyVersion((v) => v + 1));
    return () => sub.remove();
  }, []);
  const usuario = sesion && sesion !== 'cargando' ? sesion.user.id : null;
  const contexto = useMemo(() => crearContexto(), [usuario, hoyVersion]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={{ flex: 1, backgroundColor: c.fondo }} edges={['top', 'left', 'right', 'bottom']}>
        {!fuentesListas && !errorFuentes ? null : supabase && sesion === 'cargando' ? (
          <Text accessibilityLiveRegion="polite" style={{ padding: 16, color: c.tintaSuave }}>Cargando…</Text>
        ) : supabase && !sesion ? (
          <Ingresar supabase={supabase} />
        ) : (
          <ProveedorApp valor={contexto}>
            <Pantallas correo={sesion && sesion !== 'cargando' ? sesion.user.email : undefined} alCerrarSesion={supabase ? () => void supabase!.auth.signOut() : undefined} />
          </ProveedorApp>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
