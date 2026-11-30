// Copia docs/seguridad/LINEAMIENTOS.md a los archivos que leen los agentes:
//   AGENTS.md (estándar abierto), GEMINI.md y .agent/rules/seguridad.md (Antigravity).
// CLAUDE.md lo importa con @. Uso: node scripts/lineamientos.mjs [--check]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';

const fuente = readFileSync('docs/seguridad/LINEAMIENTOS.md', 'utf8');
const aviso = '<!-- Generado desde docs/seguridad/LINEAMIENTOS.md con `npm run lineamientos`. No editar a mano. -->\n\n';
const destinos = {
  'AGENTS.md': aviso + fuente,
  'GEMINI.md': aviso + fuente,
  '.agent/rules/seguridad.md': '---\ntrigger: always_on\n---\n\n' + aviso + fuente,
};
const check = process.argv.includes('--check');
let malos = 0;
for (const [ruta, texto] of Object.entries(destinos)) {
  if (check) {
    if (!existsSync(ruta) || readFileSync(ruta, 'utf8') !== texto) {
      console.error(`Desactualizado: ${ruta}. Corre npm run lineamientos.`);
      malos++;
    }
  } else {
    mkdirSync(dirname(ruta), { recursive: true });
    writeFileSync(ruta, texto);
    console.log(`Escrito ${ruta}`);
  }
}
process.exit(malos ? 1 : 0);
