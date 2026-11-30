import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { aplicarTema, crearContexto, supabase } from './lib/config';
import '@fontsource-variable/archivo/wdth.css';
import './estilos.css';

aplicarTema();
createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App contexto={crearContexto()} supabase={supabase} />
  </StrictMode>,
);
