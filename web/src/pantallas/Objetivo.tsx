import { useState } from 'react';
import { X } from 'lucide-react';
import { DEPORTES, fechaCorta, formatearNumero, LIMITES, type Perfil, type Ritmo } from '@nutri/core';
import { useApp, useObjetivo } from '@nutri/datos';
import { AvisoAccion, Cabecera, Cargando, ErrorCarga, Segmentado, Stepper } from '../componentes/comunes';
import { Confirmar } from '../componentes/Confirmar';
import { GraficoPeso } from '../componentes/GraficoPeso';

const RITMOS: { id: Ritmo; nombre: string }[] = [
  { id: 'suave', nombre: 'Suave' },
  { id: 'moderado', nombre: 'Moderado' },
  { id: 'agresivo', nombre: 'Agresivo' },
];

type CampoNum = 'pesoKg' | 'alturaCm' | 'edad';
const METRICAS: { k: CampoNum; nombre: string; unidad: string; paso: number }[] = [
  { k: 'pesoKg', nombre: 'Peso', unidad: 'kg', paso: 0.5 },
  { k: 'alturaCm', nombre: 'Altura', unidad: 'cm', paso: 1 },
  { k: 'edad', nombre: 'Edad', unidad: 'años', paso: 1 },
];

export function Objetivo({ alCerrarSesion }: { alCerrarSesion?: () => void }) {
  const { modo } = useApp();
  const o = useObjetivo();
  const [borrando, setBorrando] = useState<string | null>(null);

  if (o.estado !== 'listo') {
    return (
      <div className="pantalla">
        <Cabecera meta="Ajusta tus datos y el plan se recalcula" titulo="Mi objetivo" />
        {o.estado === 'cargando' ? <Cargando texto="Cargando tu plan…" /> : <ErrorCarga mensaje={o.error ?? ''} alReintentar={o.recargar} />}
      </div>
    );
  }

  const p = o.perfil;
  const plan = o.plan;
  const ajustar = (k: CampoNum, delta: number) => {
    const { min, max } = LIMITES[k];
    const v = Math.round((p[k] + delta) * 10) / 10;
    o.cambiar({ [k]: Math.min(max, Math.max(min, v)) } as Partial<Perfil>);
  };
  const errores = Object.values(o.errores);

  return (
    <div className="pantalla">
      <Cabecera meta={o.esNuevo ? 'Completa tus datos para calcular tu plan' : 'Ajusta tus datos y el plan se recalcula'} titulo="Mi objetivo" />
      <AvisoAccion mensaje={o.errorAccion} alCerrar={o.limpiarError} />

      <section aria-label="Tu plan" aria-live="polite" className="marcador marcador-solo">
        <span className="etq">Meta diaria · {p.plazoMeses} meses</span>
        <span className="num num-nutricion">{formatearNumero(plan.kcalObjetivo)}<small style={{ color: 'var(--c-oscuroTexto)' }}>kcal / día</small></span>
        <div className="marcador-datos">
          <div><div className="etq" style={{ fontSize: 12, lineHeight: '16px' }}>Proteína</div><div className="dato">{plan.proteinaG} g</div></div>
          <div><div className="etq" style={{ fontSize: 12, lineHeight: '16px' }}>Déficit</div><div className="dato">{plan.deficitAplicado} kcal</div></div>
          <div><div className="etq" style={{ fontSize: 12, lineHeight: '16px' }}>Grasa estimada</div><div className="dato">−{formatearNumero(plan.perdidaEstimadaKg, 1)} kg</div></div>
        </div>
        <span className="etq" style={{ fontSize: 12, lineHeight: '16px' }}>
          Gasto estimado {formatearNumero(plan.gasto)} kcal (Mifflin-St Jeor + {p.diasSemana.filter(Boolean).length} días de entreno). Carbos {plan.carbosG} g · grasas {plan.grasasG} g.
        </span>
        {plan.avisos.map((a) => (
          <p key={a.codigo} role="status" className="aviso-oscuro">{a.texto}</p>
        ))}
      </section>

      <section className="seccion">
        <h2 className="seccion-titulo">Mis datos</h2>
        <div className="lista">
          {METRICAS.map((m) => (
            <div key={m.k} className="fila" style={{ minHeight: 60 }}>
              <span>{m.nombre}</span>
              <Stepper
                etiqueta={m.nombre.toLowerCase()}
                valor={formatearNumero(p[m.k], p[m.k] % 1 ? 1 : 0)}
                unidad={m.unidad}
                alRestar={() => ajustar(m.k, -m.paso)}
                alSumar={() => ajustar(m.k, m.paso)}
                puedeRestar={p[m.k] > LIMITES[m.k].min}
                puedeSumar={p[m.k] < LIMITES[m.k].max}
              />
            </div>
          ))}
          <div className="fila" style={{ minHeight: 60 }}>
            <span>Sexo</span>
            <Segmentado etiqueta="Sexo" valor={p.sexo} alCambiar={(sexo) => o.cambiar({ sexo })} opciones={[{ id: 'm', nombre: 'Hombre' }, { id: 'f', nombre: 'Mujer' }]} />
          </div>
        </div>
        {errores.length > 0 && <p role="alert" className="chico" style={{ color: 'var(--c-error)' }}>{errores.join(' ')}</p>}
      </section>

      <section className="seccion">
        <h2 className="seccion-titulo">Plazo y ritmo</h2>
        <Segmentado etiqueta="Plazo" valor={p.plazoMeses} alCambiar={(plazoMeses) => o.cambiar({ plazoMeses })} opciones={[{ id: 3, nombre: '3 meses' }, { id: 6, nombre: '6 meses' }]} />
        <Segmentado etiqueta="Ritmo de déficit" valor={p.ritmo} alCambiar={(ritmo) => o.cambiar({ ritmo })} opciones={RITMOS} />
        <p className="meta">Suave: −300 kcal. Moderado: −450. Agresivo: −700, limitado al 25 % de tu gasto y al mínimo seguro.</p>
      </section>

      <section className="seccion">
        <h2 className="seccion-titulo">Entreno</h2>
        <div className="tarjeta">
          <div role="group" aria-label="Deporte principal" className="chips">
            {DEPORTES.map((d) => (
              <button key={d.id} type="button" className="chip entreno" aria-pressed={p.deporte === d.id} onClick={() => o.cambiar({ deporte: d.id })}>
                {d.nombre}
              </button>
            ))}
          </div>
          <p className="chico suave">{DEPORTES.find((d) => d.id === p.deporte)?.resumen}</p>
          <p className="chico" style={{ paddingTop: 12, borderTop: '1px solid var(--c-separador)' }}>
            {p.diasSemana.filter(Boolean).length} días de entreno por semana.
          </p>
          <a href="#/entrenar" className="enlace" style={{ marginTop: -12 }}>Elegir los días en Entrenar</a>
        </div>
      </section>

      <div className="seccion">
        <button type="button" className="btn btn-nutricion btn-ancho" disabled={!o.sucio || errores.length > 0 || o.guardando} onClick={() => void o.guardar()}>
          {o.guardando ? 'Guardando…' : o.esNuevo ? 'Guardar mi plan' : 'Guardar cambios'}
        </button>
        {o.guardadoRecien && <p role="status" className="ok-texto">Plan guardado. Tu peso de hoy quedó en el historial.</p>}
      </div>

      <section className="seccion">
        <h2 className="seccion-titulo">Progreso del peso</h2>
        <div className="tarjeta">
          <GraficoPeso puntos={o.tendencia} />
        </div>
        {o.pesos.length > 0 && (
          <div className="lista">
            {[...o.pesos].reverse().slice(0, 8).map((reg) => (
              <div key={reg.id} className="fila">
                {borrando === reg.id ? (
                  <Confirmar
                    pregunta={`¿Quitar el registro del ${fechaCorta(reg.fecha)}?`}
                    alCancelar={() => setBorrando(null)}
                    alConfirmar={() => {
                      setBorrando(null);
                      o.borrarPeso(reg.id);
                    }}
                  />
                ) : (
                  <>
                    <span>{fechaCorta(reg.fecha)}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="fuerte">{formatearNumero(reg.pesoKg, 1)} kg</span>
                      <button type="button" className="icono-btn sin-borde" aria-label={`Quitar registro del ${fechaCorta(reg.fecha)}`} onClick={() => setBorrando(reg.id)}>
                        <X size={18} aria-hidden />
                      </button>
                    </span>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
        <p className="meta">Cada vez que guardas un peso distinto, queda registrado con la fecha de hoy.</p>
      </section>

      <section className="seccion">
        <h2 className="seccion-titulo">Cuenta</h2>
        <div className="tarjeta">
          {modo === 'demo' ? (
            <p className="chico">Modo demo: tus datos quedan solo en este navegador. Configura Supabase para guardarlos en tu cuenta (ver README).</p>
          ) : (
            <button type="button" className="btn" onClick={alCerrarSesion}>Cerrar sesión</button>
          )}
          <p className="chico suave">Esta app no reemplaza a un profesional de la salud. Ante dudas médicas, consulta a tu médico o nutricionista.</p>
        </div>
      </section>
    </div>
  );
}
