import { SubCabecera } from '../componentes/SubCabecera';
import { POLITICA_PRIVACIDAD } from '@nutri/core';

export function Privacidad({ volver = 'objetivo' }: { volver?: 'objetivo' | 'hoy' }) {
  return (
    <div className="pantalla">
      <SubCabecera volver={volver} nombreVolver="Volver" titulo="Privacidad" meta={`Última actualización: ${POLITICA_PRIVACIDAD.fecha}`} />
      {POLITICA_PRIVACIDAD.secciones.map((s) => (
        <section key={s.titulo} className="seccion">
          <h2 className="seccion-titulo">{s.titulo}</h2>
          {s.parrafos.map((p) => <p key={p}>{p}</p>)}
        </section>
      ))}
    </div>
  );
}
