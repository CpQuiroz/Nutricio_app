import { useEffect, useRef, type ReactNode } from 'react';
import { Minus, Plus, X } from 'lucide-react';

export function Cabecera({ meta, titulo, derecha }: { meta?: string; titulo: string; derecha?: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  // Al cambiar de pantalla, el foco va al título para lectores de pantalla.
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <header className="cabecera">
      <div>
        {meta && <p className="meta">{meta}</p>}
        <h1 className="titulo" tabIndex={-1} ref={ref}>
          {titulo}
        </h1>
      </div>
      {derecha}
    </header>
  );
}

export function Barra({ pct, etiqueta, entreno }: { pct: number; etiqueta: string; entreno?: boolean }) {
  return (
    <span className={`barra${entreno ? ' entreno' : ''}`} role="progressbar" aria-label={etiqueta} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${pct}%` }} />
    </span>
  );
}

export function Stepper({
  etiqueta, valor, unidad, alRestar, alSumar, puedeRestar = true, puedeSumar = true,
}: {
  etiqueta: string; valor: ReactNode; unidad?: string; alRestar: () => void; alSumar: () => void; puedeRestar?: boolean; puedeSumar?: boolean;
}) {
  return (
    <div className="stepper">
      <button type="button" className="icono-btn" aria-label={`Restar ${etiqueta}`} onClick={alRestar} disabled={!puedeRestar}>
        <Minus size={18} aria-hidden />
      </button>
      <span className="valor" aria-live="polite">
        {valor} {unidad && <small>{unidad}</small>}
      </span>
      <button type="button" className="icono-btn" aria-label={`Sumar ${etiqueta}`} onClick={alSumar} disabled={!puedeSumar}>
        <Plus size={18} aria-hidden />
      </button>
    </div>
  );
}

export function Segmentado<T extends string | number>({
  etiqueta, opciones, valor, alCambiar,
}: { etiqueta: string; opciones: { id: T; nombre: string; aria?: string }[]; valor: T; alCambiar: (v: T) => void }) {
  return (
    <div role="group" aria-label={etiqueta} className="segmentado">
      {opciones.map((o) => (
        <button key={String(o.id)} type="button" className="segmento" aria-pressed={o.id === valor} aria-label={o.aria} onClick={() => alCambiar(o.id)}>
          {o.nombre}
        </button>
      ))}
    </div>
  );
}

/* ─── Estados de carga, error y vacío ─── */

export function Cargando({ texto, filas = 3 }: { texto: string; filas?: number }) {
  return (
    <section aria-busy="true" className="tarjeta">
      <p role="status" className="meta">{texto}</p>
      {Array.from({ length: filas }, (_, i) => (
        <span key={i} className="esqueleto" style={{ width: `${[85, 62, 74, 55][i % 4]}%` }} />
      ))}
    </section>
  );
}

export function ErrorCarga({ mensaje, alReintentar }: { mensaje: string; alReintentar: () => void }) {
  return (
    <section role="alert" className="tarjeta">
      <p>{mensaje}</p>
      <button type="button" className="btn" onClick={alReintentar}>Reintentar</button>
    </section>
  );
}

/** Error de una acción (guardar, borrar): el cambio ya se revirtió. */
export function AvisoAccion({ mensaje, alCerrar }: { mensaje: string | null; alCerrar: () => void }) {
  if (!mensaje) return null;
  return (
    <div role="alert" className="aviso-accion">
      <span>{mensaje}</span>
      <button type="button" className="icono-btn sin-borde" aria-label="Cerrar aviso" onClick={alCerrar}>
        <X size={18} aria-hidden />
      </button>
    </div>
  );
}

export function SinPerfil({ que }: { que: string }) {
  return (
    <section className="tarjeta">
      <h2 className="seccion-titulo">Primero, tu objetivo</h2>
      <p>Con tu peso, altura, edad y días de entreno calculamos tu meta de calorías y {que}.</p>
      <a href="#/cuestionario" className="btn btn-nutricion">Responder el cuestionario</a>
      <p className="meta">Son 5 pasos cortos. Al final te recomendamos un plan de alimentación y un programa de entrenamiento.</p>
    </section>
  );
}
