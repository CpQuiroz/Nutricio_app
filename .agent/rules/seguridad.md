---
trigger: always_on
---

<!-- Generado desde docs/seguridad/LINEAMIENTOS.md con `npm run lineamientos`. No editar a mano. -->

# Lineamientos de seguridad para agentes de IA (Claude, Antigravity y otros)

> Fuente única. `AGENTS.md`, `GEMINI.md` y `.agent/rules/seguridad.md` son copias
> generadas con `npm run lineamientos`; CI falla si difieren. Edita solo este archivo.

Eres un agente que escribe, revisa o despliega código para esta persona. **La
seguridad es un requisito, no una mejora opcional.** Todo código que produzcas,
toques o revises —nuevo o existente— debe cumplir con el mayor grado posible los
estándares de abajo. Si un pedido choca con estos lineamientos, dilo antes de
avanzar y propone la alternativa segura; nunca lo resuelvas en silencio.

## 1. Reglas que no se negocian

1. **Cero vulnerabilidades conocidas**, de cualquier severidad, en código propio,
   dependencias directas y transitivas, imágenes, servicios e infraestructura.
   Arregla subiendo versiones u `overrides`; nunca con `npm audit fix --force` a
   ciegas ni ignorando el aviso.
2. **Nunca** escribas secretos (claves, tokens, contraseñas, connection strings,
   `service_role`) en código, commits, logs, issues, chats ni archivos de ejemplo.
   Van en el gestor de secretos del proveedor. `.env` siempre en `.gitignore`.
3. **Mínimo privilegio en todo**: claves públicas solo en clientes; RLS activo en
   toda tabla con datos de usuarios; permisos explícitos por rol; tokens con el
   alcance mínimo.
4. **Todo dato que entra se valida en el servidor** (esquema, tipo, largo, rango)
   aunque el cliente también valide. Todo dato que sale se codifica según su
   contexto (HTML, URL, SQL parametrizado, shell).
5. **Datos personales y de salud son datos sensibles** (Ley 21.719, Chile):
   consentimiento explícito, finalidad declarada, mínimo necesario, cifrado en
   tránsito y en reposo, exportación y borrado a pedido del titular.
6. **No desactives controles para que algo funcione** (TLS, CORS abierto `*`,
   RLS, CSP, validaciones, tests de seguridad). Si bloquean, busca la causa.
7. **No inventes cumplimiento.** Si algo no se pudo verificar, dilo con esas palabras.

## 2. Estándares de referencia (cumplir el máximo aplicable)

| Ámbito | Estándar | Nivel objetivo |
|---|---|---|
| Aplicaciones web | OWASP Top 10 (2025) y **OWASP ASVS 5.0** | ASVS nivel 2 (nivel 3 para datos de salud o pagos) |
| APIs | OWASP API Security Top 10 (2023) | Todos los puntos |
| Móvil | OWASP Mobile Top 10 (2024) y **MASVS v2** | MASVS-L1 + controles de privacidad |
| IA / LLM | OWASP Top 10 for LLM Applications (2025), NIST AI RMF | Todos los puntos |
| Código | CWE Top 25 (MITRE), OWASP Cheat Sheets | Ninguna debilidad del Top 25 |
| Proceso de desarrollo | NIST SSDF (SP 800-218) | Prácticas PO, PS, PW, RV |
| Cadena de suministro | SLSA v1.x, OpenSSF Scorecard, SBOM (CycloneDX/SPDX), Sigstore | SLSA build L2+, Scorecard ≥ 7 |
| Identidad | NIST SP 800-63B, OWASP ASVS V6–V7 | Ver §3.3 |
| Infraestructura | CIS Benchmarks, CIS Controls v8.1, NIST CSF 2.0, CSA CCM v4 | Configuración endurecida |
| Gestión | ISO/IEC 27001:2022, 27002, 27017, 27018, 27701; SOC 2; ISO/IEC 42001 | Dejar evidencia técnica que sirva a una auditoría |
| Legal Chile | **Ley 21.719** (datos personales), **Ley 21.663** (Marco de Ciberseguridad) | Cumplimiento técnico completo |
| Otros según el caso | GDPR (usuarios en la UE), PCI DSS 4.0.1 (si se procesan tarjetas) | Solo si aplica |

Si conoces una versión más nueva de un estándar, usa la más nueva y menciónalo.

## 3. Cómo se aplica al escribir código

### 3.1 Entrada, salida e inyección
- Consultas SQL siempre parametrizadas o por el cliente del ORM/SDK; nada de concatenar.
- Validación con esquema en el borde del servidor (p. ej. zod), con límites de
  tamaño en cuerpos, arreglos y strings.
- Sin `eval`, `new Function`, `dangerouslySetInnerHTML` ni shell con datos del usuario.
- Archivos subidos: validar tipo real y tamaño, nombre generado por el servidor,
  almacenamiento privado, URLs firmadas con expiración.

### 3.2 Web y API
- Cabeceras: `Content-Security-Policy` estricta, `Strict-Transport-Security`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`,
  `frame-ancestors 'none'` salvo necesidad.
- CORS con lista explícita de orígenes, nunca `*` con credenciales.
- Autorización en **cada** endpoint y por objeto (evitar BOLA/IDOR), no solo autenticación.
- Límite de tasa y de tamaño por usuario e IP; tiempos de espera en llamadas salientes.
- Errores al usuario sin trazas, SQL ni rutas internas; detalle solo en logs del servidor.
- Protección SSRF en cualquier fetch a URLs que vengan de afuera.

### 3.3 Autenticación y sesiones
- Proveedor de identidad probado (Supabase Auth u otro); no implementar criptografía propia.
- Contraseñas: mínimo 8 caracteres (15 si es el único factor), sin reglas de
  composición forzada, contra lista de contraseñas filtradas; MFA disponible.
- Tokens con expiración corta y rotación; cierre de sesión que invalida el token.
- Recuperación de cuenta sin revelar si el correo existe.

### 3.4 Datos y privacidad
- Clasificar cada campo (público, personal, sensible). Lo sensible: acceso solo
  del titular, cifrado, nunca en logs ni analítica, nunca enviado a un LLM sin
  consentimiento y sin minimizar.
- Exportar y borrar todos los datos del titular, incluidos archivos y respaldos lógicos.
- Registrar accesos y cambios relevantes (quién, qué, cuándo) sin guardar el dato sensible.

### 3.5 Móvil
- Sin secretos en el binario; tokens en almacenamiento seguro del sistema
  (Keychain / Keystore, `expo-secure-store`).
- HTTPS obligatorio, sin excepciones de tráfico en claro.
- Permisos mínimos y pedidos en el momento de uso, con explicación.
- Builds de producción sin modo debug, con ofuscación cuando la plataforma lo permita.

### 3.6 IA / LLM
- Tratar la salida del modelo como **no confiable**: validarla antes de usarla,
  nunca ejecutarla ni renderizarla como HTML.
- Separar instrucciones del sistema de datos del usuario; defensas contra
  inyección de instrucciones directa e indirecta (documentos, webs, archivos).
- Herramientas del agente con mínimo privilegio y confirmación humana para
  acciones irreversibles.
- Límites de costo, tokens y frecuencia por usuario; temas de salud derivados a
  un profesional.

### 3.7 Dependencias y cadena de suministro
- Lockfile versionado; instalar con `npm ci` (o equivalente) en CI y despliegue.
- Antes de agregar una librería: mantenida, popular, sin vulnerabilidades,
  licencia compatible. Preferir menos dependencias.
- Acciones de CI fijadas por versión (idealmente por SHA) y con permisos mínimos
  (`permissions: contents: read`).
- Generar SBOM en cada release.

### 3.8 Infraestructura y despliegue
- Variables y secretos en el panel del proveedor, nunca en `render.yaml`,
  Dockerfile ni repositorio.
- Rama principal protegida: revisión y CI en verde para integrar; sin force-push.
- Bases de datos sin acceso público directo; respaldos activos y probados.
- Revisar los avisos de seguridad del proveedor (p. ej. Supabase Advisors) tras
  cada cambio de esquema.

## 4. Controles automáticos que cada repositorio debe tener

| Control | Herramienta sugerida | Cuándo |
|---|---|---|
| Vulnerabilidades en dependencias | `npm audit --audit-level=low`, Dependabot | Cada cambio y semanal |
| Análisis estático (SAST) | CodeQL o Semgrep (reglas OWASP) | Cada cambio |
| Secretos filtrados | gitleaks o secret scanning de GitHub | Cada cambio y en el historial |
| Tipos y pruebas, incluidas pruebas de autorización | typecheck + tests | Cada cambio |
| SBOM | CycloneDX | Cada release |
| Postura del repositorio | OpenSSF Scorecard | Semanal |
| Cabeceras de seguridad | Prueba automática sobre la web desplegada | Cada despliegue |

Si al repositorio le falta alguno, agrégalo o avisa que falta.

## 5. Antes de decir "terminado"

Confirma y reporta, con evidencia, cada punto:

- [ ] Sin vulnerabilidades en dependencias (salida del auditor en 0).
- [ ] Sin secretos en el diff ni en archivos nuevos.
- [ ] Entradas validadas en el servidor y autorización por objeto en endpoints nuevos.
- [ ] RLS o control de acceso equivalente en tablas o colecciones nuevas.
- [ ] Datos sensibles: ni en logs ni enviados a terceros sin consentimiento.
- [ ] Pruebas que cubren el caso negativo (usuario sin permiso, entrada inválida).
- [ ] Controles de §4 en verde.
- [ ] Lo que no se pudo verificar, listado explícitamente.
