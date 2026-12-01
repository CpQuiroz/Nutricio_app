# Lanzamiento — lo que falta hacer fuera del código

El código está completo y verificado (tests, typecheck, build web, bundle
Android). Estos pasos necesitan tus cuentas o tu decisión.

## Infraestructura propia (30-nov-2026)

La app es independiente de EstratoTech: repositorio, base de datos y despliegue propios.

| Pieza | Dónde | Estado |
|---|---|---|
| Código | GitHub `CpQuiroz/Nutricio_app` (rama `main`) | CI: verificar, auditoría, CodeQL, gitleaks, SBOM, Scorecard, Dependabot |
| Base de datos | Supabase, proyecto `ebqwniergdsiydlcjhik` (org. personal, plan Free) | 7 migraciones, RLS en 13 tablas, bucket `fotos-progreso` privado |
| Backend | Render `nutri-api` → https://nutri-api-trtc.onrender.com (Starter) | En línea, asistente por reglas, cabeceras de seguridad |
| Web | Render `nutri-web` → https://nutri-web-grqc.onrender.com (estático, gratis) | CSP estricta y cabeceras de seguridad |

**Verificado el 30-nov-2026** con `npm run humo` contra Supabase y el backend en Render: 18/18 OK.
Ambos servicios se redespliegan solos con cada push a `main`.

Pendiente de limpieza (con confirmación): borrar los recursos antiguos que quedaron en cuentas de
EstratoTech (proyecto Supabase `bvbbvnhzeolewozcxeeq`, servicios `nutri-api-79n4` y `nutri-web-r88a`,
carpeta `nutricion/` en la rama `claude/hopeful-planck-jgjqd1` del repo de Bitácora).

## 1. Supabase
- [x] Proyecto creado y las 4 primeras migraciones aplicadas.
- [x] Migración 5 (Mis alimentos) aplicada.
- [x] Migración 6 (cuello) aplicada.
- [ ] Aplicar la migración 7 (`supabase/migrations/20261206000000_health_connect.sql`): VFC y % de grasa de báscula.
- [ ] *Authentication → URL Configuration*: **Site URL** = `https://nutri-web-grqc.onrender.com` y en **Redirect URLs** `https://nutri-web-grqc.onrender.com/**`.
- [ ] *Authentication → Sign In / Providers → Email*: volver a exigir confirmar el correo para usuarios reales (recomendado).
- [ ] Probar en la web: crear cuenta, ingresar, olvidar contraseña, subir una foto, borrar la cuenta.

## 2. Render
- [x] `nutri-api` y `nutri-web` creados con sus variables.
- [ ] Opcional: en `nutri-api → Settings → Health Check Path` poner `/salud`.

## 3. App móvil
- [ ] `mobile/.env` con las 4 variables de `mobile/.env.example`: Supabase URL y anon key de arriba, `EXPO_PUBLIC_API_URL=https://nutri-api-trtc.onrender.com`, `EXPO_PUBLIC_WEB_URL=https://nutri-web-grqc.onrender.com`.
- [ ] Probar en un teléfono Android y uno iPhone (o emuladores): ingreso, fotos con cámara y galería, teclado en formularios, lector de pantalla (TalkBack / VoiceOver).
- [ ] `npx expo install --check` con internet (en la sesión de desarrollo estaba bloqueado).
- [ ] Build local: `npx expo run:android --variant release` / Xcode. Subir `version` y `versionCode` en `app.json`.
- [x] Identificador `cl.cpquiroz.nutricion` (ya no usa el nombre de EstratoTech; no se puede cambiar tras publicar en tiendas).

## 4. Tiendas
- [ ] Google Play: Health Connect exige completar la declaración de permisos de salud y tener la política de privacidad publicada en una URL.
- [ ] Google Play (US$25 una vez) y/o Apple Developer (US$99/año).
- [ ] Completar `[CORCHETES]` de la política de privacidad (`packages/core/src/privacidad.ts`) y publicarla en una URL (la web la muestra en `/#/privacidad`).
- [ ] Revisión legal de la política (datos de salud: Ley 19.628 / 21.719).
- [ ] Formularios de privacidad de las tiendas: la app guarda datos de salud y fotos, no los comparte ni hace seguimiento publicitario.
- [ ] Capturas para la ficha (las de 390 px sirven de base).

## 5. Decisiones abiertas
- [ ] ¿Encender el LLM para preguntas abiertas? (`ASISTENTE_LLM=anthropic`, tiene costo por uso).
- [ ] Recetas: hoy son 17 recetas base chilenas/latinas. ¿Agregar más o permitir recetas propias?
