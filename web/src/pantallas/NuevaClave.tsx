import { useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Cabecera } from '../componentes/comunes';

/** Se muestra al abrir el enlace de "recuperar contraseña" del correo. */
export function NuevaClave({ supabase, alTerminar }: { supabase: SupabaseClient; alTerminar: () => void }) {
  const [clave, setClave] = useState('');
  const [repetir, setRepetir] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (clave.length < 8) return setError('La contraseña debe tener al menos 8 caracteres.');
    if (clave !== repetir) return setError('Las contraseñas no coinciden.');
    setOcupado(true);
    const r = await supabase.auth.updateUser({ password: clave });
    setOcupado(false);
    if (r.error) return setError('No pudimos cambiar la contraseña. Pide un enlace nuevo e inténtalo otra vez.');
    setError(null);
    setOk(true);
  };

  return (
    <main className="contenido" style={{ paddingBottom: 40 }}>
      <div className="pantalla">
        <Cabecera titulo="Nueva contraseña" meta="Elige una contraseña para tu cuenta" />
        {ok ? (
          <section className="tarjeta">
            <p role="status" className="ok-texto">Contraseña cambiada.</p>
            <button type="button" className="btn btn-tinta btn-ancho" onClick={alTerminar}>Ir a la app</button>
          </section>
        ) : (
          <form className="tarjeta formulario" onSubmit={enviar} noValidate>
            <div className="campo">
              <label htmlFor="nueva">Contraseña nueva</label>
              <input id="nueva" type="password" autoComplete="new-password" value={clave} onChange={(e) => setClave(e.target.value)} aria-describedby="nueva-ayuda" />
              <span id="nueva-ayuda" className="meta">Mínimo 8 caracteres.</span>
            </div>
            <div className="campo">
              <label htmlFor="repetir">Repite la contraseña</label>
              <input id="repetir" type="password" autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} />
            </div>
            {error && <p role="alert" className="error chico">{error}</p>}
            <button type="submit" className="btn btn-tinta btn-ancho" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar contraseña'}</button>
          </form>
        )}
      </div>
    </main>
  );
}
