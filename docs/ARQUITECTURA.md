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

**No agregadas todavía**: medidas y fotos (requieren Storage y una decisión
de privacidad), plan de comidas semanal y lista de compras, marcas personales
(PR). Ver pendientes.

## Sistema de diseño

Tokens en `packages/core/src/tema.ts` (web los vuelca a variables CSS).
Contrastes medidos con la fórmula WCAG 2.1:

| Token | Uso | Contraste |
|---|---|---|
| `entreno` `#B83D0B` | acento de entreno | 5,7:1 (4,7:1 sobre su tinte) |
| `nutricion` `#1A6E45` | acento de nutrición | 6,3:1 (5,3:1 sobre su tinte) |
| `tintaSuave` `#5E636B` | texto secundario | ≥ 4,8:1 en todos los fondos |

Tipografía: Archivo (variable, eje de ancho) en web; en móvil, fuente del
sistema con los mismos pesos y tamaños (pendiente: cargar Archivo con
expo-font). Todos los controles miden ≥ 44 px (verificado a 390 px en web).

## Costos esperados (< 10 clientes)

| Servicio | Plan | Costo |
|---|---|---|
| Render — API | Starter (siempre encendida) | **~US$7/mes** (único pago; confirma en render.com/pricing) |
| Render — web estática | Free | US$0 |
| Supabase | Free (500 MB DB, 50.000 usuarios activos/mes) | US$0 |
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
