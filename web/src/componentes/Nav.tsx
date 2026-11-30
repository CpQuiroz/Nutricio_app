import { Dumbbell, MessageCircle, Sun, Target, Utensils, type LucideIcon } from 'lucide-react';

export type Pestana = 'hoy' | 'objetivo' | 'entrenar' | 'comidas' | 'asistente';
/** Subpantallas: no tienen pestaña propia; marcan la de su sección. */
export type Ruta = Pestana | 'progreso' | 'plan' | 'cuenta' | 'privacidad';

export const PADRE: Record<Ruta, Pestana> = { hoy: 'hoy', objetivo: 'objetivo', entrenar: 'entrenar', comidas: 'comidas', asistente: 'asistente', progreso: 'objetivo', cuenta: 'objetivo', privacidad: 'objetivo', plan: 'comidas' };

export const RUTAS: { id: Pestana; nombre: string; icono: LucideIcon }[] = [
  { id: 'hoy', nombre: 'Hoy', icono: Sun },
  { id: 'objetivo', nombre: 'Objetivo', icono: Target },
  { id: 'entrenar', nombre: 'Entrenar', icono: Dumbbell },
  { id: 'comidas', nombre: 'Comidas', icono: Utensils },
  { id: 'asistente', nombre: 'Asistente', icono: MessageCircle },
];

export function Nav({ actual }: { actual: Pestana }) {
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
