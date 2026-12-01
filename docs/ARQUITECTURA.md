# Arquitectura — Nutrición y Entrenamiento

## Restricción que manda

Mientras haya menos de 10 clientes: todo en capa gratuita. El único pago
permitido es Render, solo para mantener encendido el backend.

## Diagrama

```
 ┌──────────────┐     ┌──────────────┐
 │ Web (Vite)   │     │ Móvil (Expo) │      dibujan
 └──────┬───────┘     └──────┬───────┘
        └────────┬───────────┘
          @nutri/datos  ── controladores de pantalla (useHoy, useComidas…)
          @nutri/core   ── cálculo, rutinas, reglas del asistente, tokens
                 │
     ┌───────────┴────────────┐
     ▼                        ▼
 Supabase (Free)          API en Render (Starter, pago)
 Auth + Postgres + RLS     POST /asistente/mensaje
 (Storage: reservado       valida JWT de Supabase, límite diario,
  para fotos de progreso)  reglas → LLM opcional
```

- **Datos**: los clientes hablan directo con Supabase con la anon key. RLS
  `user_id = auth.uid()` en las 8 tablas: nadie ve filas ajenas aunque el
  código olvide un filtro. La API no usa `service_role`.
- **Asistente**: el resumen semanal lo calcula el cliente con `@nutri/core`
  (gratis, sin red). La API existe para (a) guardar la clave del LLM fuera del
  cliente y (b) tener un lugar para trabajo de servidor futuro (reportes
  programados). Sin LLM, la API responde con las mismas reglas.
- **Código compartido**: toda la lógica de pantalla está en
  `@nutri/datos/pantallas.ts`. Web y móvil solo dibujan. Una corrección de
  negocio se hace una vez y la prueban los tests de `datos` y `web`.
- **Modo demo**: sin variables de entorno, ambos clientes usan un repositorio
  local (localStorage / AsyncStorage) con datos de ejemplo.

## Secciones agregadas (y por qué)

| Sección | Dónde | Motivo |
|---|---|---|
| **Progreso del peso** (historial + tendencia semanal) | Mi objetivo | El plan depende del peso; sin historial no se ve si el déficit funciona. El asistente lo usa para "¿por qué no bajo?". Se guarda un registro al cambiar el peso. |
| **Recuperación** (sueño, pasos, energía) | Hoy | Dos de las 3 mejoras diarias hablan de sueño y carga; sin datos serían genéricas. Son 3 toques al día. |
| **Historial de sesiones** | Entrenar | "Entrenamientos realizados" era un requisito; el historial muestra series hechas por sesión. Base para marcas personales. |

Ninguna agrega pestañas: la navegación de 5 pestañas del canvas se mantiene.

Segunda tanda (también sin pestañas nuevas, como subpantallas):

| Sección | Dónde | Motivo |
|---|---|---|
| **Medidas y fotos** | Mi objetivo → Progreso | La cintura cambia antes que el peso. Fotos en bucket **privado** de Supabase Storage, carpeta por usuario, URLs firmadas de 1 h. |
| **Plan de comidas + lista de compras** | Comidas → Plan | Plan de 7 días armado con recetas base y porciones de ¾ a 2 para acercarse a la meta de kcal y proteína; la lista suma ingredientes de la semana. |
| **Marcas personales** | Entrenar | Carga por ejercicio; marca = mejor carga con al menos una serie hecha. |
| **Cuenta** | Mi objetivo → Cuenta | Exportar datos (derecho de acceso) y borrar la cuenta desde la app (exigido por App Store y Google Play). El borrado usa `borrar_mi_cuenta()` (security definer), sin `service_role`. |

Tercera tanda — funciones que otras apps cobran, gratis en Nutri:

| Sección | Dónde | Motivo |
|---|---|---|
| **Plan adaptativo** (gasto real + revisión semanal) | Mi objetivo → "Tu gasto real"; aviso en Hoy | La fórmula Mifflin-St Jeor tiene error individual de ±10 % o más. Con 21 días de comidas y la tendencia del peso se estima el gasto real (`packages/core/src/adaptativo.ts`) y se propone ajustar la meta una vez por semana; la persona acepta o mantiene. El ajuste se guarda en `preferencias.datos.ajuste` (jsonb, sin migración) y se aplica en todas las pantallas vía `calcularPlan(perfil, plan, ajuste)`. Límites: sin datos suficientes o con resultados implausibles no propone nada; máximo ±250 kcal por semana; el gasto usado queda entre 0,7 y 1,4 veces la fórmula; siguen el mínimo de 1.500/1.200 kcal y el déficit ≤ 25 %. |

| **Productos, código de barras y Mis alimentos** | Comidas → calculadora; Comidas → Mis alimentos | Lo que MyFitnessPal cobra (escáner) es gratis acá. Productos desde Open Food Facts vía nuestra API (la app no habla con terceros; sin datos personales). Lo incompleto o incoherente no se inventa: se completa con la etiqueta y se guarda en `alimentos_propios` (migración 5, RLS por usuario). Escáner con `expo-camera`: lee el código en el teléfono y no guarda imágenes. |
| **Preparación de hoy** | Hoy (tarjeta) y Entrenar (aviso si conviene bajar) | Lo que WHOOP da con pulsera, aproximado con datos que la app ya tiene: sueño, energía y relación de carga aguda/crónica. Se recalcula al instante al registrar sueño o energía. Lo dice claramente: no mide variabilidad cardíaca. |
| **Composición corporal** | Mi objetivo → Progreso | % de grasa (Marina de EE.UU.) y masa magra con el peso más cercano. Agrega la medida de cuello (migración 6, `medidas.cuello_cm`); el cliente solo la envía si tiene valor, para que guardar medidas funcione aunque la migración aún no esté aplicada. |
| **Health Connect (Android)** | Mi objetivo → Cuenta; sincronización diaria al abrir Hoy | Datos de relojes, pulseras y básculas sin que la app se conecte a cada marca. Solo lectura de 5 tipos (peso, grasa, pasos, sueño, VFC). Reglas de importación en `packages/datos/src/salud.ts` (no pisa lo manual, filtra rangos); lector nativo en `mobile/src/healthConnect.ts` (`react-native-health-connect`, que trae su propio plugin de Expo; minSdk 26). Migración 7: `recuperacion.hrv_ms`, `medidas.grasa_bascula_pct` (se envían solo si tienen valor). iPhone (HealthKit) queda pendiente: requiere compilar en Mac. |
| **Repetir lo de ayer** | Comidas, en cada momento vacío | Registrar lo mismo que ayer en un toque, la queja más común de los registros manuales. |

## Sistema de diseño

Tokens en `packages/core/src/tema.ts` (web los vuelca a variables CSS).
Contrastes medidos con la fórmula WCAG 2.1:

| Token | Uso | Contraste |
|---|---|---|
| `entreno` `#B83D0B` | acento de entreno | 5,7:1 (4,7:1 sobre su tinte) |
| `nutricion` `#1A6E45` | acento de nutrición | 6,3:1 (5,3:1 sobre su tinte) |
| `tintaSuave` `#5E636B` | texto secundario | ≥ 4,8:1 en todos los fondos |

Tipografía: Archivo (variable, eje de ancho) en web; en móvil, Archivo Narrow
(títulos y cifras grandes, cargada con expo-font) y la fuente del sistema para
el texto corrido. Todos los controles miden ≥ 44 px (verificado a 390 px en web).

## Costos esperados (< 10 clientes)

| Servicio | Plan | Costo |
|---|---|---|
| Render — API | Starter (siempre encendida) | **~US$7/mes** (único pago; confirma en render.com/pricing) |
| Render — web estática | Free | US$0 |
| Supabase | Free (500 MB DB, 1 GB de archivos, 50.000 usuarios activos/mes) | US$0 |
| Expo — builds locales | — | US$0 |
| Asistente por reglas | — | US$0 |
| **Total** | | **~US$7/mes** |

Fuera de ese total y **solo si se decide**:

- **LLM para preguntas abiertas** (Claude API): se cobra por token; no tiene
  capa gratuita. Está apagado. Con el límite de 20 preguntas abiertas por
  usuario al día, el gasto máximo queda acotado, pero no es cero.
- **Publicar en tiendas**: Google Play US$25 una vez; Apple US$99/año.

Riesgo del plan Free de Supabase: los proyectos sin actividad por 7 días se
pausan. Con uso diario no pasa; si pasa, se reactiva desde el panel.
