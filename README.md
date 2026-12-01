# Nutrición y Entrenamiento

App personal para definir el cuerpo en 3 o 6 meses combinando alimentación
diaria y rutinas de CrossFit, HYROX, artes marciales o fuerza. Web responsiva
y app móvil (Expo) con la misma lógica y las mismas 5 pantallas del canvas de
diseño: **Hoy, Mi objetivo, Entrenar, Comidas y Asistente**.

> Producto independiente, con repositorio, base de datos y despliegue propios.

## Estructura

| Carpeta | Qué es |
|---|---|
| `packages/core` | Lógica pura: cálculo nutricional, rutinas, motor de reglas del asistente, tokens de diseño. Con tests. |
| `packages/datos` | Repositorio (Supabase o modo demo local), cliente del asistente y **controladores de pantalla** compartidos por web y móvil. Con tests. |
| `backend` | Express para Render: valida la sesión y responde al asistente. Con tests. |
| `web` | Vite + React. Con tests. |
| `mobile` | Expo SDK 57 / React Native 0.86. |
| `supabase/migrations` | Esquema SQL con RLS por usuario. |
| `docs/ARQUITECTURA.md` | Decisiones, secciones agregadas, costos. |

## Requisitos

- Node 22 o superior y npm 10.
- Para móvil: Android Studio (emulador o teléfono por USB) o Xcode. Builds solo locales.

## Probar en 2 minutos (modo demo, sin cuentas)

```bash
npm install
```

```bash
npm run dev:web
```

Abre http://localhost:5173. Sin variables de entorno la app usa **modo
demo**: datos de ejemplo guardados en el navegador y asistente por reglas. Lo
mismo en móvil:

```bash
npm run dev:mobile
```

## Configurar con Supabase (datos en la nube)

1. Crea un proyecto **nuevo** en https://supabase.com (plan Free). No uses los proyectos de Bitácora.
2. En *SQL Editor*, ejecuta en orden las siete migraciones de `supabase/migrations/`
   (o con la CLI: `supabase link` y `supabase db push`). La segunda crea el
   bucket privado `fotos-progreso` y la función `borrar_mi_cuenta()`.
3. En *Authentication → Providers*, deja activo **Email**. Si quieres entrar
   sin confirmar el correo mientras pruebas, desactiva *Confirm email*.
4. En *Authentication → URL Configuration*, pon la URL de la web como *Site URL*
   y agrégala en *Redirect URLs* (la usa "Olvidé mi contraseña").
5. Copia *Project URL* y *anon public key* (*Project Settings → API*) a:
   - `web/.env.local` (ver `web/.env.example`)
   - `mobile/.env` (ver `mobile/.env.example`)
   - `backend/.env` (ver `backend/.env.example`)

La anon key es pública por diseño; la seguridad la da RLS (cada fila solo la
ve su dueño). **Nunca** uses la `service_role` key en web, móvil ni en esta API.

## Productos envasados (Open Food Facts)

La API (`backend/src/catalogo.ts`) consulta [Open Food Facts](https://openfoodfacts.org) (gratis, licencia ODbL) en
nombre de la app: `GET /alimentos/codigo/:codigo` y `GET /alimentos/buscar?q=`, con sesión obligatoria, entrada
validada, caché de 24 h, límite global de 10 búsquedas por minuto (regla de Open Food Facts) y 120 consultas por
persona por hora. Solo se envía el código o el texto buscado; ningún dato personal. La app cita la fuente.

## API del asistente (Render)

```bash
npm run dev:backend
```

Por defecto responde con el **motor de reglas** (gratis): 3 mejoras del día,
reporte semanal, preguntas rápidas y respuestas por palabras clave. Las
preguntas de salud (síntomas, lesiones, déficit extremo) se responden siempre
con un aviso para consultar a un profesional y nunca se mandan a un LLM.

Para preguntas abiertas con IA, `ASISTENTE_LLM=anthropic` + `ANTHROPIC_API_KEY`
(como secreto en Render). **Tiene costo por uso**: ver `docs/ARQUITECTURA.md` §Costos.
Si la web o la app no tienen `*_API_URL`, el asistente corre por reglas dentro
del propio cliente.

### Despliegue

`render.yaml` define dos servicios:

- `nutri-api`: Node, plan **Starter** (el único pago: mantiene la API siempre encendida).
- `nutri-web`: sitio estático, **gratis**.

En Render: *New → Blueprint* y elige este repositorio. Completa las variables marcadas `sync: false`.
En `ORIGENES_PERMITIDOS` pon la URL de `nutri-web`.

## Móvil

```bash
cd mobile && npx expo run:android
```

Build local (sin EAS). Antes de cada build sube `version` y
`android.versionCode` en `mobile/app.json`.

## Lineamientos de seguridad para agentes de IA

`docs/seguridad/LINEAMIENTOS.md` es el prompt obligatorio para Claude, Antigravity y cualquier agente: estándares (OWASP, ASVS, MASVS, NIST SSDF, SLSA, Ley 21.719…), reglas de código y checklist de cierre. Claude lo lee vía `CLAUDE.md`; Antigravity vía `.agent/rules/seguridad.md` y `GEMINI.md`; otros agentes vía `AGENTS.md`. Esas copias se regeneran con `npm run lineamientos` y `npm run verificar` falla si quedan desactualizadas.

## Seguridad de dependencias

Regla del proyecto: **cero vulnerabilidades** (ninguna severidad). `npm run auditar` falla si `npm audit` encuentra alguna; corre en CI en cada cambio y cada lunes. Si una librería transitiva no tiene arreglo, se fuerza la versión segura con `overrides` en `package.json` (hoy: `minimatch` dentro de `@expo/fingerprint`; tras cambiarlos corre `npm install && npm dedupe` y confirma `npm ls` sin faltantes).

## Verificar

```bash
npm run verificar
```

Corre typecheck de todos los paquetes y los tests (core 126, datos 38, backend 20,
web 38). El mismo chequeo corre en GitHub Actions (`.github/workflows/verificar.yml`). Para revisar que Metro compila la app móvil:

```bash
cd mobile && npx expo export --platform android
```

## Qué incluye

- **Hoy**: marcador de calorías y entreno, macros, estado de la sesión, recuperación (sueño, pasos, energía) y 3 mejoras diarias.
- **Mi objetivo**: datos, plazo, ritmo, deporte y días; plan calculado al instante; historial de peso. **Tu gasto real** (plan adaptativo): estima cuánto gastas de verdad con tus comidas y la tendencia de tu peso, y una vez por semana propone ajustar la meta. Subpantallas **Progreso** (medidas y fotos privadas) y **Cuenta** (exportar datos, borrar cuenta, cerrar sesión, privacidad).
- **Entrenar**: semana, sesión del día por deporte, series, carga por ejercicio, **marcas personales** e historial.
- **Comidas**: registro por momento con alimentos frecuentes, agua y proteína. Subpantalla **Plan de comidas** semanal ajustado a tu meta, con **lista de compras**.
- **Asistente**: reporte semanal, mejoras, preguntas rápidas y abiertas; nunca da consejo médico. Subpantalla **Consejos** personalizados de alimentación, salud, descanso y estado físico.
- **Cuestionario** (5 pasos): con tus datos, objetivo, deporte, nivel, equipamiento, lesiones, dieta, restricciones y hábitos recomienda uno de **6 planes de alimentación** (flexible, equilibrado, alto en proteína, bajo en carbohidratos, vegetariano, ayuno 16:8) y un **programa de entrenamiento** (7 plantillas), explicando por qué.
- **Recetas**: 32 recetas con ingredientes, pasos y filtros por dieta y alérgenos; el plan semanal usa solo las compatibles.
- **Calculadora de calorías**: 75 alimentos base, **Mis alimentos** y **productos envasados** de Open Food Facts (búsqueda por nombre o por **código de barras**, con escáner de cámara en el celular), por gramos o porciones. Si un producto no tiene datos completos, se completa con la etiqueta y queda guardado.
- **Preparación de hoy** (0–100): con tu sueño, tu energía y tu carga de entreno de 4 semanas te dice si entrenar normal, más suave o hacer descanso activo; también avisa en Entrenar. Es una aproximación sin pulsera (no mide variabilidad cardíaca).
- **Relojes, pulseras y básculas (Health Connect, Android)**: en Cuenta, conecta para LEER peso, % de grasa de báscula, pasos, sueño y variabilidad cardíaca (VFC) de los últimos 30 días; se sincroniza sola una vez al día. No pisa lo anotado a mano. La VFC se suma a la preparación de hoy comparándola con tu base de 28 días.
- **Composición corporal**: % de grasa estimado (método de la Marina de EE.UU.: cintura, cuello, altura y, en mujeres, cadera), masa magra y sus gráficos en Progreso, con su margen de error.
- **Repetir lo de ayer**: copia con un toque el desayuno, almuerzo, cena o snack del día anterior.
- **Videos**: cada ejercicio abre la búsqueda de su técnica en YouTube (o un video elegido si se define `video` en la plantilla).
- **Evolución**: gráficos de peso, cintura, calorías, proteína, entrenos por semana y sueño, con tabla equivalente.
- Ingreso con correo, recuperar contraseña, web instalable (PWA), íconos y splash de la app móvil.

Pasos para publicar y estado del despliegue: `docs/LANZAMIENTO.md`.

### Prueba de humo contra producción

Ejercita ingreso, todas las tablas, Storage privado, el asistente en Render y el
borrado de cuenta, con el mismo código de la app. Usa una cuenta de prueba:

```bash
cd backend && SUPABASE_URL=... SUPABASE_ANON_KEY=... API_URL=https://nutri-api-trtc.onrender.com E2E_CORREO=... E2E_CLAVE=... E2E_BORRAR_CUENTA=1 npm run humo
```

## Cálculo nutricional

- **Tasa metabólica basal** (Mifflin-St Jeor): `10·peso + 6,25·altura − 5·edad + 5` (hombres) o `− 161` (mujeres).
- **Gasto**: TMB × (1,2 + 0,075 × días de entreno por semana).
- **Déficit** según ritmo: suave 300, moderado 450, agresivo 700 kcal; nunca más del 25 % del gasto.
- **Mínimo seguro**: 1.500 kcal hombres, 1.200 mujeres. Si se activa (o se recorta el déficit) la app lo avisa y sugiere consultar a un profesional.
- **Proteína** 2 g/kg, **grasas** 0,8 g/kg, **carbohidratos** el resto.
- **Pérdida estimada**: déficit × 7 × semanas / 7.700.

### Plan adaptativo (gasto real)

- **Peso de tendencia**: media móvil exponencial (α = 0,1 por día; si hay días sin pesaje, el siguiente pesaje pesa 1 − 0,9^días).
- **Gasto real** = ingesta promedio − (cambio de la tendencia × 7.700) / días, con los últimos 21 días (sin contar hoy).
- **Requisitos**: al menos 10 días con comidas completas (≥ 900 kcal en hombres, ≥ 800 en mujeres) y 3 pesajes repartidos en 10 días o más. Si no se cumplen, o el resultado se aleja más de −35 % / +50 % de la fórmula, no se propone nada y se explica por qué.
- **Confianza**: el resultado se mezcla con la fórmula según cuántos días y pesajes hay.
- **Revisión semanal**: propone el cambio solo si es de 50 kcal o más, máximo 250 kcal por semana. La persona acepta o mantiene. El gasto usado queda entre 0,7 y 1,4 veces la fórmula y se escala si cambian el peso o los días de entreno.
- Siempre se aplican el mínimo seguro y el déficit máximo del 25 %.

Detalle y casos en `packages/core/src/adaptativo.ts` y sus tests.

### Preparación y composición corporal

- **Preparación** = sueño de anoche (53 %; 7 a 9 h = 100) y energía 1–5 (47 %), multiplicado por un factor de carga: relación entre los minutos entrenados en 7 días y el promedio semanal de 28 días (zona 0,8–1,3 = sin descuento; sobre 1,5 el riesgo de lesión sube y el puntaje queda en 60 como máximo). Alta ≥ 67, media ≥ 34. Fuentes: AASM/SRS 2015 (sueño), Gabbett 2016 (carga aguda/crónica). `packages/core/src/preparacion.ts`.
- **Variabilidad cardíaca** (si llega de un reloj): ln(RMSSD) de hoy frente a la media y desviación estándar de tus últimos 28 días (mínimo 7); dentro de −0,5 DE = 100, bajo −2 DE = 20 (Plews y cols. 2013). Con VFC, la preparación pesa sueño 40 %, energía 30 % y VFC 30 %. `packages/core/src/salud.ts`.
- **Grasa corporal** (Hodgdon y Beckett 1984), en pulgadas: hombres 86,010·log10(cintura − cuello) − 70,041·log10(altura) + 36,76; mujeres 163,205·log10(cintura + cadera − cuello) − 97,684·log10(altura) − 78,387. Margen ±4 puntos. Masa magra con el peso más cercano (±7 días). `packages/core/src/composicion.ts`.

Detalle y casos en `packages/core/src/nutricion.ts` y sus tests.
