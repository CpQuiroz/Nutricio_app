# Política de seguridad

## Reportar una vulnerabilidad

No abras un issue público. Usa **Security → Report a vulnerability** en este
repositorio (aviso privado de GitHub). Respondemos dentro de 72 horas.

## Qué aplicamos

Ver `docs/seguridad/LINEAMIENTOS.md`. En resumen: cero vulnerabilidades en
dependencias (`npm run auditar`), análisis estático con CodeQL, búsqueda de
secretos con gitleaks, SBOM CycloneDX, OpenSSF Scorecard y Dependabot, todo en
GitHub Actions; RLS por usuario en Supabase; cabeceras de seguridad en web y API.
