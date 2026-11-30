import { useEffect, useMemo, useState } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { ProveedorApp, type ContextoApp } from '@nutri/datos';
import { Nav, RUTAS, type Ruta } from './componentes/Nav';
import { Asistente } from './pantallas/Asistente';
import { Comidas } from './pantallas/Comidas';
import { Entrenar } from './pantallas/Entrenar';
import { Hoy } from './pantallas/Hoy';
import { Ingresar } from './pantallas/Ingresar';
import { Objetivo } from './pantallas/Objetivo';

function rutaDesdeHash(): Ruta {
  const id = window.location.hash.replace(/^#\/?/, '');
  return RUTAS.some((r) => r.id === id) ? (id as Ruta) : 'hoy';
}

function useRuta(): Ruta {
  const [ruta, setRuta] = useState<Ruta>(rutaDesdeHash);
  useEffect(() => {
    const alCambiar = () => {
      setRuta(rutaDesdeHash());
      window.scrollTo?.(0, 0);
    };
    window.addEventListener('hashchange', alCambiar);
    return () => window.removeEventListener('hashchange', alCambiar);
  }, []);
  return ruta;
}

export function Pantallas({ alCerrarSesion }: { alCerrarSesion?: () => void }) {
  const ruta = useRuta();
  return (
    <div className="app">
      <main className="contenido">
        {/* key: cada pestaña se monta de nuevo y relee sus datos al entrar */}
        {ruta === 'hoy' && <Hoy key="hoy" />}
        {ruta === 'objetivo' && <Objetivo key="objetivo" alCerrarSesion={alCerrarSesion} />}
        {ruta === 'entrenar' && <Entrenar key="entrenar" />}
        {ruta === 'comidas' && <Comidas key="comidas" />}
        {ruta === 'asistente' && <Asistente key="asistente" />}
      </main>
      <Nav actual={ruta} />
    </div>
  );
}

export function App({ contexto, supabase }: { contexto: ContextoApp; supabase: SupabaseClient | null }) {
  const [sesion, setSesion] = useState<Session | null | 'cargando'>(supabase ? 'cargando' : null);

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => setSesion(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s));
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  // Al cambiar de usuario se crea un contexto nuevo (repositorio sin caché ajena).
  const usuario = sesion && sesion !== 'cargando' ? sesion.user.id : null;
  const valor = useMemo(() => ({ ...contexto }), [contexto, usuario]);

  if (supabase) {
    if (sesion === 'cargando') return <p role="status" className="contenido meta">Cargando…</p>;
    if (!sesion) return <div className="app"><Ingresar supabase={supabase} /></div>;
  }
  return (
    <ProveedorApp valor={valor}>
      <Pantallas alCerrarSesion={supabase ? () => void supabase.auth.signOut() : undefined} />
    </ProveedorApp>
  );
}
