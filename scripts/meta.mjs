// Datos del paquete que usan el build y el sitio. Todo sale de package.json.
//
// "repository" en la forma "github:<dueño>/<repo>" define el origen que muestran las guías,
// el enlace al código y la dirección del sitio. Mudar el repo es cambiar esa línea.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

const m = /^github:([\w.-]+)\/([\w.-]+)$/.exec(pkg.repository ?? '');
if (pkg.repository && !m) throw new Error('package.json: "repository" tiene que ser "github:<dueño>/<repo>"');

export const VERSION = pkg.version;
export const AUTHOR = pkg.author;
export const REPO = m ? `${m[1]}/${m[2]}` : null;
export const REPO_NAME = m ? m[2] : pkg.name;
export const REPO_URL = m ? `https://github.com/${REPO}` : null;
export const SITE_URL = m ? `https://${m[1].toLowerCase()}.github.io/${m[2]}/` : null;
/** Lo que se escribe en "marketplace add". */
export const ORIGIN = REPO ?? '<usuario>/agentic-testing';
/** Licencia: "license" en package.json y el texto en LICENSE van juntos o no van. */
export const LICENSE = pkg.license ?? null;
export const LICENSE_TEXT = existsSync(join(ROOT, 'LICENSE')) ? readFileSync(join(ROOT, 'LICENSE')) : null;
if (Boolean(LICENSE) !== Boolean(LICENSE_TEXT)) throw new Error('la licencia va en dos lugares: "license" en package.json y el archivo LICENSE');
export const LICENSE_URL = LICENSE && REPO_URL ? `${REPO_URL}/blob/main/LICENSE` : null;
