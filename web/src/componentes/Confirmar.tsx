import { useEffect, useRef } from 'react';

/** Confirmación en línea antes de borrar: reemplaza la fila, sin modal ni salto de diseño. */
export function Confirmar({ pregunta, accion = 'Quitar', alCancelar, alConfirmar }: { pregunta: string; accion?: string; alCancelar: () => void; alConfirmar: () => void }) {
  const cancelar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelar.current?.focus();
  }, []);
  return (
    <div className="confirmar" role="group" aria-label={pregunta}>
      <span className="pregunta">{pregunta}</span>
      <span className="acciones" style={{ flex: 'none' }}>
        <button ref={cancelar} type="button" className="btn btn-chico btn-neutro" onClick={alCancelar}>Cancelar</button>
        <button type="button" className="btn btn-chico btn-peligro" onClick={alConfirmar}>{accion}</button>
      </span>
    </div>
  );
}
