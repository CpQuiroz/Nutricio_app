import { NOMBRE_AREA, type AreaConsejo } from '@nutri/core';
import { useConsejos } from '@nutri/datos';
import { Cargando, ErrorCarga } from '../componentes/comunes';
import { SubCabecera } from '../componentes/SubCabecera';

const COLOR: Record<AreaConsejo, string> = { alimentacion: 'var(--c-nutricion)', entreno: 'var(--c-entreno)', descanso: 'var(--c-tintaSuave)', salud: 'var(--c-tinta)' };

export function Consejos() {
  const c = useConsejos();
  const personales = c.consejos.filter((x) => x.motivo);
  const generales = c.consejos.filter((x) => !x.motivo);
  return (
    <div className="pantalla">
      <SubCabecera volver="asistente" nombreVolver="Asistente" titulo="Consejos" meta="Alimentación, salud, descanso y estado físico" />
      {c.estado === 'cargando' && <Cargando texto="Preparando tus consejos…" />}
      {c.estado === 'error' && <ErrorCarga mensaje={c.error ?? ''} alReintentar={c.recargar} />}
      {c.estado === 'listo' && (
        <>
          <section className="seccion">
            <h2 className="seccion-titulo">Para ti, según tus datos</h2>
            {personales.length === 0 ? (
              <p className="vacio-punteado">Registra comidas, sueño y entrenos unos días y aquí verás consejos según tus datos.</p>
            ) : (
              personales.map((x) => (
                <article key={x.id} className="tarjeta" style={{ gap: 6 }}>
                  <span className="etiqueta-area" style={{ color: COLOR[x.area] }}>{NOMBRE_AREA[x.area]}</span>
                  <h3 className="fuerte" style={{ margin: 0 }}>{x.titulo}</h3>
                  <p className="chico suave">{x.motivo}</p>
                  <p>{x.texto}</p>
                </article>
              ))
            )}
          </section>
          <section className="seccion">
            <h2 className="seccion-titulo">Buenas prácticas</h2>
            <div className="lista">
              {generales.map((x) => (
                <div key={x.id} className="fila" style={{ alignItems: 'flex-start', flexDirection: 'column', gap: 2 }}>
                  <span className="etiqueta-area" style={{ color: COLOR[x.area] }}>{NOMBRE_AREA[x.area]}</span>
                  <span className="fuerte">{x.titulo}</span>
                  <span className="chico">{x.texto}</span>
                </div>
              ))}
            </div>
          </section>
          <p className="meta">Orientación general, no consejo médico. Ante dudas de salud, consulta a un profesional.</p>
        </>
      )}
    </div>
  );
}
