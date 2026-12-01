import { useRef } from 'react';
import { View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Boton, color as c, s, T } from '../ui';

/**
 * Escáner de código de barras con la cámara. Solo lee el código en el teléfono:
 * no se guarda ni se envía ninguna imagen.
 */
export function Escaner({ alLeer, alCerrar }: { alLeer: (codigo: string) => void; alCerrar: () => void }) {
  const [permiso, pedirPermiso] = useCameraPermissions();
  const leido = useRef(false);

  if (!permiso) return null;
  if (!permiso.granted) {
    return (
      <View style={[s.tarjeta, { gap: 8 }]}>
        <T>Para escanear, la app necesita usar la cámara. Solo lee el código de barras; no guarda fotos.</T>
        {permiso.canAskAgain
          ? <Boton texto="Permitir la cámara" variante="nutricion" alPresionar={() => void pedirPermiso()} />
          : <T estilo={s.chico}>Activa el permiso de cámara en los ajustes del teléfono, o escribe el código a mano.</T>}
        <Boton texto="Cancelar" variante="neutro" alPresionar={alCerrar} />
      </View>
    );
  }
  return (
    <View style={{ gap: 8 }}>
      <View accessible accessibilityLabel="Cámara: apunta al código de barras del envase" style={{ height: 260, borderRadius: 14, overflow: 'hidden', backgroundColor: c.oscuro }}>
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={({ data }) => {
            const codigo = String(data).replace(/\D/g, '');
            if (leido.current || codigo.length < 8) return;
            leido.current = true;
            alLeer(codigo);
          }}
        />
      </View>
      <T estilo={s.meta}>Apunta al código de barras del envase, con buena luz.</T>
      <Boton texto="Cancelar" variante="neutro" alPresionar={alCerrar} />
    </View>
  );
}
