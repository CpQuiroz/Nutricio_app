// Política de privacidad (borrador). Compartida por web y móvil.
// Antes de publicar en tiendas: completa los [CORCHETES] y haz que la revise
// alguien con conocimiento legal (Ley 19.628 / Ley 21.719 en Chile).

export const POLITICA_PRIVACIDAD = {
  fecha: '1 de diciembre de 2026',
  secciones: [
    {
      titulo: 'Quién es responsable',
      parrafos: ['[NOMBRE DEL RESPONSABLE], [PAÍS]. Contacto para temas de privacidad: [CORREO DE CONTACTO].'],
    },
    {
      titulo: 'Qué datos guardamos',
      parrafos: [
        'Correo y contraseña (la contraseña se guarda cifrada por nuestro proveedor de autenticación).',
        'Datos que registras: peso, altura, edad, sexo, objetivo, días de entrenamiento, comidas, agua, sesiones y cargas, sueño, pasos, energía, medidas corporales, fotos de progreso y mensajes con el asistente.',
        'Varios de estos datos son de salud. Los usamos solo para calcular tu plan y darte recomendaciones dentro de la app.',
      ],
    },
    {
      titulo: 'Para qué los usamos',
      parrafos: [
        'Para mostrarte tu plan, tu progreso, tus 3 mejoras diarias y responder tus consultas. No vendemos tus datos ni los usamos para publicidad.',
        'El asistente funciona con reglas dentro de la app. Si en el futuro activamos un modelo de IA externo para preguntas abiertas, te lo avisaremos aquí antes de hacerlo.',
      ],
    },
    {
      titulo: 'Dónde se guardan',
      parrafos: [
        'En Supabase (base de datos y archivos) y en Render (servidor del asistente). Cada fila de datos y cada foto está protegida para que solo tu cuenta pueda leerla. Las fotos se guardan en un espacio privado y se muestran con enlaces temporales.',
        'Cuando buscas un producto envasado o escaneas un código de barras, nuestro servidor consulta la base pública Open Food Facts solo con el código o el texto que buscaste, sin tu nombre, correo ni otros datos tuyos. El escáner lee el código en tu teléfono y no guarda imágenes.',
        'Si conectas Health Connect (Android), la app solo LEE tu peso, % de grasa, pasos, sueño y variabilidad cardíaca de los últimos 30 días para mostrártelos y calcular tu preparación. No escribe en Health Connect ni comparte esos datos con terceros. Puedes desconectarlo en Cuenta o en los ajustes de Health Connect; lo ya importado puedes borrarlo borrando tu cuenta.',
      ],
    },
    {
      titulo: 'Tus derechos',
      parrafos: [
        'Puedes descargar todos tus datos y borrar tu cuenta en cualquier momento desde Mi objetivo → Cuenta. Al borrar la cuenta eliminamos tus registros y fotos.',
        'Para rectificar datos, edítalos en la app o escríbenos a [CORREO DE CONTACTO].',
      ],
    },
    {
      titulo: 'No es consejo médico',
      parrafos: [
        'La app entrega orientación general de nutrición y entrenamiento. No reemplaza a un profesional de la salud. Si tienes una enfermedad, una lesión, estás embarazada o tienes menos de 18 años, define tu plan con un profesional.',
      ],
    },
  ],
} as const;
