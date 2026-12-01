import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// Falla el build (en vez de publicar una página en blanco) si las variables de
// Supabase o de la API están mal puestas. Render mantiene el deploy anterior.
/** Clave secreta de Supabase: formato nuevo (sb_secret_…) o JWT antiguo con rol service_role. */
function esClaveSecreta(clave: string): boolean {
  if (clave.startsWith('sb_secret_')) return true;
  const partes = clave.split('.');
  if (partes.length !== 3) return false;
  try {
    const carga = JSON.parse(Buffer.from(partes[1]!, 'base64url').toString('utf8')) as { role?: unknown };
    return carga.role === 'service_role';
  } catch {
    return false;
  }
}

function revisarVariables(mode: string) {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const errores: string[] = [];
  const esUrl = (v: string) => /^https:\/\/[^\s/]+(\/.*)?$/.test(v) || /^http:\/\/localhost(:\d+)?(\/.*)?$/.test(v);
  if (env.VITE_SUPABASE_URL && !esUrl(env.VITE_SUPABASE_URL)) errores.push('VITE_SUPABASE_URL debe ser la URL del proyecto (https://xxxx.supabase.co), no la clave.');
  if (env.VITE_API_URL && !esUrl(env.VITE_API_URL)) errores.push('VITE_API_URL debe ser una URL https.');
  if (env.VITE_SUPABASE_ANON_KEY && esClaveSecreta(env.VITE_SUPABASE_ANON_KEY)) errores.push('VITE_SUPABASE_ANON_KEY tiene una clave SECRETA: usa la publishable/anon.');
  if (!!env.VITE_SUPABASE_URL !== !!env.VITE_SUPABASE_ANON_KEY) errores.push('Define VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY juntas (o ninguna, para modo demo).');
  if (errores.length) throw new Error('Variables de entorno inválidas:\n- ' + errores.join('\n- '));
}

export default defineConfig(({ mode }) => {
  if (mode !== 'test') revisarVariables(mode);
  return {
    plugins: [react()],
    server: { port: 5173 },
    test: { environment: 'jsdom', setupFiles: ['./src/test-setup.ts'] },
  };
});
