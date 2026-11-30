# Lanzamiento — lo que falta hacer fuera del código

El código está completo y verificado (tests, typecheck, build web, bundle
Android). Estos pasos necesitan tus cuentas o tu decisión.

## 1. Supabase (gratis)
- [ ] Crear un proyecto nuevo (no los de Bitácora).
- [ ] Ejecutar las 2 migraciones de `supabase/migrations/` en orden.
- [ ] *Authentication → URL Configuration*: Site URL = URL de la web; agregarla a Redirect URLs.
- [ ] Probar el flujo: crear cuenta, ingresar, olvidar contraseña, subir una foto, borrar la cuenta.

## 2. Render
- [ ] *New → Blueprint* con `nutricion/render.yaml`.
- [ ] Variables de `nutri-api`: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `ORIGENES_PERMITIDOS` (URL de `nutri-web`).
- [ ] Variables de `nutri-web`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL`.
- [ ] Abrir `https://<api>/salud` y confirmar `{"ok":true}`.

## 3. App móvil
- [ ] `mobile/.env` con las 4 variables de `mobile/.env.example`.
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
