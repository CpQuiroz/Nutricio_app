import { useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { CAMPOS_MEDIDA, fechaCorta, formatearNumero, validarMedida } from '@nutri/core';
import { useEvolucion, useProgreso, type BorradorMedida } from '@nutri/datos';
import { GraficoBarras, GraficoLinea } from '../componentes/Graficos';
import { ComposicionCorporal } from '../componentes/Preparacion';
import { AvisoAccion, Cargando, ErrorCarga } from '../componentes/comunes';
import { Confirmar } from '../componentes/Confirmar';
import { SubCabecera } from '../componentes/SubCabecera';

export function Progreso() {
  const p = useProgreso();
  const ev = useEvolucion();
  const [b, setB] = useState<BorradorMedida>({});
  const [tocados, setTocados] = useState(false);
  const [borrando, setBorrando] = useState<string | null>(null);
  const [guardada, setGuardada] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const v = validarMedida(b);

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setTocados(true);
    if (v.vacia || Object.keys(v.errores).length) return;
    if (await p.guardarMedida(b)) {
      setB({});
      setTocados(false);
      setGuardada(true);
    }
  };

  const elegirFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 5 * 1024 * 1024) {
      window.alert('Usa una imagen JPG, PNG o WebP de menos de 5 MB.');
      return;
    }
    const vista = await new Promise<string>((ok) => {
      const lector = new FileReader();
      lector.onload = () => ok(String(lector.result));
      lector.readAsDataURL(f);
    });
    await p.subirFoto({ datos: f, tipo: f.type as 'image/jpeg', vistaPrevia: vista });
  };

  return (
    <div className="pantalla">
      <SubCabecera volver="objetivo" nombreVolver="Mi objetivo" titulo="Progreso" meta="Tu evolución, medidas y fotos" />
      {ev.datos && (
        <section className="seccion" aria-label="Gráficos de evolución">
          <h2 className="seccion-titulo">Evolución</h2>
          <div className="tarjeta"><GraficoLinea titulo="Peso (promedio semanal)" puntos={ev.datos.peso} unidad="kg" vacio="Registra tu peso al menos 2 semanas para ver la tendencia." porSemana /></div>
          <div className="tarjeta"><GraficoLinea titulo="Cintura" puntos={ev.datos.cintura} unidad="cm" vacio="Registra tu cintura 2 veces para ver la tendencia." color="var(--c-nutricion)" /></div>
          <ComposicionCorporal serie={ev.datos.composicion} faltan={ev.datos.faltanComposicion} bascula={ev.datos.bascula} />
          <div className="tarjeta"><GraficoBarras titulo="Calorías, últimos 14 días" puntos={ev.datos.kcal} unidad="kcal" meta={ev.datos.metaKcal} vacio="Registra tus comidas para ver tus calorías por día." /></div>
          <div className="tarjeta"><GraficoBarras titulo="Proteína, últimos 14 días" puntos={ev.datos.proteina} unidad="g" meta={ev.datos.metaProteina} vacio="Registra tus comidas para ver tu proteína por día." /></div>
          <div className="tarjeta"><GraficoBarras titulo="Entrenos por semana" puntos={ev.datos.entrenos} unidad="sesiones" meta={ev.datos.metaEntrenos} etiquetaMeta="Plan" vacio="Marca tus sesiones en Entrenar para ver tu constancia." color="var(--c-entreno)" porSemana /></div>
          <div className="tarjeta"><GraficoBarras titulo="Sueño, últimos 14 días" puntos={ev.datos.sueno} unidad="h" decimales={1} meta={7} etiquetaMeta="Mínimo" vacio="Registra tu sueño en Hoy para verlo aquí." color="var(--c-tintaSuave)" /></div>
        </section>
      )}
      <AvisoAccion mensaje={p.errorAccion} alCerrar={p.limpiarError} />
      {p.estado === 'cargando' && <Cargando texto="Cargando tu progreso…" />}
      {p.estado === 'error' && <ErrorCarga mensaje={p.error ?? ''} alReintentar={p.recargar} />}

      {p.estado === 'listo' && (
        <>
          <section className="seccion">
            <h2 className="seccion-titulo">Medidas</h2>
            {p.cambios.length === 0 ? (
              <p className="vacio-punteado">Aún no registras medidas. La cintura cambia antes que el peso: mídela cada 2 semanas.</p>
            ) : (
              <div className="lista">
                {p.cambios.map((c) => (
                  <div key={c.k} className="fila">
                    <span>{c.nombre}</span>
                    <span className="fila-texto" style={{ alignItems: 'flex-end' }}>
                      <span className="fuerte">{formatearNumero(c.actual, c.actual % 1 ? 1 : 0)} cm</span>
                      {c.cambio !== null && <span className="chico suave">{c.cambio === 0 ? 'sin cambio' : `${c.cambio < 0 ? '−' : '+'}${formatearNumero(Math.abs(c.cambio), 1)} cm desde el inicio`}</span>}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <form className="tarjeta formulario" onSubmit={guardar} noValidate aria-label="Registrar medidas de hoy">
            <h2 className="seccion-titulo">{p.hoyTieneMedida ? 'Corregir medidas de hoy' : 'Registrar medidas de hoy'}</h2>
            <div className="campos">
              {CAMPOS_MEDIDA.map((c) => {
                const err = tocados ? v.errores[c.k] : undefined;
                return (
                  <div key={c.k} className="campo">
                    <label htmlFor={`m-${c.k}`}>{c.nombre} (cm)</label>
                    <input id={`m-${c.k}`} inputMode="decimal" value={b[c.k] ?? ''} onChange={(e) => { setGuardada(false); setB({ ...b, [c.k]: e.target.value }); }} onBlur={() => setTocados(true)} aria-invalid={!!err} aria-describedby={err ? `m-${c.k}-e` : undefined} />
                    {err && <span id={`m-${c.k}-e`} className="error">{err}</span>}
                  </div>
                );
              })}
            </div>
            <p className="meta">Mide en ayunas, con la cinta horizontal. Puedes dejar campos vacíos.</p>
            {tocados && v.vacia && <p role="alert" className="error chico">Completa al menos una medida.</p>}
            {guardada && <p role="status" className="ok-texto">Medidas guardadas.</p>}
            <button type="submit" className="btn btn-nutricion" disabled={p.ocupado}>Guardar medidas</button>
          </form>

          {p.medidas.length > 0 && (
            <section className="seccion">
              <h2 className="seccion-titulo">Historial de medidas</h2>
              <div className="lista">
                {[...p.medidas].reverse().map((m) => (
                  <div key={m.id} className="fila">
                    {borrando === m.id ? (
                      <Confirmar pregunta={`¿Quitar las medidas del ${fechaCorta(m.fecha)}?`} alCancelar={() => setBorrando(null)} alConfirmar={() => { setBorrando(null); p.borrarMedida(m.id); }} />
                    ) : (
                      <>
                        <span className="fila-texto">
                          <span>{fechaCorta(m.fecha)}</span>
                          <span className="chico suave">
                            {CAMPOS_MEDIDA.filter((c) => m[c.k] !== null).map((c) => `${c.nombre} ${formatearNumero(m[c.k]!, 1)}`).join(' · ')}
                          </span>
                        </span>
                        <button type="button" className="icono-btn sin-borde" aria-label={`Quitar medidas del ${fechaCorta(m.fecha)}`} onClick={() => setBorrando(m.id)}><X size={18} aria-hidden /></button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="seccion">
            <div className="seccion-cab" style={{ alignItems: 'center' }}>
              <h2 className="seccion-titulo">Fotos de progreso</h2>
              <button type="button" className="btn btn-chico btn-borde-nutricion" onClick={() => input.current?.click()} disabled={p.ocupado}>
                <Camera size={16} aria-hidden />{p.ocupado ? 'Subiendo…' : 'Agregar foto'}
              </button>
              <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void elegirFoto(e)} />
            </div>
            <p className="meta">Privadas: solo tú las ves. Misma luz y misma pose cada 2 semanas para compararlas.</p>
            {p.fotos.length === 0 ? (
              <p className="vacio-punteado">Aún no hay fotos. La primera sirve de punto de partida.</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                {p.fotos.map((f) => (
                  <figure key={f.id} className="tarjeta" style={{ margin: 0, padding: 8, gap: 4 }}>
                    <img src={f.url} alt={`Foto de progreso del ${fechaCorta(f.fecha)}`} style={{ width: '100%', aspectRatio: '3 / 4', objectFit: 'cover', borderRadius: 10, background: 'var(--c-hundido)' }} />
                    {borrando === f.id ? (
                      <Confirmar pregunta="¿Borrar la foto?" accion="Borrar" alCancelar={() => setBorrando(null)} alConfirmar={() => { setBorrando(null); p.borrarFoto(f.id); }} />
                    ) : (
                      <figcaption style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="chico">{fechaCorta(f.fecha)}</span>
                        <button type="button" className="icono-btn sin-borde" aria-label={`Borrar foto del ${fechaCorta(f.fecha)}`} onClick={() => setBorrando(f.id)}><X size={18} aria-hidden /></button>
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
