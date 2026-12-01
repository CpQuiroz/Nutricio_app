import { useState } from 'react';
import { Share, TextInput, View } from 'react-native';
import { POLITICA_PRIVACIDAD } from '@nutri/core';
import { FRASE_BORRAR, useApp, useCuenta } from '@nutri/datos';
import { TarjetaHealthConnect } from '../componentes/HealthConnect';
import { AvisoAccion, Boton, Enlace, s, SubCabecera, T, useIr } from '../ui';

export function Cuenta({ correo, alCerrarSesion }: { correo?: string; alCerrarSesion?: () => void }) {
  const { modo } = useApp();
  const ir = useIr();
  const c = useCuenta();
  const [confirmando, setConfirmando] = useState(false);
  const [frase, setFrase] = useState('');

  const exportar = async () => {
    const json = await c.exportar();
    if (json) await Share.share({ title: 'Mis datos', message: json });
  };

  if (c.borrada) {
    return (
      <View style={s.pantalla}>
        <SubCabecera volver="objetivo" nombreVolver="Mi objetivo" titulo="Cuenta borrada" />
        <T accessibilityLiveRegion="polite">Borramos tu cuenta y todos tus datos{modo === 'demo' ? ' de este teléfono' : ''}.</T>
        {modo === 'demo' && <Boton texto="Empezar de nuevo" variante="nutricion" alPresionar={() => ir('objetivo')} />}
      </View>
    );
  }

  return (
    <View style={s.pantalla}>
      <SubCabecera volver="objetivo" nombreVolver="Mi objetivo" titulo="Cuenta" meta={modo === 'demo' ? 'Modo demo: datos solo en este teléfono' : correo} />
      <AvisoAccion mensaje={c.errorAccion} alCerrar={c.limpiarError} />
      <TarjetaHealthConnect />
      <View style={s.tarjeta}>
        <T estilo={s.seccionTitulo}>Tus datos</T>
        <T estilo={s.chico}>Exporta todo lo que registraste (perfil, peso, comidas, entrenos, medidas, conversación) en formato JSON.</T>
        <Boton texto={c.ocupado ? 'Preparando…' : 'Exportar mis datos'} desactivado={c.ocupado} alPresionar={() => void exportar()} />
      </View>
      {alCerrarSesion && (
        <View style={s.tarjeta}>
          <T estilo={s.seccionTitulo}>Sesión</T>
          <Boton texto="Cerrar sesión" alPresionar={alCerrarSesion} />
        </View>
      )}
      <View style={s.tarjeta}>
        <T estilo={s.seccionTitulo}>Borrar cuenta</T>
        <T estilo={s.chico}>Borra tu cuenta, tus registros y tus fotos. No se puede deshacer.</T>
        {!confirmando ? (
          <Boton texto="Borrar mi cuenta" variante="neutro" alPresionar={() => setConfirmando(true)} />
        ) : (
          <View style={{ gap: 8 }}>
            <T estilo={s.etiqueta}>Escribe {FRASE_BORRAR} para confirmar</T>
            <TextInput accessibilityLabel={`Escribe ${FRASE_BORRAR} para confirmar`} value={frase} onChangeText={setFrase} autoCapitalize="characters" autoCorrect={false} style={s.input} />
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Boton texto="Cancelar" variante="neutro" alPresionar={() => { setConfirmando(false); setFrase(''); }} />
              <Boton texto={c.ocupado ? 'Borrando…' : 'Borrar cuenta y datos'} variante="peligro" desactivado={frase.trim().toUpperCase() !== FRASE_BORRAR || c.ocupado} alPresionar={() => void c.borrarCuenta(frase)} />
            </View>
          </View>
        )}
      </View>
      <Enlace texto="Política de privacidad" alPresionar={() => ir('privacidad')} />
    </View>
  );
}

export function Privacidad({ volver = 'cuenta' }: { volver?: 'cuenta' | 'ingresar' }) {
  return (
    <View style={s.pantalla}>
      {volver === 'cuenta' ? <SubCabecera volver="cuenta" nombreVolver="Cuenta" titulo="Privacidad" meta={`Última actualización: ${POLITICA_PRIVACIDAD.fecha}`} /> : <T estilo={s.titulo} accessibilityRole="header">Privacidad</T>}
      {POLITICA_PRIVACIDAD.secciones.map((sec) => (
        <View key={sec.titulo} style={s.seccion}>
          <T estilo={s.seccionTitulo} accessibilityRole="header">{sec.titulo}</T>
          {sec.parrafos.map((p) => <T key={p}>{p}</T>)}
        </View>
      ))}
    </View>
  );
}
