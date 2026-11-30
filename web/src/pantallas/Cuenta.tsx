import { useState } from 'react';
import { useApp, useCuenta, FRASE_BORRAR } from '@nutri/datos';
import { AvisoAccion } from '../componentes/comunes';
import { SubCabecera } from '../componentes/SubCabecera';

export function Cuenta({ correo, alCerrarSesion }: { correo?: string; alCerrarSesion?: () => void }) {
  const { modo, hoy } = useApp();
  const c = useCuenta();
  const [confirmando, setConfirmando] = useState(false);
  const [frase, setFrase] = useState('');
  const [exportado, setExportado] = useState(false);

  const exportar = async () => {
    const json = await c.exportar();
    if (!json) return;
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `mis-datos-${hoy}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExportado(true);
  };

  if (c.borrada) {
    return (
      <div className="pantalla">
        <SubCabecera volver="objetivo" nombreVolver="Mi objetivo" titulo="Cuenta borrada" />
        <p role="status">Borramos tu cuenta y todos tus datos{modo === 'demo' ? ' de este navegador' : ''}.</p>
        {modo === 'demo' && <a href="#/objetivo" className="btn btn-nutricion">Empezar de nuevo</a>}
      </div>
    );
  }

  return (
    <div className="pantalla">
      <SubCabecera volver="objetivo" nombreVolver="Mi objetivo" titulo="Cuenta" meta={modo === 'demo' ? 'Modo demo: datos solo en este navegador' : correo} />
      <AvisoAccion mensaje={c.errorAccion} alCerrar={c.limpiarError} />

      <section className="tarjeta">
        <h2 className="seccion-titulo">Tus datos</h2>
        <p className="chico">Descarga todo lo que registraste (perfil, peso, comidas, entrenos, medidas, conversación) en un archivo JSON.</p>
        <button type="button" className="btn" onClick={() => void exportar()} disabled={c.ocupado}>{c.ocupado ? 'Preparando…' : 'Descargar mis datos'}</button>
        {exportado && <p role="status" className="ok-texto">Archivo descargado.</p>}
      </section>

      {alCerrarSesion && (
        <section className="tarjeta">
          <h2 className="seccion-titulo">Sesión</h2>
          <button type="button" className="btn" onClick={alCerrarSesion}>Cerrar sesión</button>
        </section>
      )}

      <section className="tarjeta">
        <h2 className="seccion-titulo">Borrar cuenta</h2>
        <p className="chico">Borra tu cuenta, tus registros y tus fotos. No se puede deshacer.</p>
        {!confirmando ? (
          <button type="button" className="btn btn-borde-entreno" style={{ borderColor: 'var(--c-error)', color: 'var(--c-error)' }} onClick={() => setConfirmando(true)}>Borrar mi cuenta</button>
        ) : (
          <form className="formulario" onSubmit={(e) => { e.preventDefault(); void c.borrarCuenta(frase); }}>
            <div className="campo">
              <label htmlFor="frase">Escribe {FRASE_BORRAR} para confirmar</label>
              <input id="frase" value={frase} onChange={(e) => setFrase(e.target.value)} autoComplete="off" autoCapitalize="characters" />
            </div>
            <div className="acciones">
              <button type="button" className="btn btn-neutro" onClick={() => { setConfirmando(false); setFrase(''); }}>Cancelar</button>
              <button type="submit" className="btn btn-peligro" disabled={frase.trim().toUpperCase() !== FRASE_BORRAR || c.ocupado}>{c.ocupado ? 'Borrando…' : 'Borrar cuenta y datos'}</button>
            </div>
          </form>
        )}
      </section>

      <a href="#/privacidad" className="enlace">Política de privacidad</a>
    </div>
  );
}
