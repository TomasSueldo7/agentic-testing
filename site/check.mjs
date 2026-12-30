// Revisa el sitio construido: enlaces internos, anclas, marcadores sin reemplazar y paridad de idiomas.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REPO_NAME } from '../scripts/meta.mjs';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '.vitepress', 'dist');
const base = `/${REPO_NAME}/`;
const files = readdirSync(DIST, { recursive: true }).map((f) => f.replaceAll('\\', '/'));
const html = files.filter((f) => f.endsWith('.html'));
const read = Object.fromEntries(html.map((f) => [f, readFileSync(join(DIST, f), 'utf8')]));
const ids = Object.fromEntries(html.map((f) => [f, new Set([...read[f].matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))]));
const bad = [];

const resolve = (path) => [path, `${path}.html`, `${path.replace(/\/$/, '')}/index.html`.replace(/^\//, '')].find((f) => f && files.includes(f) && /\.\w+$/.test(f));
let checked = 0;
for (const f of html) {
  // La guía interactiva es una página suelta que arma su contenido con código: sus enlaces están en los textos.
  if (/^(guia-interactiva|interactive-guide)\.html$/.test(f)) {
    if (/\{\{[A-Z_]+\}\}/.test(read[f])) bad.push(`${f}: quedó un marcador sin reemplazar`);
    for (const [, to] of read[f].matchAll(/['(]((?:en\/)?guide\/[\w-]+|en\/|[\w-]+\.html)[')]/g)) {
      if (!resolve(to)) bad.push(`${f}: ${to} no existe`);
      checked++;
    }
    continue;
  }
  for (const [, href] of read[f].matchAll(/<a\b[^>]*? href="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(href)) continue;
    const [path, hash] = href.split('#');
    if (path && !path.startsWith(base)) { bad.push(`${f}: ${href} no usa la base del sitio`); continue; }
    const target = path ? resolve(decodeURI(path.slice(base.length)) || 'index.html') : f;
    if (!target) bad.push(`${f}: ${href} no existe`);
    else if (hash && ids[target] && !ids[target].has(decodeURIComponent(hash))) bad.push(`${f}: ${href} no tiene esa ancla`);
    checked++;
  }
  const text = read[f].replace(/<script[\s\S]*?<\/script>/g, '');
  if (/\{\{[A-Z_]+\}\}/.test(text)) bad.push(`${f}: quedó un marcador sin reemplazar`);
}
for (const f of html) if (/^(guide\/|downloads|changelog|index)/.test(f) && !existsSync(join(DIST, 'en', f))) bad.push(`falta en/${f}`);
if (bad.length) { console.error([...new Set(bad)].join('\n')); process.exit(1); }
console.log(`ok ${html.length} páginas, ${checked} enlaces`);
