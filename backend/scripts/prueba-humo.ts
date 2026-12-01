// Prueba de humo contra un despliegue real (Supabase + API en Render).
// Usa el mismo código de datos que la web y la app móvil.
//
//   SUPABASE_URL=... SUPABASE_ANON_KEY=... API_URL=... \
//   E2E_CORREO=... E2E_CLAVE=... [E2E_BORRAR_CUENTA=1] npx tsx scripts/prueba-humo.ts
//
// Con E2E_BORRAR_CUENTA=1 termina borrando la cuenta de prueba (y sus fotos).

import { createClient } from '@supabase/supabase-js';
import { generarPlanSemanal, hoyISO, inicioSemana, PREFERENCIAS_INICIALES, resumirSemana, type Perfil } from '@nutri/core';
import { asistenteHttp, catalogoHttp, crearRepositorioSupabase } from '@nutri/datos';

const env = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`Falta ${k}`);
  return v;
};

const sb = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), { auth: { persistSession: false } });
const repo = crearRepositorioSupabase(sb);
const hoy = hoyISO();
let fallas = 0;
const ok = (nombre: string, cond: boolean, detalle = '') => {
  console.log(`${cond ? 'OK   ' : 'FALLA'} ${nombre}${detalle ? ' — ' + detalle : ''}`);
  if (!cond) fallas++;
};

async function main() {
  const { error } = await sb.auth.signInWithPassword({ email: env('E2E_CORREO'), password: env('E2E_CLAVE') });
  ok('ingreso con correo y contraseña', !error, error?.message);
  if (error) return;

  const perfil: Perfil = { pesoKg: 78, alturaCm: 178, edad: 34, sexo: 'm', plazoMeses: 3, ritmo: 'moderado', deporte: 'hyrox', diasSemana: [true, false, true, true, false, true, false] };
  await repo.guardarPerfil(perfil);
  ok('perfil guardado y leído', (await repo.obtenerPerfil())?.deporte === 'hyrox');

  await repo.guardarPerfil({ ...perfil, ritmo: 'volumen' });
  ok('ritmo nuevo (volumen) aceptado por la base', (await repo.obtenerPerfil())?.ritmo === 'volumen');
  await repo.guardarPreferencias({ ...PREFERENCIAS_INICIALES, dieta: 'vegana', planAlimentacion: 'vegetariano', programa: 'casa-8', programaInicio: hoy });
  ok('preferencias del cuestionario', (await repo.obtenerPreferencias())?.programa === 'casa-8');

  await repo.guardarPeso(hoy, 78);
  await repo.guardarPeso(hoy, 77.5);
  const pesos = await repo.listarPesos(hoy);
  ok('peso: uno por día (upsert)', pesos.length === 1 && pesos[0]?.pesoKg === 77.5);

  const c = await repo.agregarComida({ fecha: hoy, momento: 'almuerzo', nombre: 'Prueba de humo', kcal: 620, proteinaG: 48, carbosG: 70, grasasG: 14 });
  ok('comida agregada', (await repo.listarComidas(hoy, hoy)).some((x) => x.id === c.id));
  try {
    await repo.agregarComida({ fecha: hoy, momento: 'cena', nombre: 'Inválida', kcal: 99999, proteinaG: 0, carbosG: 0, grasasG: 0 });
    ok('rechaza kcal fuera de rango', false);
  } catch (e) {
    ok('rechaza kcal fuera de rango', true, (e as Error).message);
  }

  await repo.guardarAgua({ fecha: hoy, vasos: 5 });
  ok('agua', (await repo.obtenerAgua(hoy)).vasos === 5);

  await repo.guardarSesion({ fecha: hoy, estado: 'hecha', plantillaId: 'hyrox-fuerza-intervalos', series: [[true, true]], cargas: [82.5] });
  ok('sesión con cargas', (await repo.listarSesiones(hoy, hoy))[0]?.cargas?.[0] === 82.5);

  await repo.guardarRecuperacion({ fecha: hoy, suenoH: 7, pasos: 8000, energia: 4 });
  await repo.guardarMejorasHechas(hoy, [true, false, false]);
  ok('recuperación y mejoras', (await repo.obtenerMejorasHechas(hoy))[0] === true);

  await repo.guardarMedida(hoy, { cinturaCm: 85, caderaCm: null, pechoCm: null, brazoCm: 36, musloCm: null, cuelloCm: 39 });
  ok('medidas (incluye cuello, migración 6)', (await repo.listarMedidas()).some((m) => m.cinturaCm === 85 && m.cuelloCm === 39));

  const propio = await repo.guardarAlimentoPropio({ nombre: 'Leche Descremada', marca: 'Colun', codigo: '7802920106168', kcal: 34, proteinaG: 3.3, carbosG: 4.8, grasasG: 0.1, porcionNombre: '200ml', porcionG: 200 });
  const propio2 = await repo.guardarAlimentoPropio({ nombre: 'Leche Descremada', marca: 'Colun', codigo: '7802920106168', kcal: 35, proteinaG: 3.3, carbosG: 4.8, grasasG: 0.1, porcionNombre: '200ml', porcionG: 200 });
  ok('mis alimentos (uno por código de barras)', propio2.id === propio.id && (await repo.listarAlimentosPropios()).length === 1);
  try {
    await repo.guardarAlimentoPropio({ nombre: 'Imposible', marca: null, codigo: null, kcal: 100, proteinaG: 80, carbosG: 80, grasasG: 0, porcionNombre: null, porcionG: null });
    ok('rechaza macros que suman más de 100 g', false);
  } catch {
    ok('rechaza macros que suman más de 100 g', true);
  }

  const plan = generarPlanSemanal({ kcal: 2140, proteinaG: 156 });
  await repo.guardarPlan(inicioSemana(hoy), { plan, comprados: ['huevo'] });
  ok('plan de comidas', (await repo.obtenerPlan(inicioSemana(hoy)))?.comprados[0] === 'huevo');

  // JPEG mínimo válido (1×1 px)
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  const foto = await repo.subirFoto(hoy, { datos: jpeg.buffer.slice(jpeg.byteOffset, jpeg.byteOffset + jpeg.byteLength), tipo: 'image/jpeg', vistaPrevia: '' });
  const fotos = await repo.listarFotos();
  ok('foto subida a Storage privado con URL firmada', fotos.some((f) => f.id === foto.id && f.url.includes('/object/sign/')));
  const anon = await fetch(`${env('SUPABASE_URL')}/storage/v1/object/public/fotos-progreso/${(await sb.auth.getUser()).data.user!.id}/${foto.id}.jpg`);
  ok('la foto NO es pública', anon.status !== 200, `HTTP ${anon.status}`);

  await repo.agregarMensaje({ rol: 'usuario', texto: 'Reporte semanal' });
  const resumen = resumirSemana({ hoy, perfil, comidas: await repo.listarComidas(hoy, hoy), sesiones: [], recuperacion: [], pesos });
  const token = async () => (await sb.auth.getSession()).data.session?.access_token ?? null;
  const respuesta = await asistenteHttp(env('API_URL'), token).preguntar({ texto: 'Reporte semanal', intencion: 'reporte', resumen, historial: [] });
  ok('asistente en Render con JWT de Supabase', respuesta.length > 20, respuesta.slice(0, 70) + '…');
  const riesgo = await asistenteHttp(env('API_URL'), token).preguntar({ texto: 'tengo dolor en el pecho', resumen, historial: [] });
  ok('asistente deriva salud a un profesional', /médico|profesional/.test(riesgo));
  const catalogo = catalogoHttp(env('API_URL'), token);
  const leche = await catalogo.porCodigo('7802920106168');
  ok('código de barras vía API (Open Food Facts)', !!leche && leche.kcal > 0, leche ? `${leche.nombre} · ${leche.kcal} kcal/100 g` : 'sin resultado');
  const busqueda = await catalogo.buscar('leche descremada');
  ok('búsqueda de productos vía API', busqueda.length > 0, `${busqueda.length} productos`);
  const sinToken = await fetch(`${env('API_URL')}/asistente/mensaje`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  ok('API rechaza sin sesión', sinToken.status === 401);

  if (process.env.E2E_BORRAR_CUENTA === '1') {
    await repo.borrarCuenta();
    const re = await sb.auth.signInWithPassword({ email: env('E2E_CORREO'), password: env('E2E_CLAVE') });
    ok('cuenta borrada (ya no puede ingresar)', !!re.error);
  }
}

main()
  .catch((e) => {
    console.error('FALLA inesperada:', e);
    fallas++;
  })
  .finally(() => {
    console.log(fallas ? `\n${fallas} falla(s)` : '\nTodo OK');
    process.exit(fallas ? 1 : 0);
  });
