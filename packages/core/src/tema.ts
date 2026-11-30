// Tokens del sistema de diseño (canvas "App Nutrición y Entrenamiento").
// Única fuente de verdad: la web los vuelca a variables CSS y la app móvil los
// usa en StyleSheet. Contrastes verificados contra WCAG AA (ver docs/ARQUITECTURA.md).

export const color = {
  fondo: '#EFF1EE', // gris tiza
  superficie: '#FFFFFF',
  hundido: '#E3E6E1', // pistas de segmentados y barras
  separador: '#EEF0EC',
  linea: '#D9DDD8',
  lineaPunteada: '#C6CCC4',
  esqueleto: '#E3E6E1',
  tinta: '#17191C',
  tintaSuave: '#5E636B', // 4,8:1 o más sobre fondo, superficie y hundido
  anilloInactivo: '#9DA39B',
  // Entreno (naranja)
  entreno: '#B83D0B', // 5,7:1 sobre blanco; 4,7:1 sobre su tinte
  entrenoTinte: '#FBE7DC',
  entrenoSobreOscuro: '#FF9A62',
  // Nutrición (verde)
  nutricion: '#1A6E45', // 6,3:1 sobre blanco; 5,3:1 sobre su tinte
  nutricionTinte: '#E1F0E7',
  nutricionSobreOscuro: '#6FD39B',
  // Marcador oscuro
  oscuro: '#17191C',
  oscuroLinea: '#34383C',
  oscuroTexto: '#AEB3AD',
  oscuroAviso: '#FFD2BC',
  // Estados
  error: '#B42318',
  errorBorde: '#F1C0BA',
  blanco: '#FFFFFF',
} as const;

export const radio = { contenedor: 14, control: 10, segmento: 9, marcador: 20, pastilla: 999 } as const;
export const espacio = { xs: 4, s: 8, m: 12, l: 16, xl: 24 } as const;
export const tipo = {
  meta: 12,
  cuerpoChico: 14,
  cuerpo: 16,
  seccion: 20,
  subtitulo: 24,
  titulo: 32,
  marcador: 64,
} as const;
/** Alto mínimo de cualquier control tocable. */
export const TOQUE_MIN = 44;
