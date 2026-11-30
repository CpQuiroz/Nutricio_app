import { useId, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { ALIMENTOS_FRECUENTES, buscarAlimento, fechaLarga, formatearNumero, type Momento } from '@nutri/core';
import { BORRADOR_VACIO, useApp, useComidas, validarComida, VASOS_META, type BorradorComida, type ErroresComida } from '@nutri/datos';
import { AvisoAccion, Barra, Cabecera, Cargando, ErrorCarga } from '../componentes/comunes';
import { Confirmar } from '../componentes/Confirmar';

export function Comidas() {
  const { hoy } = useApp();
  const c = useComidas();
  const [abierta, setAbierta] = useState<Momento | null>(null);
  const [borrando, setBorrando] = useState<string | null>(null);

  return (
    <div className="pantalla">
      <Cabecera
        meta={fechaLarga(hoy)}
        titulo="Comidas"
        derecha={
          c.estado === 'listo' && (
            <span className="cifra" style={{ fontSize: 32, lineHeight: '32px', color: 'var(--c-nutricion)', textAlign: 'right' }}>
              {formatearNumero(c.totalKcal)}
              <span style={{ fontSize: 16, color: 'var(--c-tintaSuave)' }}>{c.metaKcal ? ` / ${formatearNumero(c.metaKcal)}` : ''} kcal</span>
            </span>
          )
        }
      />
      <AvisoAccion mensaje={c.errorAccion} alCerrar={c.limpiarError} />
      {c.estado === 'cargando' && <Cargando texto="Cargando tus comidas…" />}
      {c.estado === 'error' && <ErrorCarga mensaje={c.error ?? ''} alReintentar={c.recargar} />}

      {c.estado === 'listo' && (
        <>
          <section aria-label="Proteína y agua" className="lista">
            <div className="seccion" style={{ padding: '14px 0' }}>
              <div className="seccion-cab chico">
                <span>Proteína</span>
                <span className="fuerte">{c.totalProteina}{c.metaProteina ? ` / ${c.metaProteina}` : ''} g</span>
              </div>
              <Barra pct={c.pctProteina} etiqueta="Proteína consumida" />
            </div>
            <div className="fila">
              <div className="seccion">
                <span className="chico">Agua · {c.vasos} de {VASOS_META} vasos</span>
                <span className="vasos" aria-hidden>
                  {Array.from({ length: VASOS_META }, (_, i) => <span key={i} className={`vaso${i < c.vasos ? ' lleno' : ''}`} />)}
                </span>
              </div>
              <div className="acciones">
                <button type="button" className="icono-btn" aria-label="Quitar un vaso de agua" disabled={c.vasos === 0} onClick={() => c.cambiarAgua(-1)}><Minus size={18} aria-hidden /></button>
                <button type="button" className="icono-btn" aria-label="Agregar un vaso de agua" onClick={() => c.cambiarAgua(1)}><Plus size={18} aria-hidden /></button>
              </div>
            </div>
          </section>

          <a href="#/plan" className="btn btn-borde-nutricion btn-ancho">Plan de la semana y lista de compras</a>

          {c.diaVacio && (
            <p className="banner-nutricion">Aún no registras comidas hoy. Empieza por lo último que comiste: con una sola comida el asistente ya puede darte ideas.</p>
          )}
          {!c.metaKcal && <p className="meta">Define tu objetivo para ver cuánto te queda de calorías y proteína.</p>}

          {c.secciones.map((s) => (
            <section key={s.id} className="seccion">
              <div className="seccion-cab" style={{ alignItems: 'center' }}>
                <h2 className="seccion-titulo">
                  {s.nombre} {s.kcal > 0 && <span className="chico suave" style={{ fontStretch: '100%', fontWeight: 500 }}>{formatearNumero(s.kcal)} kcal</span>}
                </h2>
                {abierta !== s.id && (
                  <button type="button" className="btn btn-chico btn-borde-nutricion" aria-label={`Agregar a ${s.nombre}`} onClick={() => setAbierta(s.id)}>
                    <Plus size={16} strokeWidth={2.25} aria-hidden />Agregar
                  </button>
                )}
              </div>

              {abierta === s.id && (
                <FormComida
                  momento={s.nombre}
                  guardando={c.guardando}
                  alCancelar={() => setAbierta(null)}
                  alGuardar={async (b) => {
                    if (await c.agregar(s.id, b)) setAbierta(null);
                  }}
                />
              )}

              {s.items.length > 0 ? (
                <div className="lista">
                  {s.items.map((it) => (
                    <div key={it.id} className="fila" style={{ minHeight: 60 }}>
                      {borrando === it.id ? (
                        <Confirmar
                          pregunta={`¿Quitar ${it.nombre}?`}
                          alCancelar={() => setBorrando(null)}
                          alConfirmar={() => {
                            setBorrando(null);
                            c.borrar(it.id);
                          }}
                        />
                      ) : (
                        <>
                          <span className="fila-texto">
                            <span>{it.nombre}</span>
                            <span className="chico suave">{formatearNumero(it.kcal)} kcal · {formatearNumero(it.proteinaG, it.proteinaG % 1 ? 1 : 0)} g proteína</span>
                          </span>
                          <button type="button" className="icono-btn sin-borde" aria-label={`Quitar ${it.nombre}`} onClick={() => setBorrando(it.id)}>
                            <X size={18} aria-hidden />
                          </button>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                abierta !== s.id && <p className="vacio-punteado">Sin registros en {s.nombre.toLowerCase()}.</p>
              )}
            </section>
          ))}
        </>
      )}
    </div>
  );
}

function FormComida({ momento, guardando, alCancelar, alGuardar }: { momento: string; guardando: boolean; alCancelar: () => void; alGuardar: (b: BorradorComida) => Promise<void> }) {
  const id = useId();
  const [b, setB] = useState<BorradorComida>(BORRADOR_VACIO);
  const [errores, setErrores] = useState<ErroresComida>({});
  const [tocados, setTocados] = useState<Partial<Record<keyof BorradorComida, boolean>>>({});

  const cambiar = (k: keyof BorradorComida, v: string) => {
    let nuevo = { ...b, [k]: v };
    if (k === 'nombre') {
      const a = buscarAlimento(v);
      if (a) nuevo = { nombre: a.nombre, kcal: String(a.kcal), proteinaG: String(a.proteinaG), carbosG: String(a.carbosG), grasasG: String(a.grasasG) };
    }
    setB(nuevo);
    // El error desaparece apenas el valor se corrige.
    if (errores[k]) setErrores((e) => ({ ...e, [k]: validarComida(nuevo)[k] }));
  };
  const alSalir = (k: keyof BorradorComida) => {
    setTocados((t) => ({ ...t, [k]: true }));
    setErrores((e) => ({ ...e, [k]: validarComida(b)[k] }));
  };
  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e = validarComida(b);
    setErrores(e);
    setTocados({ nombre: true, kcal: true, proteinaG: true, carbosG: true, grasasG: true });
    if (Object.keys(e).length === 0) await alGuardar(b);
  };

  const campo = (k: keyof BorradorComida, etiqueta: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => {
    const err = tocados[k] ? errores[k] : undefined;
    return (
      <div className="campo">
        <label htmlFor={`${id}-${k}`}>{etiqueta}</label>
        <input
          id={`${id}-${k}`}
          value={b[k]}
          onChange={(e) => cambiar(k, e.target.value)}
          onBlur={() => alSalir(k)}
          aria-invalid={!!err}
          aria-describedby={err ? `${id}-${k}-e` : undefined}
          {...extra}
        />
        {err && <span id={`${id}-${k}-e`} className="error">{err}</span>}
      </div>
    );
  };

  return (
    <form className="tarjeta formulario" onSubmit={enviar} aria-label={`Agregar comida a ${momento}`} noValidate>
      {campo('nombre', 'Qué comiste', { list: `${id}-frecuentes`, autoComplete: 'off', autoFocus: true })}
      <datalist id={`${id}-frecuentes`}>
        {ALIMENTOS_FRECUENTES.map((a) => <option key={a.nombre} value={a.nombre} />)}
      </datalist>
      <div className="campos">
        {campo('kcal', 'Calorías (kcal)', { inputMode: 'numeric' })}
        {campo('proteinaG', 'Proteína (g)', { inputMode: 'decimal' })}
        {campo('carbosG', 'Carbohidratos (g)', { inputMode: 'decimal' })}
        {campo('grasasG', 'Grasas (g)', { inputMode: 'decimal' })}
      </div>
      <p className="meta">Elige un alimento frecuente para completar los valores, o escríbelos tú.</p>
      <div className="acciones">
        <button type="button" className="btn btn-neutro" onClick={alCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-nutricion" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar comida'}</button>
      </div>
    </form>
  );
}
