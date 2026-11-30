import { Dumbbell, MessageCircle, Sun, Target, Utensils, type LucideIcon } from 'lucide-react';

export type Ruta = 'hoy' | 'objetivo' | 'entrenar' | 'comidas' | 'asistente';

export const RUTAS: { id: Ruta; nombre: string; icono: LucideIcon }[] = [
  { id: 'hoy', nombre: 'Hoy', icono: Sun },
  { id: 'objetivo', nombre: 'Objetivo', icono: Target },
  { id: 'entrenar', nombre: 'Entrenar', icono: Dumbbell },
  { id: 'comidas', nombre: 'Comidas', icono: Utensils },
  { id: 'asistente', nombre: 'Asistente', icono: MessageCircle },
];

export function Nav({ actual }: { actual: Ruta }) {
  return (
    <nav aria-label="Principal" className="nav">
      {RUTAS.map(({ id, nombre, icono: Icono }) => {
        const activa = id === actual;
        return (
          <a key={id} href={`#/${id}`} aria-current={activa ? 'page' : undefined}>
            <span className="pildora">
              <Icono size={22} strokeWidth={activa ? 2 : 1.75} aria-hidden />
            </span>
            {nombre}
          </a>
        );
      })}
    </nav>
  );
}
