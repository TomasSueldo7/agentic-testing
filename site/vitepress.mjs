// node vitepress.mjs dev|build|preview
// En Windows, VitePress no encuentra las páginas si la terminal está en "c:\" con minúscula
// (así la abren VS Code y Cursor). Se corre desde la ruta tal como la guarda el sistema.
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = realpathSync.native(dirname(fileURLToPath(import.meta.url)));
const bin = join(here, 'node_modules', 'vitepress', 'bin', 'vitepress.js');
const r = spawnSync(process.execPath, [bin, ...process.argv.slice(2)], { cwd: here, stdio: 'inherit' });
process.exit(r.status ?? 1);
