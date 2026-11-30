import { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { PREGUNTAS_RAPIDAS } from '@nutri/core';
import { useAsistente } from '@nutri/datos';
import { Cabecera, Cargando, ErrorCarga } from '../componentes/comunes';

export function Asistente() {
  const a = useAsistente();
  const [borrador, setBorrador] = useState('');
  const fin = useRef<HTMLDivElement>(null);
  // Llaves a propósito: en Chromium reciente scrollIntoView devuelve una Promise
  // y React trataría ese valor como función de limpieza.
  useEffect(() => {
    void fin.current?.scrollIntoView?.({ block: 'end' });
  }, [a.mensajes.length, a.escribiendo, a.fallo]);

  const puedeEnviar = borrador.trim().length > 0 && !a.escribiendo;
  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!puedeEnviar) return;
    const t = borrador;
    setBorrador('');
    void a.enviar(t);
  };

  return (
    <div className="pantalla" style={{ gap: 16 }}>
      <Cabecera meta="Lee tus comidas y entrenos de los últimos 7 días" titulo="Asistente" />
      {a.estado === 'cargando' && <Cargando texto="Cargando la conversación…" filas={2} />}
      {a.estado === 'error' && <ErrorCarga mensaje={a.error ?? ''} alReintentar={a.recargar} />}

      {a.estado === 'listo' && (
        <>
          <div role="group" aria-label="Preguntas rápidas" className="chips">
            {PREGUNTAS_RAPIDAS.map((p) => (
              <button key={p.id} type="button" className="chip" disabled={a.escribiendo} onClick={() => void a.enviar(p.texto, p.id)}>
                {p.texto}
              </button>
            ))}
          </div>

          <div role="log" aria-live="polite" aria-label="Conversación" className="chat">
            {a.mensajes.length === 0 && (
              <div className="burbuja ia">
                <span className="quien">Asistente</span>
                <p>{a.saludo}</p>
              </div>
            )}
            {a.mensajes.map((m) =>
              m.rol === 'usuario' ? (
                <p key={m.id} className="burbuja yo">{m.texto}</p>
              ) : (
                <div key={m.id} className="burbuja ia">
                  <span className="quien">Asistente</span>
                  <p>{m.texto}</p>
                </div>
              ),
            )}
            {a.escribiendo && (
              <p role="status" className="burbuja ia chico suave">
                <span className="puntos" aria-hidden><span /><span /><span /></span>Revisando tus datos…
              </p>
            )}
            {a.fallo && (
              <div role="alert" className="burbuja ia falla">
                <span className="error-titulo">No pude responder ahora</span>
                <p>{a.fallo.error} Tu pregunta quedó guardada.</p>
                <button type="button" className="btn btn-chico" onClick={() => void a.reintentar()}>Reintentar</button>
              </div>
            )}
            <div ref={fin} />
          </div>

          <a href="#/consejos" className="enlace">Ver consejos de alimentación, salud y estado físico</a>
          <form className="redactor" onSubmit={enviar}>
            <label htmlFor="consulta" className="sr-only">Tu consulta</label>
            <input id="consulta" value={borrador} onChange={(e) => setBorrador(e.target.value)} placeholder="Ej.: ¿por qué no bajo de peso?" maxLength={1000} autoComplete="off" />
            <button type="submit" className="enviar" aria-label="Enviar consulta" disabled={!puedeEnviar}>
              <ArrowUp size={20} strokeWidth={2.25} aria-hidden />
            </button>
          </form>
          <p className="meta">Orientación general, no consejo médico. Ante síntomas o lesiones, consulta a un profesional.</p>
        </>
      )}
    </div>
  );
}
