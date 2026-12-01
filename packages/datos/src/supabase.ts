import type { SupabaseClient } from '@supabase/supabase-js';
import type { AlimentoPropio, Comida, EstadoSesion, Medida, Momento, Perfil, PlanSemanal, Preferencias, Recuperacion, RegistroPeso, SemanaBool, Sesion } from '@nutri/core';
import { ErrorDatos, nuevoId, type Repositorio } from './repositorio';

const BUCKET = 'fotos-progreso';
const URL_FIRMADA_SEG = 3600;

// Repositorio sobre Supabase. Cada tabla tiene RLS `user_id = auth.uid()`:
// el cliente nunca ve datos de otra persona aunque olvide un filtro. Igual
// mandamos `user_id` explícito en las escrituras para que los upsert por
// (user_id, fecha) resuelvan el conflicto correcto.

type Fila = Record<string, unknown>;

const num = (v: unknown): number => (typeof v === 'number' ? v : Number(v));
const numONull = (v: unknown): number | null => (v === null || v === undefined ? null : num(v));

function aComida(f: Fila): Comida {
  return {
    id: String(f.id), fecha: String(f.fecha), momento: f.momento as Momento, nombre: String(f.nombre),
    kcal: num(f.kcal), proteinaG: num(f.proteina_g), carbosG: num(f.carbos_g), grasasG: num(f.grasas_g),
  };
}
function aSesion(f: Fila): Sesion {
  return { id: String(f.id), fecha: String(f.fecha), estado: f.estado as EstadoSesion, plantillaId: String(f.plantilla_id), series: (f.series as boolean[][]) ?? [], cargas: (f.cargas as (number | null)[]) ?? [] };
}
function aPeso(f: Fila): RegistroPeso {
  return { id: String(f.id), fecha: String(f.fecha), pesoKg: num(f.peso_kg) };
}
function aMedida(f: Fila): Medida {
  return { id: String(f.id), fecha: String(f.fecha), cinturaCm: numONull(f.cintura_cm), caderaCm: numONull(f.cadera_cm), pechoCm: numONull(f.pecho_cm), brazoCm: numONull(f.brazo_cm), musloCm: numONull(f.muslo_cm), cuelloCm: numONull(f.cuello_cm), grasaBasculaPct: numONull(f.grasa_bascula_pct) };
}
function aAlimento(f: Fila): AlimentoPropio {
  return {
    id: String(f.id), nombre: String(f.nombre), marca: (f.marca as string | null) ?? null, codigo: (f.codigo as string | null) ?? null,
    kcal: num(f.kcal), proteinaG: num(f.proteina_g), carbosG: num(f.carbos_g), grasasG: num(f.grasas_g),
    porcionNombre: (f.porcion_nombre as string | null) ?? null, porcionG: numONull(f.porcion_g),
  };
}
function aRecuperacion(f: Fila): Recuperacion {
  return { fecha: String(f.fecha), suenoH: numONull(f.sueno_h), pasos: numONull(f.pasos), energia: numONull(f.energia), hrvMs: numONull(f.hrv_ms) };
}

export function crearRepositorioSupabase(sb: SupabaseClient): Repositorio {
  const uid = async (): Promise<string> => {
    const { data } = await sb.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw new ErrorDatos('Tu sesión expiró. Vuelve a ingresar.');
    return id;
  };
  const check = <T>(r: { data: T; error: { message: string; code?: string } | null }, accion: string): T => {
    if (r.error) {
      if (r.error.code === '23514') throw new ErrorDatos(`Revisa los valores: alguno está fuera del rango permitido (${accion}).`, r.error);
      throw new ErrorDatos(`No pudimos ${accion}. Revisa tu conexión e inténtalo de nuevo.`, r.error);
    }
    return r.data;
  };

  return {
    async obtenerPerfil() {
      const f = check(await sb.from('perfiles').select('*').maybeSingle(), 'cargar tu perfil') as Fila | null;
      if (!f) return null;
      return {
        pesoKg: num(f.peso_kg), alturaCm: num(f.altura_cm), edad: num(f.edad), sexo: f.sexo as Perfil['sexo'],
        plazoMeses: num(f.plazo_meses) as Perfil['plazoMeses'], ritmo: f.ritmo as Perfil['ritmo'], deporte: f.deporte as Perfil['deporte'],
        diasSemana: f.dias_semana as SemanaBool,
      };
    },
    async guardarPerfil(p) {
      check(
        await sb.from('perfiles').upsert({
          user_id: await uid(), peso_kg: p.pesoKg, altura_cm: p.alturaCm, edad: p.edad, sexo: p.sexo, plazo_meses: p.plazoMeses,
          ritmo: p.ritmo, deporte: p.deporte, dias_semana: p.diasSemana, actualizado_en: new Date().toISOString(),
        }),
        'guardar tu perfil',
      );
    },

    async obtenerPreferencias() {
      const f = check(await sb.from('preferencias').select('datos').maybeSingle(), 'cargar tus preferencias') as Fila | null;
      return f ? (f.datos as Preferencias) : null;
    },
    async guardarPreferencias(p) {
      check(await sb.from('preferencias').upsert({ user_id: await uid(), datos: p, actualizado_en: new Date().toISOString() }), 'guardar tus preferencias');
    },

    async listarPesos(desde) {
      const r = check(await sb.from('registros_peso').select('*').gte('fecha', desde).order('fecha'), 'cargar tu historial de peso') as Fila[];
      return r.map(aPeso);
    },
    async guardarPeso(fecha, pesoKg) {
      const f = check(
        await sb.from('registros_peso').upsert({ user_id: await uid(), fecha, peso_kg: pesoKg }, { onConflict: 'user_id,fecha' }).select().single(),
        'guardar tu peso',
      ) as Fila;
      return aPeso(f);
    },
    async borrarPeso(id) {
      check(await sb.from('registros_peso').delete().eq('id', id), 'borrar el registro de peso');
    },

    async listarComidas(desde, hasta) {
      const r = check(await sb.from('comidas').select('*').gte('fecha', desde).lte('fecha', hasta).order('creado_en'), 'cargar tus comidas') as Fila[];
      return r.map(aComida);
    },
    async agregarComida(c) {
      const f = check(
        await sb
          .from('comidas')
          .insert({ user_id: await uid(), fecha: c.fecha, momento: c.momento, nombre: c.nombre, kcal: c.kcal, proteina_g: c.proteinaG, carbos_g: c.carbosG, grasas_g: c.grasasG })
          .select()
          .single(),
        'guardar la comida',
      ) as Fila;
      return aComida(f);
    },
    async borrarComida(id) {
      check(await sb.from('comidas').delete().eq('id', id), 'quitar la comida');
    },

    async obtenerAgua(fecha) {
      const f = check(await sb.from('agua').select('*').eq('fecha', fecha).maybeSingle(), 'cargar el agua') as Fila | null;
      return { fecha, vasos: f ? num(f.vasos) : 0 };
    },
    async guardarAgua(a) {
      check(await sb.from('agua').upsert({ user_id: await uid(), fecha: a.fecha, vasos: a.vasos }, { onConflict: 'user_id,fecha' }), 'guardar el agua');
    },

    async listarSesiones(desde, hasta) {
      const r = check(await sb.from('sesiones').select('*').gte('fecha', desde).lte('fecha', hasta).order('fecha', { ascending: false }), 'cargar tus entrenos') as Fila[];
      return r.map(aSesion);
    },
    async guardarSesion(s) {
      const f = check(
        await sb
          .from('sesiones')
          .upsert({ user_id: await uid(), fecha: s.fecha, estado: s.estado, plantilla_id: s.plantillaId, series: s.series, cargas: s.cargas ?? [] }, { onConflict: 'user_id,fecha' })
          .select()
          .single(),
        'guardar el entreno',
      ) as Fila;
      return aSesion(f);
    },

    async listarRecuperacion(desde, hasta) {
      const r = check(await sb.from('recuperacion').select('*').gte('fecha', desde).lte('fecha', hasta), 'cargar tu recuperación') as Fila[];
      return r.map(aRecuperacion);
    },
    async guardarRecuperacion(r) {
      check(
        await sb.from('recuperacion').upsert({ user_id: await uid(), fecha: r.fecha, sueno_h: r.suenoH, pasos: r.pasos, energia: r.energia, ...(r.hrvMs != null ? { hrv_ms: r.hrvMs } : {}) }, { onConflict: 'user_id,fecha' }),
        'guardar tu recuperación',
      );
    },

    async obtenerMejorasHechas(fecha) {
      const f = check(await sb.from('mejoras_dia').select('hechas').eq('fecha', fecha).maybeSingle(), 'cargar tus mejoras') as Fila | null;
      return (f?.hechas as boolean[] | undefined) ?? [false, false, false];
    },
    async guardarMejorasHechas(fecha, hechas) {
      check(await sb.from('mejoras_dia').upsert({ user_id: await uid(), fecha, hechas }, { onConflict: 'user_id,fecha' }), 'guardar tus mejoras');
    },

    async listarAgua(desde, hasta) {
      const r = check(await sb.from('agua').select('*').gte('fecha', desde).lte('fecha', hasta), 'cargar el agua') as Fila[];
      return r.map((f) => ({ fecha: String(f.fecha), vasos: num(f.vasos) }));
    },

    async listarAlimentosPropios() {
      const r = check(await sb.from('alimentos_propios').select('*').order('nombre').limit(500), 'cargar tus alimentos') as Fila[];
      return r.map(aAlimento);
    },
    async guardarAlimentoPropio(a) {
      const fila = {
        user_id: await uid(), nombre: a.nombre, marca: a.marca, codigo: a.codigo, kcal: a.kcal, proteina_g: a.proteinaG,
        carbos_g: a.carbosG, grasas_g: a.grasasG, porcion_nombre: a.porcionNombre, porcion_g: a.porcionG,
      };
      if (a.codigo) {
        const previo = check(await sb.from('alimentos_propios').select('id').eq('codigo', a.codigo).maybeSingle(), 'guardar el alimento') as Fila | null;
        if (previo) return aAlimento(check(await sb.from('alimentos_propios').update(fila).eq('id', String(previo.id)).select().single(), 'guardar el alimento') as Fila);
      }
      return aAlimento(check(await sb.from('alimentos_propios').insert(fila).select().single(), 'guardar el alimento') as Fila);
    },
    async borrarAlimentoPropio(id) {
      check(await sb.from('alimentos_propios').delete().eq('id', id), 'borrar el alimento');
    },

    async listarMedidas() {
      const r = check(await sb.from('medidas').select('*').order('fecha'), 'cargar tus medidas') as Fila[];
      return r.map(aMedida);
    },
    async guardarMedida(fecha, v) {
      const f = check(
        await sb
          .from('medidas')
          .upsert({ user_id: await uid(), fecha, cintura_cm: v.cinturaCm, cadera_cm: v.caderaCm, pecho_cm: v.pechoCm, brazo_cm: v.brazoCm, muslo_cm: v.musloCm, ...(v.cuelloCm !== null ? { cuello_cm: v.cuelloCm } : {}), ...(v.grasaBasculaPct != null ? { grasa_bascula_pct: v.grasaBasculaPct } : {}) }, { onConflict: 'user_id,fecha' })
          .select()
          .single(),
        'guardar tus medidas',
      ) as Fila;
      return aMedida(f);
    },
    async borrarMedida(id) {
      check(await sb.from('medidas').delete().eq('id', id), 'borrar la medición');
    },

    async listarFotos() {
      const filas = check(await sb.from('fotos_progreso').select('*').order('fecha', { ascending: false }), 'cargar tus fotos') as Fila[];
      if (!filas.length) return [];
      const { data, error } = await sb.storage.from(BUCKET).createSignedUrls(filas.map((f) => String(f.ruta)), URL_FIRMADA_SEG);
      if (error) throw new ErrorDatos('No pudimos cargar tus fotos. Revisa tu conexión e inténtalo de nuevo.', error);
      return filas.map((f, i) => ({ id: String(f.id), fecha: String(f.fecha), url: data?.[i]?.signedUrl ?? '' }));
    },
    async subirFoto(fecha, archivo) {
      const id = nuevoId();
      const ext = archivo.tipo === 'image/png' ? 'png' : archivo.tipo === 'image/webp' ? 'webp' : 'jpg';
      const ruta = `${await uid()}/${id}.${ext}`;
      const sub = await sb.storage.from(BUCKET).upload(ruta, archivo.datos, { contentType: archivo.tipo, upsert: false });
      if (sub.error) throw new ErrorDatos('No pudimos subir la foto. Usa una imagen JPG o PNG de menos de 5 MB.', sub.error);
      check(await sb.from('fotos_progreso').insert({ id, user_id: await uid(), fecha, ruta }), 'guardar la foto');
      const { data } = await sb.storage.from(BUCKET).createSignedUrl(ruta, URL_FIRMADA_SEG);
      return { id, fecha, url: data?.signedUrl ?? archivo.vistaPrevia };
    },
    async borrarFoto(id) {
      const f = check(await sb.from('fotos_progreso').select('ruta').eq('id', id).maybeSingle(), 'borrar la foto') as Fila | null;
      if (f) {
        const r = await sb.storage.from(BUCKET).remove([String(f.ruta)]);
        if (r.error) throw new ErrorDatos('No pudimos borrar la foto. Inténtalo de nuevo.', r.error);
      }
      check(await sb.from('fotos_progreso').delete().eq('id', id), 'borrar la foto');
    },

    async obtenerPlan(semana) {
      const f = check(await sb.from('plan_comidas').select('*').eq('semana', semana).maybeSingle(), 'cargar tu plan de comidas') as Fila | null;
      return f ? { plan: f.plan as PlanSemanal, comprados: (f.comprados as string[]) ?? [] } : null;
    },
    async guardarPlan(semana, p) {
      check(
        await sb.from('plan_comidas').upsert({ user_id: await uid(), semana, plan: p.plan, comprados: p.comprados, actualizado_en: new Date().toISOString() }, { onConflict: 'user_id,semana' }),
        'guardar tu plan de comidas',
      );
    },

    async borrarCuenta() {
      // Primero las fotos (Storage no cae en cascada), luego el usuario.
      const id = await uid();
      const { data: archivos } = await sb.storage.from(BUCKET).list(id, { limit: 1000 });
      if (archivos?.length) {
        const r = await sb.storage.from(BUCKET).remove(archivos.map((a) => `${id}/${a.name}`));
        if (r.error) throw new ErrorDatos('No pudimos borrar tus fotos. Inténtalo de nuevo; tu cuenta sigue activa.', r.error);
      }
      check(await sb.rpc('borrar_mi_cuenta'), 'borrar tu cuenta');
      await sb.auth.signOut();
    },

    async listarMensajes(limite) {
      const r = check(await sb.from('mensajes').select('*').order('creado_en', { ascending: false }).limit(limite), 'cargar la conversación') as Fila[];
      return r.reverse().map((f) => ({ id: String(f.id), rol: f.rol as 'usuario' | 'asistente', texto: String(f.texto), creadoEn: String(f.creado_en) }));
    },
    async agregarMensaje(m) {
      const f = check(await sb.from('mensajes').insert({ user_id: await uid(), rol: m.rol, texto: m.texto }).select().single(), 'guardar el mensaje') as Fila;
      return { id: String(f.id), rol: f.rol as 'usuario' | 'asistente', texto: String(f.texto), creadoEn: String(f.creado_en) };
    },
  };
}
