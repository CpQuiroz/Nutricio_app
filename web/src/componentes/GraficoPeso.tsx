import { useState } from 'react';
import { fechaCorta, formatearNumero } from '@nutri/core';
import type { PuntoTendencia } from '@nutri/datos';

// Tendencia semanal del peso: una sola serie (sin leyenda; el título la
// nombra), línea de 2 px, marcadores de 8 px, tooltip al pasar el mouse o
// enfocar un punto y tabla alternativa para lectores de pantalla.

const ANCHO = 340;
const ALTO = 140;
const M = { izq: 36, der: 8, arr: 12, aba: 24 };

export function GraficoPeso({ puntos }: { puntos: PuntoTendencia[] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const [verTabla, setVerTabla] = useState(false);

  if (puntos.length < 2) {
    return <p className="vacio-punteado">Registra tu peso al menos 2 semanas para ver la tendencia.</p>;
  }
  const valores = puntos.map((p) => p.pesoKg);
  const min = Math.floor(Math.min(...valores) - 0.5);
  const max = Math.ceil(Math.max(...valores) + 0.5);
  const x = (i: number) => M.izq + (i * (ANCHO - M.izq - M.der)) / (puntos.length - 1);
  const y = (v: number) => M.arr + ((max - v) * (ALTO - M.arr - M.aba)) / (max - min || 1);
  const marcas = [min, (min + max) / 2, max];
  const primero = puntos[0]!;
  const ultimo = puntos.at(-1)!;
  const cambio = Math.round((ultimo.pesoKg - primero.pesoKg) * 10) / 10;
  const p = activo === null ? null : puntos[activo];

  return (
    <div className="seccion">
      <p className="chico suave">
        {cambio === 0 ? 'Sin cambio' : `${cambio < 0 ? 'Bajaste' : 'Subiste'} ${formatearNumero(Math.abs(cambio), 1)} kg`} en {puntos.length} semanas (promedio semanal).
      </p>
      <div className="grafico" onMouseLeave={() => setActivo(null)}>
        <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img" aria-label={`Peso promedio por semana, de ${formatearNumero(primero.pesoKg, 1)} a ${formatearNumero(ultimo.pesoKg, 1)} kg`}>
          {marcas.map((v) => (
            <g key={v}>
              <line x1={M.izq} x2={ANCHO - M.der} y1={y(v)} y2={y(v)} stroke="var(--c-separador)" strokeWidth={1} />
              <text x={M.izq - 6} y={y(v) + 4} textAnchor="end" fontSize={11} fill="var(--c-tintaSuave)">{formatearNumero(v, v % 1 ? 1 : 0)}</text>
            </g>
          ))}
          <text x={M.izq} y={ALTO - 6} fontSize={11} fill="var(--c-tintaSuave)">{fechaCorta(primero.semana)}</text>
          <text x={ANCHO - M.der} y={ALTO - 6} fontSize={11} textAnchor="end" fill="var(--c-tintaSuave)">{fechaCorta(ultimo.semana)}</text>
          {activo !== null && <line x1={x(activo)} x2={x(activo)} y1={M.arr} y2={ALTO - M.aba} stroke="var(--c-linea)" strokeWidth={1} />}
          <polyline fill="none" stroke="var(--c-tinta)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" points={puntos.map((pt, i) => `${x(i)},${y(pt.pesoKg)}`).join(' ')} />
          {puntos.map((pt, i) => (
            <g key={pt.semana}>
              <circle cx={x(i)} cy={y(pt.pesoKg)} r={4} fill="var(--c-tinta)" stroke="var(--c-superficie)" strokeWidth={2} />
              {/* Zona de toque más grande que la marca */}
              <circle
                cx={x(i)} cy={y(pt.pesoKg)} r={14} fill="transparent" tabIndex={0}
                aria-label={`Semana del ${fechaCorta(pt.semana)}: ${formatearNumero(pt.pesoKg, 1)} kg`}
                onMouseEnter={() => setActivo(i)} onFocus={() => setActivo(i)} onBlur={() => setActivo(null)}
              />
            </g>
          ))}
        </svg>
        {p && activo !== null && (
          <span className="tip" style={{ left: `${(x(activo) / ANCHO) * 100}%`, top: `${(y(p.pesoKg) / ALTO) * 100}%` }}>
            {fechaCorta(p.semana)} · {formatearNumero(p.pesoKg, 1)} kg
          </span>
        )}
      </div>
      <button type="button" className="enlace" style={{ background: 'none', border: 'none', padding: 0 }} aria-expanded={verTabla} onClick={() => setVerTabla((v) => !v)}>
        {verTabla ? 'Ocultar tabla' : 'Ver como tabla'}
      </button>
      {verTabla && (
        <table className="tabla">
          <thead><tr><th scope="col">Semana del</th><th scope="col">Peso promedio</th></tr></thead>
          <tbody>
            {puntos.map((pt) => (
              <tr key={pt.semana}><td>{fechaCorta(pt.semana)}</td><td>{formatearNumero(pt.pesoKg, 1)} kg</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
