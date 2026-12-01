import { useState } from 'react';
import { TextInput, View } from 'react-native';
import type { BorradorAlimento, ErroresAlimento } from '@nutri/core';
import { Boton, color as c, s, T } from '../ui';

const CAMPOS: { k: keyof BorradorAlimento; etiqueta: string; teclado: 'default' | 'number-pad' | 'decimal-pad' }[] = [
  { k: 'nombre', etiqueta: 'Nombre', teclado: 'default' },
  { k: 'marca', etiqueta: 'Marca (opcional)', teclado: 'default' },
  { k: 'codigo', etiqueta: 'Código de barras (opcional)', teclado: 'number-pad' },
  { k: 'kcal', etiqueta: 'Calorías por 100 g', teclado: 'decimal-pad' },
  { k: 'proteinaG', etiqueta: 'Proteína por 100 g', teclado: 'decimal-pad' },
  { k: 'carbosG', etiqueta: 'Carbohidratos por 100 g', teclado: 'decimal-pad' },
  { k: 'grasasG', etiqueta: 'Grasas por 100 g', teclado: 'decimal-pad' },
  { k: 'porcionNombre', etiqueta: 'Porción (opcional)', teclado: 'default' },
  { k: 'porcionG', etiqueta: 'Gramos de la porción', teclado: 'decimal-pad' },
];

/** Formulario de "Mis alimentos" (valores por 100 g, como la etiqueta nutricional). */
export function FormAlimento({ inicial, textoGuardar = 'Guardar en mis alimentos', ocupado, alGuardar, alCancelar, aviso }: {
  inicial: BorradorAlimento; textoGuardar?: string; ocupado: boolean; alGuardar: (b: BorradorAlimento) => Promise<ErroresAlimento>; alCancelar: () => void; aviso?: string;
}) {
  const [b, setB] = useState(inicial);
  const [errores, setErrores] = useState<ErroresAlimento>({});
  return (
    <View accessibilityLabel="Datos del alimento" style={{ gap: 8, padding: 12, borderRadius: 12, backgroundColor: c.fondo }}>
      {aviso ? <T estilo={s.chico}>{aviso}</T> : null}
      <T estilo={s.meta}>Copia los valores "por 100 g" de la tabla nutricional del envase.</T>
      {CAMPOS.map((f) => {
        const err = errores[f.k];
        return (
          <View key={f.k} style={{ gap: 4 }}>
            <T estilo={s.etiqueta}>{f.etiqueta}</T>
            <TextInput accessibilityLabel={f.etiqueta} keyboardType={f.teclado} value={b[f.k]} maxLength={f.k === 'nombre' ? 80 : 40}
              onChangeText={(t) => { setB({ ...b, [f.k]: t }); if (err) setErrores({ ...errores, [f.k]: undefined }); }}
              style={[s.input, err ? { borderColor: c.error } : null]} />
            {err ? <T estilo={s.error}>{err}</T> : null}
          </View>
        );
      })}
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Boton texto={textoGuardar} chico variante="nutricion" desactivado={ocupado} alPresionar={async () => setErrores(await alGuardar(b))} />
        <Boton texto="Cancelar" chico variante="neutro" alPresionar={alCancelar} />
      </View>
    </View>
  );
}
