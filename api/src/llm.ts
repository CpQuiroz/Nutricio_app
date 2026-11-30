import Anthropic from '@anthropic-ai/sdk';
import type { ResumenSemana } from '@nutri/core';

// Proveedor LLM opcional para preguntas abiertas del asistente.
// APAGADO por defecto: la API de Claude se cobra por token y el proyecto
// solo permite pagar Render. Para encenderlo: ASISTENTE_LLM=anthropic y
// ANTHROPIC_API_KEY en las variables de Render (ver README §Costos).

export interface ProveedorLLM {
  nombre: string;
  responder(e: { texto: string; resumen: ResumenSemana; historial: { rol: 'usuario' | 'asistente'; texto: string }[] }): Promise<string>;
}

const SISTEMA = `Eres el asistente de una app personal de nutrición y entrenamiento (CrossFit, HYROX, artes marciales, fuerza) para definir el cuerpo en 3 o 6 meses.
Responde en español latinoamericano, tono directo y claro, en 2 a 5 frases. Usa los datos del resumen semanal que vienen en el mensaje; no inventes cifras que no estén ahí.
No das consejos médicos: ante síntomas, lesiones, enfermedades, medicamentos, embarazo o trastornos alimentarios, recomienda consultar a un profesional de la salud y no sigas.
Nunca recomiendes comer menos de 1.500 kcal (hombres) o 1.200 kcal (mujeres), ni déficits mayores al 25 % del gasto; si te lo piden, explica que no es seguro y sugiere consultar a un profesional.`;

export function proveedorAnthropic(opciones: { modelo: string; apiKey?: string }): ProveedorLLM {
  const cliente = new Anthropic(opciones.apiKey ? { apiKey: opciones.apiKey } : {});
  return {
    nombre: 'anthropic',
    async responder({ texto, resumen, historial }) {
      const mensajes: Anthropic.MessageParam[] = [
        ...historial.map((h) => ({ role: h.rol === 'usuario' ? ('user' as const) : ('assistant' as const), content: h.texto })),
        { role: 'user', content: `Resumen de mi semana (JSON):\n${JSON.stringify(resumen)}\n\nMi pregunta: ${texto}` },
      ];
      // El historial debe empezar con un turno de usuario.
      while (mensajes[0] && mensajes[0].role !== 'user') mensajes.shift();

      const r = await cliente.messages.create({
        model: opciones.modelo,
        max_tokens: 2000,
        system: [{ type: 'text', text: SISTEMA, cache_control: { type: 'ephemeral' } }],
        output_config: { effort: 'low' },
        messages: mensajes,
      });
      if (r.stop_reason === 'refusal') {
        return 'No puedo ayudarte con eso desde la app. Si es un tema de salud, consulta a un profesional.';
      }
      const textoRespuesta = r.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('\n').trim();
      if (!textoRespuesta) throw new Error('Respuesta vacía del modelo');
      return textoRespuesta;
    },
  };
}
