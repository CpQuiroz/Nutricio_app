import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { detectarRiesgo, responderIntencion, responderTexto, type ResumenSemana } from '@nutri/core';
import type { ProveedorLLM } from './llm.js';
import { ErrorCatalogo, limitador, type Catalogo } from './catalogo.js';

// API del asistente. Sin estado propio: valida la sesión de Supabase, aplica
// un límite diario por usuario y responde con reglas (gratis) o, si está
// activado, con un LLM para preguntas abiertas.

export interface Dependencias {
  /** Devuelve el id del usuario si el JWT de Supabase es válido; si no, null. */
  verificarToken(token: string): Promise<string | null>;
  llm: ProveedorLLM | null;
  limiteDiario: number;
  origenesPermitidos: string[];
  ahora?: () => Date;
  /** Productos envasados (Open Food Facts). Sin catálogo, las rutas /alimentos responden 503. */
  catalogo?: Catalogo | null;
}

const esquemaBusqueda = z.object({ q: z.string().trim().min(2).max(60) });
const esquemaCodigo = z.object({ codigo: z.string().regex(/^\d{8}$|^\d{12,14}$/) });
/** Consultas al catálogo por persona y hora (además del límite global del catálogo). */
const CATALOGO_POR_HORA = 120;

const esquemaEntrada = z.object({
  texto: z.string().trim().min(1).max(1000),
  intencion: z.enum(['mejoras', 'reporte', 'plan', 'hoy']).optional(),
  // El resumen lo calcula el cliente con @nutri/core desde sus propios datos;
  // solo se usa para personalizar la respuesta de esa misma persona.
  resumen: z.object({ plan: z.object({ kcalObjetivo: z.number(), proteinaG: z.number() }).passthrough() }).passthrough(),
  historial: z.array(z.object({ rol: z.enum(['usuario', 'asistente']), texto: z.string().max(4000) })).max(20).default([]),
});

class RespuestaInvalida extends Error {}

export function crearApp(dep: Dependencias) {
  const app = express();
  const ahora = dep.ahora ?? (() => new Date());
  const uso = new Map<string, { dia: string; n: number }>();

  app.disable('x-powered-by');
  // Cabeceras de seguridad para una API JSON (OWASP API8 / ASVS V3).
  app.use((_req, res, next) => {
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '64kb' }));
  app.use((req, res, next) => {
    const origen = req.header('origin');
    if (origen && (dep.origenesPermitidos.includes('*') || dep.origenesPermitidos.includes(origen))) {
      res.setHeader('Access-Control-Allow-Origin', origen);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
    if (req.method === 'OPTIONS') return void res.sendStatus(204);
    next();
  });

  app.get('/salud', (_req, res) => {
    res.json({ ok: true, llm: dep.llm ? dep.llm.nombre : 'reglas' });
  });

  const usuario = async (req: Request): Promise<string | null> => {
    const auth = req.header('authorization') ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    return token ? dep.verificarToken(token) : null;
  };

  // ── Catálogo de productos (Open Food Facts) ──
  const cuotas = new Map<string, () => boolean>();
  const catalogo = (manejar: (req: Request, c: Catalogo) => Promise<unknown>) => async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = await usuario(req);
      if (!userId) return void res.status(401).json({ error: 'Tu sesión expiró. Vuelve a ingresar.' });
      if (!dep.catalogo) return void res.status(503).json({ error: 'La búsqueda de productos no está disponible.' });
      let cuota = cuotas.get(userId);
      if (!cuota) cuotas.set(userId, (cuota = limitador(CATALOGO_POR_HORA, 60 * 60 * 1000)));
      if (!cuota()) return void res.status(429).json({ error: 'Hiciste muchas búsquedas en la última hora. Intenta más tarde.' });
      res.json(await manejar(req, dep.catalogo));
    } catch (e) {
      if (e instanceof ErrorCatalogo) return void res.status(e.tipo === 'limite' ? 429 : 503).json({ error: e.message });
      if (e instanceof RespuestaInvalida) return void res.status(400).json({ error: e.message });
      next(e);
    }
  };
  app.get('/alimentos/codigo/:codigo', catalogo(async (req, c) => {
    const p = esquemaCodigo.safeParse(req.params);
    if (!p.success) throw new RespuestaInvalida('El código de barras tiene 8, 12, 13 o 14 dígitos.');
    return { producto: await c.porCodigo(p.data.codigo) };
  }));
  app.get('/alimentos/buscar', catalogo(async (req, c) => {
    const p = esquemaBusqueda.safeParse(req.query);
    if (!p.success) throw new RespuestaInvalida('Escribe entre 2 y 60 caracteres para buscar.');
    return { productos: await c.buscar(p.data.q) };
  }));

  app.post('/asistente/mensaje', async (req, res, next) => {
    try {
      const userId = await usuario(req);
      if (!userId) return void res.status(401).json({ error: 'Tu sesión expiró. Vuelve a ingresar.' });

      const p = esquemaEntrada.safeParse(req.body);
      if (!p.success) return void res.status(400).json({ error: 'La consulta no tiene el formato esperado.' });
      const { texto, intencion, historial } = p.data;
      const resumen = p.data.resumen as unknown as ResumenSemana;

      // Seguridad primero: síntomas, lesiones o déficits extremos nunca van al LLM.
      const riesgo = detectarRiesgo(texto);
      if (riesgo) return void res.json({ respuesta: riesgo, fuente: 'seguridad' });

      if (intencion) return void res.json({ respuesta: responderIntencion(intencion, resumen), fuente: 'reglas' });

      if (!dep.llm) return void res.json({ respuesta: responderTexto(texto, resumen), fuente: 'reglas' });

      const dia = ahora().toISOString().slice(0, 10);
      const u = uso.get(userId);
      const n = u && u.dia === dia ? u.n : 0;
      if (n >= dep.limiteDiario) {
        return void res.status(429).json({ error: `Llegaste al límite de ${dep.limiteDiario} preguntas abiertas por hoy. Las preguntas rápidas siguen disponibles.` });
      }
      uso.set(userId, { dia, n: n + 1 });

      try {
        const respuesta = await dep.llm.responder({ texto, resumen, historial });
        res.json({ respuesta, fuente: dep.llm.nombre });
      } catch (e) {
        console.error('[asistente] fallo del LLM:', e instanceof Error ? e.message : e);
        // Degradación: responder con reglas antes que dejar al usuario sin nada.
        res.json({ respuesta: responderTexto(texto, resumen), fuente: 'reglas' });
      }
    } catch (e) {
      next(e);
    }
  });

  app.use((_req, res) => {
    res.status(404).json({ error: 'No existe esa ruta.' });
  });
  app.use((e: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[api] error inesperado:', e);
    res.status(500).json({ error: 'Algo falló de nuestro lado. Inténtalo de nuevo en un momento.' });
  });
  return app;
}
