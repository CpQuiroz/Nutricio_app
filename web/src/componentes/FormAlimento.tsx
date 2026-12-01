import { useId, useState } from 'react';
import type { BorradorAlimento, ErroresAlimento } from '@nutri/core';

const CAMPOS: { k: keyof BorradorAlimento; etiqueta: string; decimal?: boolean; ancho?: boolean }[] = [
  { k: 'nombre', etiqueta: 'Nombre', ancho: true },
  { k: 'marca', etiqueta: 'Marca (opcional)' },
  { k: 'codigo', etiqueta: 'Código de barras (opcional)' },
  { k: 'kcal', etiqueta: 'Calorías por 100 g', decimal: true },
  { k: 'proteinaG', etiqueta: 'Proteína por 100 g', decimal: true },
  { k: 'carbosG', etiqueta: 'Carbohidratos por 100 g', decimal: true },
  { k: 'grasasG', etiqueta: 'Grasas por 100 g', decimal: true },
  { k: 'porcionNombre', etiqueta: 'Porción (opcional)' },
  { k: 'porcionG', etiqueta: 'Gramos de la porción', decimal: true },
];

/** Formulario de "Mis alimentos". Los valores van por 100 g, como en la etiqueta nutricional. */
export function FormAlimento({ inicial, textoGuardar = 'Guardar en mis alimentos', ocupado, alGuardar, alCancelar, aviso }: {
  inicial: BorradorAlimento;
  textoGuardar?: string;
  ocupado: boolean;
  alGuardar: (b: BorradorAlimento) => Promise<ErroresAlimento>;
  alCancelar: () => void;
  aviso?: string;
}) {
  const id = useId();
  const [b, setB] = useState(inicial);
  const [errores, setErrores] = useState<ErroresAlimento>({});
  return (
    <form className="seccion" style={{ padding: 12, borderRadius: 12, background: 'var(--c-fondo)' }} aria-label="Datos del alimento" noValidate
      onSubmit={async (e) => { e.preventDefault(); setErrores(await alGuardar(b)); }}>
      {aviso && <p className="chico" role="note">{aviso}</p>}
      <p className="meta">Copia los valores "por 100 g" de la tabla nutricional del envase.</p>
      <div className="campos">
        {CAMPOS.map((c) => {
          const err = errores[c.k];
          return (
            <div key={c.k} className="campo" style={c.ancho ? { gridColumn: '1 / -1' } : undefined}>
              <label htmlFor={`${id}-${c.k}`}>{c.etiqueta}</label>
              <input id={`${id}-${c.k}`} value={b[c.k]} inputMode={c.decimal || c.k === 'codigo' ? (c.k === 'codigo' ? 'numeric' : 'decimal') : undefined} maxLength={c.k === 'nombre' ? 80 : 40}
                aria-invalid={!!err} aria-describedby={err ? `${id}-${c.k}-e` : undefined}
                onChange={(e) => { setB({ ...b, [c.k]: e.target.value }); if (err) setErrores({ ...errores, [c.k]: undefined }); }} />
              {err && <span id={`${id}-${c.k}-e`} className="error">{err}</span>}
            </div>
          );
        })}
      </div>
      <div className="acciones">
        <button type="submit" className="btn btn-nutricion btn-chico" disabled={ocupado}>{textoGuardar}</button>
        <button type="button" className="btn btn-neutro btn-chico" onClick={alCancelar}>Cancelar</button>
      </div>
    </form>
  );
}
