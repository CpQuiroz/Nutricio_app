import { useId, useState } from 'react';
import { Calculator, Minus, Plus, X } from 'lucide-react';
import { ALIMENTOS_FRECUENTES, buscarAlimento, buscarAlimentos, calcularAlimento, fechaLarga, formatearNumero, type AlimentoBase, type Momento } from '@nutri/core';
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

          <div className="acciones">
            <a href="#/plan" className="btn btn-borde-nutricion" style={{ flex: 1 }}>Plan y lista de compras</a>
            <a href="#/recetas" className="btn btn-borde-nutricion" style={{ flex: 1 }}>Recetas</a>
          </div>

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

  const usarCalculo = (c: { nombre: string; kcal: number; proteinaG: number; carbosG: number; grasasG: number }) => {
    const nuevo = { nombre: c.nombre, kcal: String(c.kcal), proteinaG: String(c.proteinaG), carbosG: String(c.carbosG), grasasG: String(c.grasasG) };
    setB(nuevo);
    setErrores(validarComida(nuevo));
  };

  return (
    <form className="tarjeta formulario" onSubmit={enviar} aria-label={`Agregar comida a ${momento}`} noValidate>
      <Calculadora alUsar={usarCalculo} />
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

/** Busca un alimento, pide la cantidad y calcula calorías y macros. */
function Calculadora({ alUsar }: { alUsar: (c: { nombre: string; kcal: number; proteinaG: number; carbosG: number; grasasG: number }) => void }) {
  const id = useId();
  const [abierta, setAbierta] = useState(false);
  const [texto, setTexto] = useState('');
  const [elegido, setElegido] = useState<AlimentoBase | null>(null);
  const [cantidad, setCantidad] = useState('1');
  const [unidad, setUnidad] = useState<'porcion' | 'g'>('porcion');
  const resultados = elegido ? [] : buscarAlimentos(texto);
  const n = Number(cantidad.replace(',', '.'));
  const valida = Number.isFinite(n) && n > 0 && n <= (unidad === 'g' ? 3000 : 20);
  const calc = elegido && valida ? calcularAlimento(elegido, n, unidad) : null;

  if (!abierta) {
    return (
      <button type="button" className="btn btn-chico btn-borde-nutricion" onClick={() => setAbierta(true)}>
        <Calculator size={16} aria-hidden />Calcular calorías de un alimento
      </button>
    );
  }
  return (
    <div className="seccion" style={{ padding: 12, borderRadius: 12, background: 'var(--c-fondo)' }} role="group" aria-label="Calculadora de calorías">
      {!elegido ? (
        <>
          <div className="campo">
            <label htmlFor={`${id}-buscar`}>Buscar alimento</label>
            <input id={`${id}-buscar`} type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej.: arroz, pollo, plátano" autoComplete="off" />
          </div>
          {texto.trim().length >= 2 && resultados.length === 0 && <p className="chico suave">No lo encontramos. Escribe los valores a mano más abajo.</p>}
          {resultados.length > 0 && (
            <div className="lista" style={{ padding: 0 }}>
              {resultados.map((a) => (
                <button key={a.id} type="button" className="mejora" style={{ alignItems: 'center' }} onClick={() => { setElegido(a); setCantidad('1'); setUnidad('porcion'); }}>
                  <span className="fila-texto" style={{ flex: 1 }}><span>{a.nombre}</span><span className="chico suave">{a.kcal} kcal por 100 g · {a.porcion.nombre} = {a.porcion.gramos} g</span></span>
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="seccion-cab"><span className="fuerte">{elegido.nombre}</span>
            <button type="button" className="enlace" style={{ background: 'none', border: 'none', padding: 0 }} onClick={() => setElegido(null)}>Cambiar</button></div>
          <div className="campos">
            <div className="campo">
              <label htmlFor={`${id}-cant`}>Cantidad</label>
              <input id={`${id}-cant`} inputMode="decimal" value={cantidad} onChange={(e) => setCantidad(e.target.value)} aria-invalid={!valida} aria-describedby={!valida ? `${id}-cant-e` : undefined} />
              {!valida && <span id={`${id}-cant-e`} className="error">{unidad === 'g' ? 'Usa entre 1 y 3.000 g.' : 'Usa entre 0,25 y 20 porciones.'}</span>}
            </div>
            <div className="campo">
              <span className="chico fuerte" id={`${id}-uni`}>Unidad</span>
              <div role="group" aria-labelledby={`${id}-uni`} className="segmentado">
                <button type="button" className="segmento" aria-pressed={unidad === 'porcion'} onClick={() => { setUnidad('porcion'); setCantidad('1'); }}>Porción</button>
                <button type="button" className="segmento" aria-pressed={unidad === 'g'} onClick={() => { setUnidad('g'); setCantidad(String(elegido.porcion.gramos)); }}>Gramos</button>
              </div>
            </div>
          </div>
          {unidad === 'porcion' && <p className="meta">1 porción = {elegido.porcion.nombre} ({elegido.porcion.gramos} g)</p>}
          {calc && (
            <p role="status" className="chico" aria-live="polite">
              <strong>{formatearNumero(calc.kcal)} kcal</strong> · {formatearNumero(calc.proteinaG, 1)} g proteína · {formatearNumero(calc.carbosG, 1)} g carbos · {formatearNumero(calc.grasasG, 1)} g grasas ({calc.gramos} g)
            </p>
          )}
          <button type="button" className="btn btn-nutricion btn-chico" disabled={!calc} onClick={() => { if (calc) { alUsar(calc); setAbierta(false); setElegido(null); setTexto(''); } }}>Usar estos valores</button>
        </>
      )}
    </div>
  );
}
