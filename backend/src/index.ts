import { createClient } from '@supabase/supabase-js';
import { crearApp } from './app.js';
import { proveedorAnthropic } from './llm.js';
import { catalogoOpenFoodFacts } from './catalogo.js';

const requerida = (k: string): string => {
  const v = process.env[k];
  if (!v) {
    console.error(`Falta la variable de entorno ${k}. Revisa backend/.env.example.`);
    process.exit(1);
  }
  return v;
};

const supabase = createClient(requerida('SUPABASE_URL'), requerida('SUPABASE_ANON_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});

const usarLLM = process.env.ASISTENTE_LLM === 'anthropic';
if (usarLLM && !process.env.ANTHROPIC_API_KEY) {
  console.error('ASISTENTE_LLM=anthropic necesita ANTHROPIC_API_KEY.');
  process.exit(1);
}

const app = crearApp({
  verificarToken: async (token) => {
    const { data, error } = await supabase.auth.getUser(token);
    return error ? null : (data.user?.id ?? null);
  },
  llm: usarLLM ? proveedorAnthropic({ modelo: process.env.ASISTENTE_MODELO ?? 'claude-opus-5-5' }) : null,
  limiteDiario: Number(process.env.ASISTENTE_LIMITE_DIARIO ?? 20),
  catalogo: catalogoOpenFoodFacts(),
  origenesPermitidos: (process.env.ORIGENES_PERMITIDOS ?? 'http://localhost:5173').split(',').map((s) => s.trim()),
});

const puerto = Number(process.env.PORT ?? 8787);
app.listen(puerto, () => {
  console.log(`API escuchando en :${puerto} · asistente: ${usarLLM ? 'reglas + LLM' : 'solo reglas (costo cero)'}`);
});
