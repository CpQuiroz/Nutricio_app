# Lanzamiento — lo que falta hacer fuera del código

El código está completo y verificado (tests, typecheck, build web, bundle
Android). Estos pasos necesitan tus cuentas o tu decisión.

## Aislamiento: mover todo fuera de EstratoTech (pendiente)

Hoy la app vive en cuentas de EstratoTech (sin tocar nada de Bitácora): carpeta `nutricion/` en una rama del repo
de Bitácora, proyecto Supabase propio en la organización "EstratoTech SpA" y 2 servicios en el workspace de Render
"bitacora-estratotech". Para dejarla 100 % independiente se necesita, de tu parte:

1. Un repositorio de GitHub propio (cuenta personal), vacío y privado, con acceso para la app de Claude.
2. Una organización de Supabase propia (plan Free).
3. Un workspace de Render propio, conectado a ese repositorio.

Con eso se hace: `git subtree split --prefix nutricion` → push al repo nuevo (con `ci/github-actions.yml` en
`.github/workflows/` y `render.yaml` sin `rootDir`), proyecto Supabase nuevo con las 3 migraciones, servicios en
Render, prueba de humo, APK con las URLs nuevas y, al final, borrar de EstratoTech el proyecto, los 2 servicios y la rama.

## Lo que ya está desplegado (30-nov-2026)

| Pieza | Dónde | Estado |
|---|---|---|
| Base de datos | Supabase, proyecto `nutricion-entrenamiento` (`bvbbvnhzeolewozcxeeq`, São Paulo, plan Free) | 2 migraciones aplicadas, RLS en 11 tablas, bucket `fotos-progreso` privado, aislamiento entre usuarios probado |
| API | Render `nutri-api` → https://nutri-api-79n4.onrender.com (Starter, Virginia) | En línea, asistente por reglas |
| Web | Render `nutri-web` → https://nutri-web-r88a.onrender.com (estático, gratis) | Ver abajo |

**Verificado el 30-nov-2026** con `npm run humo` (18/18 OK contra producción, incluidas preferencias del cuestionario: ingreso, perfil, peso, comidas con validación, agua, sesiones con cargas, recuperación, medidas, plan, foto privada con URL firmada y sin acceso público, asistente con JWT, derivación de salud, 401 sin sesión, borrado de cuenta sin restos) y en navegador (la web habla con Supabase, sin errores de JavaScript).

Ambos servicios se redespliegan solos con cada push a la rama `claude/hopeful-planck-jgjqd1`.
Si mueves la app a `main` u otro repo, cambia la rama en *Settings* de cada servicio.
URL de Supabase: `https://bvbbvnhzeolewozcxeeq.supabase.co`. La anon key (pública) está en
*Project Settings → API* y ya está cargada en las variables de Render.

## 1. Supabase — falta 1 ajuste (2 minutos)
- [x] Proyecto creado y las 3 migraciones aplicadas.
- [ ] *Authentication → URL Configuration*: **Site URL** = `https://nutri-web-r88a.onrender.com` y agregar la misma URL en **Redirect URLs** (lo usa "Olvidé mi contraseña" y la confirmación de correo).
- [ ] *Authentication → Sign In / Providers → Email*: decidir si exiges confirmar el correo (recomendado: sí).
- [ ] Probar el flujo en la web: crear cuenta, ingresar, olvidar contraseña, subir una foto, borrar la cuenta.

## 2. Render
- [x] `nutri-api` y `nutri-web` creados con sus variables.
- [ ] Opcional: en `nutri-api → Settings → Health Check Path` poner `/salud`.

## 3. App móvil
- [ ] `mobile/.env` con las 4 variables de `mobile/.env.example`: Supabase URL y anon key de arriba, `EXPO_PUBLIC_API_URL=https://nutri-api-79n4.onrender.com`, `EXPO_PUBLIC_WEB_URL=https://nutri-web-r88a.onrender.com`.
- [ ] Probar en un teléfono Android y uno iPhone (o emuladores): ingreso, fotos con cámara y galería, teclado en formularios, lector de pantalla (TalkBack / VoiceOver).
- [ ] `npx expo install --check` con internet (en la sesión de desarrollo estaba bloqueado).
- [ ] Build local: `npx expo run:android --variant release` / Xcode. Subir `version` y `versionCode` en `app.json`.
- [ ] Confirmar el identificador `cl.estratotech.nutricion` o cambiarlo antes del primer envío (no se puede cambiar después).

## 4. Tiendas
- [ ] Google Play (US$25 una vez) y/o Apple Developer (US$99/año).
- [ ] Completar `[CORCHETES]` de la política de privacidad (`packages/core/src/privacidad.ts`) y publicarla en una URL (la web la muestra en `/#/privacidad`).
- [ ] Revisión legal de la política (datos de salud: Ley 19.628 / 21.719).
- [ ] Formularios de privacidad de las tiendas: la app guarda datos de salud y fotos, no los comparte ni hace seguimiento publicitario.
- [ ] Capturas para la ficha (las de 390 px sirven de base).

## 5. Decisiones abiertas
- [ ] ¿Encender el LLM para preguntas abiertas? (`ASISTENTE_LLM=anthropic`, tiene costo por uso).
- [ ] Recetas: hoy son 17 recetas base chilenas/latinas. ¿Agregar más o permitir recetas propias?
