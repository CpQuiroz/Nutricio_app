import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { hoyISO, tema } from '@nutri/core';
import {
  asistenteHttp,
  catalogoHttp,
  asistenteLocal,
  crearRepositorioLocal,
  crearRepositorioSupabase,
  semillaDemo,
  type Almacen,
  type ContextoApp,
} from '@nutri/datos';

const URL_SUPABASE = import.meta.env.VITE_SUPABASE_URL;
const CLAVE_ANON = import.meta.env.VITE_SUPABASE_ANON_KEY;
const URL_API = import.meta.env.VITE_API_URL;

/** Sin Supabase configurado, la web corre en modo demo. */
export const supabase: SupabaseClient | null = URL_SUPABASE && CLAVE_ANON ? createClient(URL_SUPABASE, CLAVE_ANON) : null;

function almacenNavegador(): Almacen {
  // localStorage puede no existir o lanzar (modo privado, cookies bloqueadas):
  // en ese caso, la demo vive solo en memoria mientras la pestaña esté abierta.
  const memoria = new Map<string, string>();
  return {
    async leer(k) {
      try {
        return localStorage.getItem(k);
      } catch {
        return memoria.get(k) ?? null;
      }
    },
    async escribir(k, v) {
      try {
        localStorage.setItem(k, v);
      } catch {
        memoria.set(k, v);
      }
    },
  };
}

export function crearContexto(): ContextoApp {
  const hoy = hoyISO();
  if (!supabase) {
    return { repo: crearRepositorioLocal(almacenNavegador(), { semilla: semillaDemo(hoy) }), asistente: asistenteLocal(), hoy, modo: 'demo' };
  }
  const token = async () => (await supabase.auth.getSession()).data.session?.access_token ?? null;
  return {
    repo: crearRepositorioSupabase(supabase),
    asistente: URL_API ? asistenteHttp(URL_API, token) : asistenteLocal(),
    catalogo: URL_API ? catalogoHttp(URL_API, token) : null,
    hoy,
    modo: 'nube',
  };
}

/** Vuelca los tokens de color de @nutri/core a variables CSS (--c-fondo, --c-tinta…). */
export function aplicarTema(raiz: HTMLElement = document.documentElement) {
  for (const [k, v] of Object.entries(tema.color)) raiz.style.setProperty(`--c-${k}`, v);
}
