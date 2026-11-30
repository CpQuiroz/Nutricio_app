import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// Falla el build (en vez de publicar una página en blanco) si las variables de
// Supabase o de la API están mal puestas. Render mantiene el deploy anterior.
function revisarVariables(mode: string) {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const errores: string[] = [];
  const esUrl = (v: string) => /^https:\/\/[^\s/]+(\/.*)?$/.test(v) || /^http:\/\/localhost(:\d+)?(\/.*)?$/.test(v);
  if (env.VITE_SUPABASE_URL && !esUrl(env.VITE_SUPABASE_URL)) errores.push('VITE_SUPABASE_URL debe ser la URL del proyecto (https://xxxx.supabase.co), no la clave.');
  if (env.VITE_API_URL && !esUrl(env.VITE_API_URL)) errores.push('VITE_API_URL debe ser una URL https.');
  if (env.VITE_SUPABASE_ANON_KEY && /^sb_secret_|service_role/.test(env.VITE_SUPABASE_ANON_KEY)) errores.push('VITE_SUPABASE_ANON_KEY tiene una clave SECRETA: usa la publishable/anon.');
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
