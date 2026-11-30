// Fechas de calendario en hora local, como strings `YYYY-MM-DD`.
// Sin Intl a propósito: Hermes (React Native) no siempre trae datos de locale.

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const INICIALES_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;
export const NOMBRES_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] as const;

const dos = (n: number) => String(n).padStart(2, '0');

export function aISO(d: Date): string {
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

export function desdeISO(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function hoyISO(ahora: Date = new Date()): string {
  return aISO(ahora);
}

export function sumarDias(iso: string, dias: number): string {
  const d = desdeISO(iso);
  d.setDate(d.getDate() + dias);
  return aISO(d);
}

/** Índice del día con lunes = 0 … domingo = 6. */
export function indiceSemana(iso: string): number {
  return (desdeISO(iso).getDay() + 6) % 7;
}

export function inicioSemana(iso: string): string {
  return sumarDias(iso, -indiceSemana(iso));
}

/** Los 7 días (lunes a domingo) de la semana que contiene `iso`. */
export function diasDeLaSemana(iso: string): string[] {
  const lunes = inicioSemana(iso);
  return Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
}

/** "Lunes 30 de noviembre". */
export function fechaLarga(iso: string): string {
  const d = desdeISO(iso);
  const dia = DIAS[d.getDay()] ?? '';
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

/** "30 nov". */
export function fechaCorta(iso: string): string {
  const d = desdeISO(iso);
  return `${d.getDate()} ${(MESES[d.getMonth()] ?? '').slice(0, 3)}`;
}

export function diaDelMes(iso: string): number {
  return desdeISO(iso).getDate();
}
