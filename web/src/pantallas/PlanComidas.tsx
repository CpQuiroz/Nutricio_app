import { useState } from 'react';
import { Check } from 'lucide-react';
import { CATEGORIAS, fechaCorta, formatearNumero, NOMBRES_SEMANA, textoPorciones } from '@nutri/core';
import { usePlanComidas } from '@nutri/datos';
import { AvisoAccion, Cargando, ErrorCarga, SinPerfil } from '../componentes/comunes';
import { SubCabecera } from '../componentes/SubCabecera';

const MOMENTO: Record<string, string> = { desayuno: 'Desayuno', almuerzo: 'Almuerzo', cena: 'Cena', snack: 'Snack' };

export function PlanComidas() {
  const p = usePlanComidas();
  const [dia, setDia] = useState(p.diaHoy);
  const [vista, setVista] = useState<'plan' | 'compras'>('plan');
  const [regenerar, setRegenerar] = useState(false);
  const [cambiandoTipo, setCambiandoTipo] = useState(false);
  const d = p.dias?.[dia];

  return (
    <div className="pantalla">
      <SubCabecera volver="comidas" nombreVolver="Comidas" titulo="Plan de comidas" meta={`Semana del ${fechaCorta(p.semana)}`} />
      <AvisoAccion mensaje={p.errorAccion} alCerrar={p.limpiarError} />
      {p.registrado && (
        <div role="status" className="aviso-accion" style={{ borderColor: 'var(--c-nutricion)' }}>
          <span>{p.registrado}</span>
          <button type="button" className="btn btn-chico btn-neutro" onClick={p.limpiarRegistrado}>Listo</button>
        </div>
      )}
      {p.estado === 'cargando' && <Cargando texto="Cargando tu plan…" />}
      {p.estado === 'error' && <ErrorCarga mensaje={p.error ?? ''} alReintentar={p.recargar} />}
      {p.sinPerfil && <SinPerfil que="un plan de comidas a tu medida" />}

      {p.estado === 'listo' && p.meta && !p.dias && (
        <section className="tarjeta">
          <h2 className="seccion-titulo">Arma tu semana</h2>
          <p>Te proponemos tus comidas del día, con recetas de tu plan, para llegar a {formatearNumero(p.meta.kcalObjetivo)} kcal y {p.meta.proteinaG} g de proteína. Después cambias lo que quieras.</p>
          <button type="button" className="btn btn-nutricion" onClick={p.generar}>Generar mi plan</button>
        </section>
      )}

      {p.meta && (
        <section className="tarjeta" style={{ gap: 8 }} aria-label="Tipo de plan">
          <p className="meta">Tu plan de alimentación</p>
          <p className="fuerte">{p.tipo.nombre}</p>
          <p className="chico">{p.tipo.resumen}</p>
          <p className="chico suave">{p.tipo.reparto} · meta {formatearNumero(p.meta.kcalObjetivo)} kcal, {p.meta.proteinaG} g proteína</p>
          {!p.tienePreferencias && <a href="#/cuestionario" className="enlace">Responde el cuestionario para adaptar las recetas a tu dieta</a>}
          {cambiandoTipo ? (
            <div role="radiogroup" aria-label="Tipo de plan de alimentación" className="seccion">
              <p className="chico">Al cambiar el tipo, rearmamos la semana con recetas de ese plan.</p>
              {p.tipos.map((t) => (
                <button key={t.id} type="button" role="radio" aria-checked={t.id === p.tipo.id} className="mejora" style={{ border: `1px solid ${t.id === p.tipo.id ? 'var(--c-nutricion)' : 'var(--c-linea)'}`, borderRadius: 12 }}
                  onClick={() => { setCambiandoTipo(false); if (t.id !== p.tipo.id) p.cambiarTipo(t.id); }}>
                  <span className="fila-texto"><span className="fuerte">{t.nombre}</span><span className="chico">{t.resumen}</span><span className="chico suave">{t.paraQuien}</span></span>
                </button>
              ))}
              <button type="button" className="btn btn-neutro btn-chico" onClick={() => setCambiandoTipo(false)}>Cancelar</button>
            </div>
          ) : (
            <button type="button" className="btn btn-chico btn-borde-nutricion" onClick={() => setCambiandoTipo(true)}>Cambiar tipo de plan</button>
          )}
        </section>
      )}

      {p.dias && d && (
        <>
          <div role="group" aria-label="Vista" className="segmentado">
            <button type="button" className="segmento" aria-pressed={vista === 'plan'} onClick={() => setVista('plan')}>Plan</button>
            <button type="button" className="segmento" aria-pressed={vista === 'compras'} onClick={() => setVista('compras')}>Lista de compras</button>
          </div>

          {vista === 'plan' ? (
            <>
              <div role="group" aria-label="Día de la semana" className="semana">
                {p.dias.map((x, i) => (
                  <button key={x.fecha} type="button" className={`dia${i === p.diaHoy ? ' hoy' : ''}`} aria-pressed={i === dia} aria-label={`${NOMBRES_SEMANA[i]}${i === p.diaHoy ? ', hoy' : ''}`} onClick={() => setDia(i)}
                    style={i === dia ? { background: 'var(--c-nutricionTinte)', borderColor: 'var(--c-nutricion)', color: 'var(--c-nutricion)' } : undefined}>
                    <span className="ini">{NOMBRES_SEMANA[i]?.slice(0, 2)}</span>
                    <span className="nro">{fechaCorta(x.fecha).split(' ')[0]}</span>
                  </button>
                ))}
              </div>
              <div className="seccion-cab">
                <h2 className="seccion-titulo">{NOMBRES_SEMANA[dia]}</h2>
                <span className="meta">{formatearNumero(d.totales.kcal)} kcal · {d.totales.proteinaG} g proteína</span>
              </div>
              {d.comidas.map((c, m) => (
                <div key={m} className="tarjeta" style={{ gap: 8 }}>
                  <div className="campo">
                    <label htmlFor={`receta-${m}`}>{MOMENTO[c.momento]}{d.comidas.filter((x) => x.momento === c.momento).length > 1 ? ` ${d.comidas.slice(0, m + 1).filter((x) => x.momento === c.momento).length}` : ''}</label>
                    <select id={`receta-${m}`} value={c.celda?.receta ?? ''} onChange={(e) => p.cambiarReceta(dia, m, e.target.value || null)}
                      style={{ minHeight: 48, border: '1px solid var(--c-linea)', borderRadius: 10, padding: '0 12px', background: 'var(--c-superficie)', fontSize: 16 }}>
                      <option value="">Sin planificar</option>
                      {p.opciones(c.momento).map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
                    </select>
                  </div>
                  {c.receta && c.celda && (
                    <p className="chico suave">
                      {textoPorciones(c.celda.porciones)} · {formatearNumero(Math.round(c.receta.kcal * c.celda.porciones))} kcal · {Math.round(c.receta.proteinaG * c.celda.porciones)} g proteína
                    </p>
                  )}
                  {c.receta && dia === p.diaHoy && (
                    <button type="button" className="btn btn-chico btn-borde-nutricion" onClick={() => p.registrarHoy(m)}>Registrar en Comidas</button>
                  )}
                </div>
              ))}
              {regenerar ? (
                <div className="tarjeta">
                  <p>¿Reemplazar toda la semana por un plan nuevo? Perderás los cambios que hiciste.</p>
                  <div className="acciones">
                    <button type="button" className="btn btn-neutro" onClick={() => setRegenerar(false)}>Cancelar</button>
                    <button type="button" className="btn btn-peligro" onClick={() => { setRegenerar(false); p.generar(); }}>Reemplazar semana</button>
                  </div>
                </div>
              ) : (
                <button type="button" className="enlace" style={{ background: 'none', border: 'none', padding: 0 }} onClick={() => setRegenerar(true)}>Generar la semana de nuevo</button>
              )}
            </>
          ) : (
            <section className="seccion">
              <p className="meta">Para toda la semana. Marca lo que ya tienes o compraste.</p>
              {CATEGORIAS.map((cat) => {
                const items = p.lista.filter((x) => x.categoria === cat.id);
                if (!items.length) return null;
                return (
                  <div key={cat.id} className="seccion">
                    <h2 className="seccion-titulo">{cat.nombre}</h2>
                    <div className="lista" style={{ padding: 0 }}>
                      {items.map((x) => (
                        <button key={x.clave} type="button" className="mejora" aria-pressed={x.comprado} onClick={() => p.alternarComprado(x.clave)} style={{ alignItems: 'center' }}>
                          <span className="casilla" aria-hidden style={{ marginTop: 0 }}>{x.comprado && <Check size={14} strokeWidth={3} />}</span>
                          <span className="mejora-texto" style={{ flex: 1 }}>{x.nombre}</span>
                          <span className="fuerte chico">{x.texto}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </section>
          )}
        </>
      )}
    </div>
  );
}
