import { useEffect, useMemo, useState } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { ProveedorApp, type ContextoApp } from '@nutri/datos';
import { Nav, PADRE, type Ruta } from './componentes/Nav';
import { Asistente } from './pantallas/Asistente';
import { Comidas } from './pantallas/Comidas';
import { Entrenar } from './pantallas/Entrenar';
import { Hoy } from './pantallas/Hoy';
import { Ingresar } from './pantallas/Ingresar';
import { Objetivo } from './pantallas/Objetivo';
import { Cuenta } from './pantallas/Cuenta';
import { NuevaClave } from './pantallas/NuevaClave';
import { PlanComidas } from './pantallas/PlanComidas';
import { Privacidad } from './pantallas/Privacidad';
import { Progreso } from './pantallas/Progreso';
import { Consejos } from './pantallas/Consejos';
import { Cuestionario } from './pantallas/Cuestionario';
import { Programas } from './pantallas/Programas';
import { Recetas } from './pantallas/Recetas';
import { MisAlimentos } from './pantallas/MisAlimentos';

function rutaDesdeHash(): Ruta {
  const id = window.location.hash.replace(/^#\/?/, '');
  return id in PADRE ? (id as Ruta) : 'hoy';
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

export function Pantallas({ alCerrarSesion, correo }: { alCerrarSesion?: () => void; correo?: string }) {
  const ruta = useRuta();
  return (
    <div className="app">
      <main className="contenido">
        {/* key: cada pestaña se monta de nuevo y relee sus datos al entrar */}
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
      </main>
      <Nav actual={PADRE[ruta]} />
    </div>
  );
}

function SinSesion({ supabase }: { supabase: SupabaseClient }) {
  const ruta = useRuta();
  return <div className="app">{ruta === 'privacidad' ? <main className="contenido" style={{ paddingBottom: 40 }}><Privacidad /></main> : <Ingresar supabase={supabase} />}</div>;
}

export function App({ contexto, supabase }: { contexto: ContextoApp; supabase: SupabaseClient | null }) {
  const [sesion, setSesion] = useState<Session | null | 'cargando'>(supabase ? 'cargando' : null);
  const [recuperando, setRecuperando] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => setSesion(data.session));
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      setSesion(s);
      // El enlace del correo "recuperar contraseña" abre la web con esta sesión temporal.
      if (evento === 'PASSWORD_RECOVERY') setRecuperando(true);
    });
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  // Al cambiar de usuario se crea un contexto nuevo (repositorio sin caché ajena).
  const usuario = sesion && sesion !== 'cargando' ? sesion.user.id : null;
  const valor = useMemo(() => ({ ...contexto }), [contexto, usuario]);

  if (supabase) {
    if (sesion === 'cargando') return <p role="status" className="contenido meta">Cargando…</p>;
    if (recuperando && sesion) return <div className="app"><NuevaClave supabase={supabase} alTerminar={() => setRecuperando(false)} /></div>;
    if (!sesion) return <SinSesion supabase={supabase} />;
  }
  return (
    <ProveedorApp valor={valor}>
      <Pantallas correo={sesion && sesion !== 'cargando' ? sesion.user.email : undefined} alCerrarSesion={supabase ? () => void supabase.auth.signOut() : undefined} />
    </ProveedorApp>
  );
}
