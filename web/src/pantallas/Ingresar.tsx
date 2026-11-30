import { useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Cabecera } from '../componentes/comunes';

function traducir(mensaje: string): string {
  const m = mensaje.toLowerCase();
  if (m.includes('invalid login')) return 'Correo o contraseña incorrectos.';
  if (m.includes('email not confirmed')) return 'Confirma tu correo con el enlace que te enviamos y vuelve a ingresar.';
  if (m.includes('already registered')) return 'Ese correo ya tiene cuenta. Ingresa con tu contraseña.';
  if (m.includes('password')) return 'La contraseña debe tener al menos 8 caracteres.';
  if (m.includes('rate limit')) return 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.';
  return 'No pudimos ingresar. Revisa tu conexión e inténtalo de nuevo.';
}

export function Ingresar({ supabase }: { supabase: SupabaseClient }) {
  const [modo, setModo] = useState<'ingresar' | 'crear' | 'recuperar'>('ingresar');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setAviso(null);
    if (!/^\S+@\S+\.\S+$/.test(correo)) return setError('Escribe un correo válido, por ejemplo nombre@correo.com.');
    if (modo === 'recuperar') {
      setOcupado(true);
      const r = await supabase.auth.resetPasswordForEmail(correo, { redirectTo: window.location.origin });
      setOcupado(false);
      if (r.error) return setError(traducir(r.error.message));
      return setAviso('Si el correo tiene cuenta, te llegará un enlace para elegir una contraseña nueva.');
    }
    if (clave.length < 8) return setError('La contraseña debe tener al menos 8 caracteres.');
    setOcupado(true);
    const r = modo === 'ingresar'
      ? await supabase.auth.signInWithPassword({ email: correo, password: clave })
      : await supabase.auth.signUp({ email: correo, password: clave });
    setOcupado(false);
    if (r.error) return setError(traducir(r.error.message));
    if (modo === 'crear' && !r.data.session) setAviso('Te enviamos un correo para confirmar tu cuenta. Ábrelo y vuelve a ingresar.');
  };

  return (
    <main className="contenido" style={{ paddingBottom: 40 }}>
      <div className="pantalla">
        <Cabecera meta="Alimentación y entrenamiento en un solo lugar" titulo={modo === 'ingresar' ? 'Ingresar' : modo === 'crear' ? 'Crear cuenta' : 'Recuperar contraseña'} />
        <form className="tarjeta formulario" onSubmit={enviar} noValidate>
          <div className="campo">
            <label htmlFor="correo">Correo</label>
            <input id="correo" type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} />
          </div>
          {modo !== 'recuperar' && <div className="campo">
            <label htmlFor="clave">Contraseña</label>
            <input id="clave" type="password" autoComplete={modo === 'ingresar' ? 'current-password' : 'new-password'} value={clave} onChange={(e) => setClave(e.target.value)} aria-describedby="clave-ayuda" />
            <span id="clave-ayuda" className="meta">Mínimo 8 caracteres.</span>
          </div>}
          {error && <p role="alert" className="chico" style={{ color: 'var(--c-error)' }}>{error}</p>}
          {aviso && <p role="status" className="ok-texto">{aviso}</p>}
          <button type="submit" className="btn btn-tinta btn-ancho" disabled={ocupado}>
            {ocupado ? 'Un momento…' : modo === 'ingresar' ? 'Ingresar' : modo === 'crear' ? 'Crear cuenta' : 'Enviar enlace'}
          </button>
        </form>
        <button type="button" className="enlace" style={{ background: 'none', border: 'none', padding: 0 }} onClick={() => { setError(null); setAviso(null); setModo(modo === 'ingresar' ? 'crear' : 'ingresar'); }}>
          {modo === 'ingresar' ? '¿No tienes cuenta? Crea una' : '¿Ya tienes cuenta? Ingresa'}
        </button>
        {modo === 'ingresar' && (
          <button type="button" className="enlace" style={{ background: 'none', border: 'none', padding: 0 }} onClick={() => { setError(null); setAviso(null); setModo('recuperar'); }}>
            Olvidé mi contraseña
          </button>
        )}
        <a href="#/privacidad" className="enlace">Política de privacidad</a>
      </div>
    </main>
  );
}
