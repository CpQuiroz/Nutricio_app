import { useState } from 'react';
import { View } from 'react-native';
import { X } from 'lucide-react-native';
import { BORRADOR_ALIMENTO_VACIO, formatearNumero } from '@nutri/core';
import { useBuscadorAlimentos } from '@nutri/datos';
import { FormAlimento } from '../componentes/FormAlimento';
import { AvisoAccion, Boton, BotonIcono, Cargando, color as c, Confirmar, ErrorCarga, s, SubCabecera, T } from '../ui';

/** Mis alimentos: los que creaste o escaneaste. */
export function MisAlimentos() {
  const b = useBuscadorAlimentos();
  const [nuevo, setNuevo] = useState(false);
  const [borrando, setBorrando] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  return (
    <View style={s.pantalla}>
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
          ) : <Boton texto="Agregar un alimento" variante="nutricion" ancho alPresionar={() => { setOk(null); setNuevo(true); }} />}
          {ok && <T accessibilityLiveRegion="polite" estilo={s.ok}>{ok}</T>}
          {b.propios.length === 0 ? (
            <View style={s.vacioPunteado}><T estilo={[s.chico, s.suave]}>Aún no tienes alimentos propios. Agrega los que comes seguido o escanéalos desde la calculadora de Comidas.</T></View>
          ) : (
            <View style={s.lista}>
              {b.propios.map((a, i) => (
                <View key={a.id} style={[s.fila, { minHeight: 60 }, i === 0 && s.sinBorde]}>
                  {borrando === a.id ? (
                    <Confirmar pregunta={`¿Quitar ${a.nombre}?`} alCancelar={() => setBorrando(null)} alConfirmar={() => { setBorrando(null); b.borrarPropio(a.id); }} />
                  ) : (
                    <>
                      <View style={{ flex: 1 }}>
                        <T>{a.nombre}{a.marca ? ` · ${a.marca}` : ''}</T>
                        <T estilo={[s.chico, s.suave]}>{formatearNumero(a.kcal)} kcal · P {formatearNumero(a.proteinaG, 1)} · C {formatearNumero(a.carbosG, 1)} · G {formatearNumero(a.grasasG, 1)} por 100 g{a.porcionG ? ` · ${a.porcionNombre} = ${a.porcionG} g` : ''}</T>
                      </View>
                      <BotonIcono etiqueta={`Quitar ${a.nombre}`} sinBorde alPresionar={() => setBorrando(a.id)}><X size={18} color={c.tintaSuave} /></BotonIcono>
                    </>
                  )}
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}
