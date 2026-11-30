import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Boton, Cabecera, Enlace, s, T } from '../ui';
import { Privacidad } from './Cuenta';

const URL_WEB = process.env.EXPO_PUBLIC_WEB_URL;

function traducir(m: string): string {
  const x = m.toLowerCase();
  if (x.includes('invalid login')) return 'Correo o contraseña incorrectos.';
  if (x.includes('email not confirmed')) return 'Confirma tu correo con el enlace que te enviamos y vuelve a ingresar.';
  if (x.includes('already registered')) return 'Ese correo ya tiene cuenta. Ingresa con tu contraseña.';
  if (x.includes('rate limit')) return 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.';
  return 'No pudimos ingresar. Revisa tu conexión e inténtalo de nuevo.';
}

export function Ingresar({ supabase }: { supabase: SupabaseClient }) {
  const [modo, setModo] = useState<'ingresar' | 'crear' | 'recuperar' | 'privacidad'>('ingresar');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const enviar = async () => {
    setError(null);
    setAviso(null);
    if (!/^\S+@\S+\.\S+$/.test(correo)) return setError('Escribe un correo válido, por ejemplo nombre@correo.com.');
    if (modo === 'recuperar') {
      setOcupado(true);
      // El enlace abre la web, donde se elige la contraseña nueva.
      const r = await supabase.auth.resetPasswordForEmail(correo, URL_WEB ? { redirectTo: URL_WEB } : undefined);
      setOcupado(false);
      if (r.error) return setError(traducir(r.error.message));
      return setAviso('Si el correo tiene cuenta, te llegará un enlace para elegir una contraseña nueva.');
    }
    if (clave.length < 8) return setError('La contraseña debe tener al menos 8 caracteres.');
    setOcupado(true);
    const r = modo === 'ingresar' ? await supabase.auth.signInWithPassword({ email: correo, password: clave }) : await supabase.auth.signUp({ email: correo, password: clave });
    setOcupado(false);
    if (r.error) return setError(traducir(r.error.message));
    if (modo === 'crear' && !r.data.session) setAviso('Te enviamos un correo para confirmar tu cuenta. Ábrelo y vuelve a ingresar.');
  };

  if (modo === 'privacidad') {
    return (
      <ScrollView>
        <Privacidad volver="ingresar" />
        <View style={{ paddingHorizontal: 16, paddingBottom: 32 }}><Boton texto="Volver" alPresionar={() => setModo('ingresar')} /></View>
      </ScrollView>
    );
  }
  const titulo = modo === 'ingresar' ? 'Ingresar' : modo === 'crear' ? 'Crear cuenta' : 'Recuperar contraseña';
  const cambiar = (m: 'ingresar' | 'crear' | 'recuperar' | 'privacidad') => {
    setError(null);
    setAviso(null);
    setModo(m);
  };
  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <View style={s.pantalla}>
        <Cabecera meta="Alimentación y entrenamiento en un solo lugar" titulo={titulo} />
        <View style={s.tarjeta}>
          <View style={{ gap: 4 }}>
            <T estilo={s.etiqueta}>Correo</T>
            <TextInput accessibilityLabel="Correo" value={correo} onChangeText={setCorreo} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" style={s.input} />
          </View>
          {modo !== 'recuperar' && <View style={{ gap: 4 }}>
            <T estilo={s.etiqueta}>Contraseña</T>
            <TextInput accessibilityLabel="Contraseña" accessibilityHint="Mínimo 8 caracteres" value={clave} onChangeText={setClave} secureTextEntry autoComplete={modo === 'ingresar' ? 'current-password' : 'new-password'} style={s.input} />
            <T estilo={s.meta}>Mínimo 8 caracteres.</T>
          </View>}
          {error && <T accessibilityRole="alert" estilo={s.error}>{error}</T>}
          {aviso && <T accessibilityLiveRegion="polite" estilo={s.ok}>{aviso}</T>}
          <Boton texto={ocupado ? 'Un momento…' : modo === 'recuperar' ? 'Enviar enlace' : titulo} variante="tinta" ancho desactivado={ocupado} alPresionar={() => void enviar()} />
        </View>
        <Enlace texto={modo === 'ingresar' ? '¿No tienes cuenta? Crea una' : '¿Ya tienes cuenta? Ingresa'} alPresionar={() => cambiar(modo === 'ingresar' ? 'crear' : 'ingresar')} />
        {modo === 'ingresar' && <Enlace texto="Olvidé mi contraseña" alPresionar={() => cambiar('recuperar')} />}
        <Enlace texto="Política de privacidad" alPresionar={() => cambiar('privacidad')} />
      </View>
    </ScrollView>
  );
}
