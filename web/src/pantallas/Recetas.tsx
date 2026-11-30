import { ChevronLeft, Clock } from 'lucide-react';
import { formatearNumero, type Etiqueta, type Momento } from '@nutri/core';
import { useRecetas } from '@nutri/datos';
import { Cargando, ErrorCarga } from '../componentes/comunes';
import { SubCabecera } from '../componentes/SubCabecera';

const MOMENTOS: { id: Momento | null; nombre: string }[] = [
  { id: null, nombre: 'Todas' }, { id: 'desayuno', nombre: 'Desayuno' }, { id: 'almuerzo', nombre: 'Almuerzo' }, { id: 'cena', nombre: 'Cena' }, { id: 'snack', nombre: 'Snack' },
];
const ETIQUETA: Partial<Record<Etiqueta, string>> = { vegana: 'Vegana', vegetariana: 'Vegetariana', pescado: 'Pescado', mariscos: 'Mariscos', lactosa: 'Con lactosa', gluten: 'Con gluten', huevo: 'Con huevo', frutos_secos: 'Con frutos secos' };
const texEtiquetas = (e: Etiqueta[]) => e.filter((x) => !(x === 'vegetariana' && e.includes('vegana'))).map((x) => ETIQUETA[x]).join(' · ');

export function Recetas() {
  const r = useRecetas();
  const a = r.abierta;

  if (a) {
    return (
      <div className="pantalla">
        <button type="button" className="enlace" style={{ background: 'none', border: 'none', padding: 0, textDecoration: 'none', gap: 2, marginLeft: -6 }} onClick={() => r.abrir(null)}>
          <ChevronLeft size={20} aria-hidden />Recetas
        </button>
        <header>
          <p className="meta">{a.minutos} min · {formatearNumero(a.kcal)} kcal · {a.proteinaG} g proteína</p>
          <h1 className="titulo" tabIndex={-1} ref={(el) => el?.focus()}>{a.nombre}</h1>
          {a.etiquetas.length > 0 && <p className="chico suave">{texEtiquetas(a.etiquetas)}</p>}
        </header>
        <section className="seccion">
          <h2 className="seccion-titulo">Ingredientes (1 porción)</h2>
          <ul className="lista" style={{ listStyle: 'none', margin: 0 }}>
            {a.ingredientes.map((i) => (
              <li key={i.clave} className="fila" style={{ minHeight: 48 }}>
                <span>{i.nombre}</span>
                <span className="fuerte chico">{i.unidad === 'un' ? `${formatearNumero(i.cantidad, i.cantidad % 1 ? 2 : 0)}` : `${i.cantidad} ${i.unidad}`}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="seccion">
          <h2 className="seccion-titulo">Preparación</h2>
          <ol className="tarjeta" style={{ margin: 0, paddingLeft: 36, gap: 8 }}>
            {a.pasos.map((p) => <li key={p}>{p}</li>)}
          </ol>
        </section>
        <section className="tarjeta" aria-label="Macros por porción">
          <div className="seccion-cab chico"><span>Proteína</span><span className="fuerte">{a.proteinaG} g</span></div>
          <div className="seccion-cab chico"><span>Carbohidratos</span><span className="fuerte">{a.carbosG} g</span></div>
          <div className="seccion-cab chico"><span>Grasas</span><span className="fuerte">{a.grasasG} g</span></div>
        </section>
      </div>
    );
  }

  return (
    <div className="pantalla">
      <SubCabecera volver="comidas" nombreVolver="Comidas" titulo="Recetas" meta={`${r.lista.length} de ${r.total} recetas`} />
      {r.estado === 'cargando' && <Cargando texto="Cargando recetas…" />}
      {r.estado === 'error' && <ErrorCarga mensaje={r.error ?? ''} alReintentar={r.recargar} />}
      {r.estado === 'listo' && (
        <>
          <div className="campo">
            <label htmlFor="buscar-receta">Buscar por nombre o ingrediente</label>
            <input id="buscar-receta" type="search" value={r.texto} onChange={(e) => r.setTexto(e.target.value)} placeholder="Ej.: lentejas, pollo, avena" />
          </div>
          <div role="group" aria-label="Momento del día" className="chips">
            {MOMENTOS.map((m) => <button key={m.nombre} type="button" className="chip" aria-pressed={r.momento === m.id} onClick={() => r.setMomento(m.id)}>{m.nombre}</button>)}
          </div>
          <div role="group" aria-label="Filtros" className="chips">
            {r.tienePreferencias && <button type="button" className="chip entreno" aria-pressed={r.soloCompatibles} onClick={() => r.setSoloCompatibles(!r.soloCompatibles)}>Solo para mi dieta</button>}
            <button type="button" className="chip entreno" aria-pressed={r.soloRapidas} onClick={() => r.setSoloRapidas(!r.soloRapidas)}>15 min o menos</button>
          </div>
          {r.lista.length === 0 ? (
            <p className="vacio-punteado">No hay recetas con esos filtros. Prueba quitando alguno.</p>
          ) : (
            <div className="lista" style={{ padding: 0 }}>
              {r.lista.map((x) => (
                <button key={x.id} type="button" className="mejora" onClick={() => r.abrir(x.id)} style={{ alignItems: 'center' }}>
                  <span className="fila-texto" style={{ flex: 1 }}>
                    <span className="fuerte">{x.nombre}</span>
                    <span className="chico suave">{formatearNumero(x.kcal)} kcal · {x.proteinaG} g proteína{x.etiquetas.length ? ` · ${texEtiquetas(x.etiquetas)}` : ''}</span>
                  </span>
                  <span className="chico suave" style={{ display: 'inline-flex', gap: 4, alignItems: 'center', flex: 'none' }}><Clock size={14} aria-hidden />{x.minutos} min</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
