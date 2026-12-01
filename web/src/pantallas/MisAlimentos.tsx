import { useState } from 'react';
import { X } from 'lucide-react';
import { BORRADOR_ALIMENTO_VACIO, formatearNumero } from '@nutri/core';
import { useBuscadorAlimentos } from '@nutri/datos';
import { AvisoAccion, Cargando, ErrorCarga } from '../componentes/comunes';
import { Confirmar } from '../componentes/Confirmar';
import { FormAlimento } from '../componentes/FormAlimento';
import { SubCabecera } from '../componentes/SubCabecera';

/** Mis alimentos: los que creaste o escaneaste, para encontrarlos al tiro en la calculadora. */
export function MisAlimentos() {
  const b = useBuscadorAlimentos();
  const [nuevo, setNuevo] = useState(false);
  const [borrando, setBorrando] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  return (
    <div className="pantalla">
      <SubCabecera volver="comidas" nombreVolver="Comidas" titulo="Mis alimentos" meta="Tus alimentos y productos, por 100 g" />
      <AvisoAccion mensaje={b.errorAccion} alCerrar={b.limpiarError} />
      {b.estado === 'cargando' && <Cargando texto="Cargando tus alimentos…" />}
      {b.estado === 'error' && <ErrorCarga mensaje={b.error ?? ''} alReintentar={b.recargar} />}
      {b.estado === 'listo' && (
        <>
          {nuevo ? (
            <FormAlimento inicial={BORRADOR_ALIMENTO_VACIO} ocupado={b.ocupado} alCancelar={() => setNuevo(false)}
              alGuardar={async (br) => {
                const r = await b.guardarPropio(br);
                if (r.guardado) { setNuevo(false); setOk(`Guardaste «${r.guardado.nombre}».`); }
                return r.errores;
              }} />
          ) : (
            <button type="button" className="btn btn-nutricion btn-ancho" onClick={() => { setOk(null); setNuevo(true); }}>Agregar un alimento</button>
          )}
          {ok && <p role="status" className="ok-texto">{ok}</p>}
          {b.propios.length === 0 ? (
            <p className="vacio-punteado">Aún no tienes alimentos propios. Agrega los que comes seguido (el pan de tu panadería, tu yogur favorito) o búscalos por código de barras en la calculadora de Comidas.</p>
          ) : (
            <div className="lista">
              {b.propios.map((a) => (
                <div key={a.id} className="fila" style={{ minHeight: 60 }}>
                  {borrando === a.id ? (
                    <Confirmar pregunta={`¿Quitar ${a.nombre}?`} alCancelar={() => setBorrando(null)} alConfirmar={() => { setBorrando(null); b.borrarPropio(a.id); }} />
                  ) : (
                    <>
                      <span className="fila-texto">
                        <span>{a.nombre}{a.marca ? <span className="chico suave"> · {a.marca}</span> : null}</span>
                        <span className="chico suave">
                          {formatearNumero(a.kcal)} kcal · P {formatearNumero(a.proteinaG, 1)} · C {formatearNumero(a.carbosG, 1)} · G {formatearNumero(a.grasasG, 1)} por 100 g
                          {a.porcionG ? ` · ${a.porcionNombre} = ${a.porcionG} g` : ''}{a.codigo ? ` · código ${a.codigo}` : ''}
                        </span>
                      </span>
                      <button type="button" className="icono-btn sin-borde" aria-label={`Quitar ${a.nombre}`} onClick={() => setBorrando(a.id)}><X size={18} aria-hidden /></button>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
