// check.mjs — verificação rápida de sintaxe de todos os módulos de src/.
// Uso: npm run check
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const files = [];
(function walk(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js')) files.push(p);
  }
})(root);

let fail = 0;
for (const f of files) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (e) { fail++; console.error('SINTAXE:', f, '\n', e.stderr?.toString() || e.message); }
}
console.log(`${files.length} arquivos verificados, ${fail} com erro.`);
process.exit(fail ? 1 : 0);
