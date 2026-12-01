import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { hoyISO } from '@nutri/core';
import { almacenSeguro } from './almacenSeguro';
import { asistenteHttp, catalogoHttp, asistenteLocal, crearRepositorioLocal, crearRepositorioSupabase, semillaDemo, type Almacen, type ContextoApp } from '@nutri/datos';

// Variables EXPO_PUBLIC_*: se incrustan en la app, así que solo valores públicos
// (URL y anon key de Supabase, URL de la API). Sin ellas, la app corre en modo demo.
const URL_SUPABASE = process.env.EXPO_PUBLIC_SUPABASE_URL;
const CLAVE_ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const URL_API = process.env.EXPO_PUBLIC_API_URL;

export const supabase: SupabaseClient | null =
  URL_SUPABASE && CLAVE_ANON
    ? createClient(URL_SUPABASE, CLAVE_ANON, {
        auth: { storage: almacenSeguro, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
      })
    : null;

const almacen: Almacen = {
  leer: (k) => AsyncStorage.getItem(k),
  escribir: (k, v) => AsyncStorage.setItem(k, v),
};

export function crearContexto(): ContextoApp {
  const hoy = hoyISO();
  if (!supabase) return { repo: crearRepositorioLocal(almacen, { semilla: semillaDemo(hoy) }), asistente: asistenteLocal(), hoy, modo: 'demo' };
  const token = async () => (await supabase.auth.getSession()).data.session?.access_token ?? null;
  return { repo: crearRepositorioSupabase(supabase), asistente: URL_API ? asistenteHttp(URL_API, token) : asistenteLocal(), catalogo: URL_API ? catalogoHttp(URL_API, token) : null, hoy, modo: 'nube' };
}
