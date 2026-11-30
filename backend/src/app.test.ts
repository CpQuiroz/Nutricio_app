import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { resumirSemana, type Perfil } from '@nutri/core';
import { crearApp, type Dependencias } from './app.js';

const perfil: Perfil = { pesoKg: 78, alturaCm: 178, edad: 34, sexo: 'm', plazoMeses: 3, ritmo: 'moderado', deporte: 'hyrox', diasSemana: [true, false, true, true, false, true, false] };
const resumen = resumirSemana({ hoy: '2026-11-30', perfil, comidas: [], sesiones: [], recuperacion: [], pesos: [] });

const dep = (extra: Partial<Dependencias> = {}): Dependencias => ({
  verificarToken: async (t) => (t === 'valido' ? 'user-1' : null),
  llm: null,
  limiteDiario: 2,
  origenesPermitidos: ['http://localhost:5173'],
  ...extra,
});
const post = (app: ReturnType<typeof crearApp>, body: unknown, token = 'valido') =>
  request(app).post('/asistente/mensaje').set('authorization', `Bearer ${token}`).send(body as object);

describe('API del asistente', () => {
  it('GET /salud', async () => {
    const r = await request(crearApp(dep())).get('/salud');
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true, llm: 'reglas' });
  });

  it('envía cabeceras de seguridad y no revela la tecnología', async () => {
    const r = await request(crearApp(dep())).get('/salud');
    expect(r.headers['x-powered-by']).toBeUndefined();
    expect(r.headers['content-security-policy']).toContain("default-src 'none'");
    expect(r.headers['x-content-type-options']).toBe('nosniff');
    expect(r.headers['strict-transport-security']).toContain('max-age=');
    expect(r.headers['cache-control']).toBe('no-store');
  });

  it('CORS solo para orígenes permitidos', async () => {
    const otro = await request(crearApp(dep())).options('/asistente/mensaje').set('origin', 'https://malicioso.example');
    expect(otro.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('401 sin token o con token inválido', async () => {
    const app = crearApp(dep());
    expect((await request(app).post('/asistente/mensaje').send({})).status).toBe(401);
    expect((await post(app, { texto: 'hola', resumen }, 'malo')).status).toBe(401);
  });

  it('400 con cuerpo inválido', async () => {
    const r = await post(crearApp(dep()), { texto: '', resumen });
    expect(r.status).toBe(400);
    expect(r.body.error).toMatch(/formato/);
  });

  it('responde preguntas rápidas con reglas', async () => {
    const r = await post(crearApp(dep()), { texto: 'Mis 3 mejoras de hoy', intencion: 'mejoras', resumen });
    expect(r.status).toBe(200);
    expect(r.body.fuente).toBe('reglas');
    expect(r.body.respuesta).toMatch(/3 mejoras/);
  });

  it('las preguntas de salud nunca llegan al LLM', async () => {
    const responder = vi.fn(async () => 'no debería');
    const r = await post(crearApp(dep({ llm: { nombre: 'falso', responder } })), { texto: 'tengo dolor en el pecho al correr', resumen });
    expect(r.body.fuente).toBe('seguridad');
    expect(r.body.respuesta).toMatch(/médico/);
    expect(responder).not.toHaveBeenCalled();
  });

  it('aplica el límite diario de preguntas abiertas al LLM', async () => {
    const app = crearApp(dep({ llm: { nombre: 'falso', responder: async () => 'ok' } }));
    expect((await post(app, { texto: '¿qué ceno?', resumen })).body.respuesta).toBe('ok');
    expect((await post(app, { texto: '¿qué ceno?', resumen })).status).toBe(200);
    const r = await post(app, { texto: '¿qué ceno?', resumen });
    expect(r.status).toBe(429);
    expect(r.body.error).toMatch(/límite de 2/);
  });

  it('si el LLM falla, responde con reglas en vez de un error', async () => {
    const app = crearApp(dep({ llm: { nombre: 'falso', responder: async () => Promise.reject(new Error('caído')) } }));
    const espia = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await post(app, { texto: '¿cuánta proteína necesito?', resumen });
    espia.mockRestore();
    expect(r.status).toBe(200);
    expect(r.body.fuente).toBe('reglas');
    expect(r.body.respuesta).toMatch(/156 g/);
  });

  it('CORS solo para orígenes permitidos', async () => {
    const app = crearApp(dep());
    const ok = await request(app).options('/asistente/mensaje').set('origin', 'http://localhost:5173');
    expect(ok.status).toBe(204);
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    const no = await request(app).options('/asistente/mensaje').set('origin', 'https://otro.com');
    expect(no.headers['access-control-allow-origin']).toBeUndefined();
  });
});
