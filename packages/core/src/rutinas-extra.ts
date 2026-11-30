import type { Plantilla } from './rutinas';

// Sesiones para principiantes, entrenamiento en casa y bajo impacto (sin
// saltos ni carga axial alta), pensadas para rodilla, espalda u hombro sensibles.

export const PLANTILLAS_EXTRA: Plantilla[] = [
  {
    id: 'cc-principiante', deporte: 'fuerza', nombre: 'Cuerpo completo (principiante)', minutos: 45,
    ejercicios: [
      { nombre: 'Sentadilla goblet', objetivo: '10 reps · mancuerna liviana', series: 3, tecnica: 'Mancuerna al pecho, baja con la espalda recta hasta donde controles.' },
      { nombre: 'Press de pecho con mancuernas', objetivo: '10 reps', series: 3, tecnica: 'Codos a 45° del cuerpo; baja controlado 2 segundos.' },
      { nombre: 'Remo con mancuerna', objetivo: '10 reps por brazo', series: 3, tecnica: 'Apoya una mano en el banco y jala la mancuerna hacia la cadera.' },
      { nombre: 'Peso muerto rumano con mancuernas', objetivo: '10 reps', series: 3, tecnica: 'Rodillas suaves, lleva la cadera atrás y baja por los muslos.' },
      { nombre: 'Plancha', objetivo: '30 s', series: 3, tecnica: 'Glúteos apretados y cuerpo en línea recta.' },
    ],
  },
  {
    id: 'casa-cuerpo-completo', deporte: 'fuerza', nombre: 'Casa: cuerpo completo sin equipo', minutos: 35,
    ejercicios: [
      { nombre: 'Sentadilla con peso corporal', objetivo: '15 reps', series: 4, tecnica: 'Pies al ancho de hombros, baja hasta donde mantengas los talones en el suelo.' },
      { nombre: 'Flexiones de brazos', objetivo: '8 a 12 reps', series: 4, tecnica: 'Si cuesta, apoya las rodillas. Cuerpo recto de cabeza a rodillas.' },
      { nombre: 'Zancadas alternadas', objetivo: '10 por pierna', series: 3, tecnica: 'Paso largo, la rodilla de atrás baja casi al suelo.' },
      { nombre: 'Puente de glúteo', objetivo: '15 reps', series: 3, tecnica: 'Empuja con los talones y aprieta arriba 1 segundo.' },
      { nombre: 'Mountain climbers', objetivo: '30 s', series: 3, tecnica: 'Manos bajo los hombros y rodillas al pecho, alternando rápido.' },
    ],
  },
  {
    id: 'casa-cardio-bajo-impacto', deporte: 'hyrox', nombre: 'Cardio de bajo impacto', minutos: 30,
    ejercicios: [
      { nombre: 'Marcha rápida en el lugar', objetivo: '2 min', series: 4, tecnica: 'Rodillas a la altura de la cadera, brazos activos, sin saltar.' },
      { nombre: 'Step-ups a un escalón', objetivo: '12 por pierna', series: 3, tecnica: 'Sube apoyando todo el pie y baja controlado.' },
      { nombre: 'Jumping jacks sin salto', objetivo: '40 s', series: 4, tecnica: 'Abre una pierna al costado mientras subes los brazos; alterna.' },
      { nombre: 'Plancha con toque de hombros', objetivo: '30 s', series: 3, tecnica: 'Cadera quieta mientras tocas el hombro contrario.' },
    ],
  },
  {
    id: 'bajo-impacto-fuerza', deporte: 'fuerza', nombre: 'Fuerza de bajo impacto', minutos: 45,
    ejercicios: [
      { nombre: 'Sentadilla a cajón', objetivo: '10 reps', series: 3, tecnica: 'Siéntate atrás hasta tocar el cajón y sube sin impulso. Rango sin dolor.' },
      { nombre: 'Prensa de piernas', objetivo: '12 reps', series: 3, tecnica: 'Rango cómodo para la rodilla; no bloquees al extender.' },
      { nombre: 'Jalón al pecho', objetivo: '12 reps', series: 3, tecnica: 'Lleva la barra a la parte alta del pecho con los hombros abajo.' },
      { nombre: 'Remo en polea baja', objetivo: '12 reps', series: 3, tecnica: 'Pecho alto, junta las escápulas al final.' },
      { nombre: 'Bird dog', objetivo: '8 por lado', series: 3, tecnica: 'Brazo y pierna contrarios estirados, espalda neutra, sin girar la cadera.' },
    ],
  },
];
