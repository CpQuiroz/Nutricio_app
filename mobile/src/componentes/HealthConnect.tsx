import { useState } from 'react';
import { View } from 'react-native';
import { fechaCorta } from '@nutri/core';
import { useHealthConnect } from '../healthConnect';
import { Boton, Confirmar, Enlace, s, T } from '../ui';

/** Conectar relojes, pulseras y básculas vía Health Connect (solo lectura). */
export function TarjetaHealthConnect() {
  const hc = useHealthConnect();
  const [confirmar, setConfirmar] = useState(false);
  if (hc.estado === 'cargando' || hc.estado === 'no_android') return null;
  return (
    <View style={s.tarjeta}>
      <T estilo={s.seccionTitulo} accessibilityRole="header">Relojes, pulseras y básculas</T>
      <T estilo={s.chico}>
        Con Health Connect de Android, la app puede LEER tu peso, % de grasa de tu báscula, pasos, sueño y variabilidad cardíaca de
        tu reloj o pulsera (Samsung, Garmin, Fitbit, Withings, WHOOP y otros que escriben en Health Connect). No escribimos nada ni
        lo compartimos con terceros. Lo que anotaste a mano no se reemplaza.
      </T>
      {hc.estado === 'no_instalado' && (
        <>
          <T estilo={s.chico}>Health Connect no está disponible en este teléfono. En Android 13 o anterior, instálalo desde Google Play y vuelve aquí.</T>
          <Boton texto="Revisar de nuevo" variante="neutro" alPresionar={() => void hc.revisar()} />
        </>
      )}
      {hc.estado === 'desconectado' && <Boton texto="Conectar Health Connect" variante="nutricion" alPresionar={() => void hc.conectar()} />}
      {hc.estado === 'conectado' && (
        <>
          <T estilo={s.chico}>Conectado. {hc.ultima ? `Última sincronización: ${fechaCorta(hc.ultima)}.` : ''} Se sincroniza sola una vez al día al abrir Hoy.</T>
          <Boton texto={hc.ocupado ? 'Sincronizando…' : 'Sincronizar ahora'} variante="bordeNutricion" desactivado={hc.ocupado} alPresionar={() => void hc.sincronizar()} />
          {hc.resumen && (
            <T accessibilityLiveRegion="polite" estilo={s.ok}>
              {hc.resumen.pesos + hc.resumen.diasRecuperacion + hc.resumen.mediciones === 0
                ? 'Todo al día: no había datos nuevos.'
                : `Importado: ${hc.resumen.pesos} pesos, ${hc.resumen.diasRecuperacion} días de sueño/pasos/VFC y ${hc.resumen.mediciones} mediciones de grasa.`}
            </T>
          )}
          <Enlace texto="Elegir qué datos compartir (ajustes de Health Connect)" alPresionar={hc.abrirAjustes} />
          {confirmar
            ? <Confirmar pregunta="¿Desconectar Health Connect? Lo ya importado se mantiene." alCancelar={() => setConfirmar(false)} alConfirmar={() => { setConfirmar(false); void hc.desconectar(); }} />
            : <Enlace texto="Desconectar" alPresionar={() => setConfirmar(true)} />}
        </>
      )}
      {hc.error && <T accessibilityLiveRegion="polite" estilo={s.error}>{hc.error}</T>}
    </View>
  );
}
