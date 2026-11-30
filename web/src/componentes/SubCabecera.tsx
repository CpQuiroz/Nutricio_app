import { ChevronLeft } from 'lucide-react';
import { Cabecera } from './comunes';
import type { Ruta } from './Nav';

/** Cabecera de subpantalla con enlace de vuelta a su pestaña. */
export function SubCabecera({ volver, nombreVolver, titulo, meta }: { volver: Ruta; nombreVolver: string; titulo: string; meta?: string }) {
  return (
    <div className="seccion" style={{ gap: 4 }}>
      <a href={`#/${volver}`} className="enlace" style={{ textDecoration: 'none', gap: 2, marginLeft: -6 }}>
        <ChevronLeft size={20} aria-hidden />
        {nombreVolver}
      </a>
      <Cabecera titulo={titulo} meta={meta} />
    </div>
  );
}
