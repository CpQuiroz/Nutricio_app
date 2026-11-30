import { responderIntencion, responderTexto, type Intencion, type ResumenSemana } from '@nutri/core';
import { ErrorDatos } from './repositorio';

export interface Turno {
  rol: 'usuario' | 'asistente';
  texto: string;
}

export interface ClienteAsistente {
  preguntar(entrada: { texto: string; intencion?: Intencion; resumen: ResumenSemana; historial: Turno[] }): Promise<string>;
}

/** Sin backend: responde con el motor de reglas, gratis y sin red. */
export function asistenteLocal(demoraMs = 600): ClienteAsistente {
  return {
    async preguntar({ texto, intencion, resumen }) {
      await new Promise((r) => setTimeout(r, demoraMs));
      return intencion ? responderIntencion(intencion, resumen) : responderTexto(texto, resumen);
    },
  };
}

/** Con la API en Render. `token` entrega el JWT de Supabase de la sesión actual. */
export function asistenteHttp(urlBase: string, token: () => Promise<string | null>): ClienteAsistente {
  return {
    async preguntar(entrada) {
      const t = await token();
      if (!t) throw new ErrorDatos('Tu sesión expiró. Vuelve a ingresar.');
      let res: Response;
      try {
        res = await fetch(`${urlBase.replace(/\/$/, '')}/asistente/mensaje`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${t}` },
          body: JSON.stringify(entrada),
        });
      } catch (e) {
        throw new ErrorDatos('No pude conectarme con el asistente. Revisa tu conexión; tu pregunta quedó guardada.', e);
      }
      const cuerpo = (await res.json().catch(() => ({}))) as { respuesta?: string; error?: string };
      if (!res.ok || !cuerpo.respuesta) {
        throw new ErrorDatos(cuerpo.error ?? 'El asistente no pudo responder ahora. Inténtalo de nuevo en un momento.');
      }
      return cuerpo.respuesta;
    },
  };
}
