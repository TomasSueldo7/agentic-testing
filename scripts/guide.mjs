// Arma la guía interactiva: una página (src/guide/page.html) y un archivo de textos por idioma (src/<idioma>/guide.mjs).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ORIGIN, ROOT } from './meta.mjs';

export const GUIDE_HTML = { es: 'guia-interactiva.html', en: 'interactive-guide.html' };

const read = (p) => readFileSync(join(ROOT, 'src', p), 'utf8').replace(/\r\n/g, '\n');
const load = async (lang) => (await import(pathToFileURL(join(ROOT, 'src', lang, 'guide.mjs')).href)).default;
const T = Object.fromEntries(await Promise.all(Object.keys(GUIDE_HTML).map(async (l) => [l, await load(l)])));

/** Lo que tiene que coincidir entre idiomas: situaciones, pasos y qué hace cada respuesta. */
const shape = (t) => JSON.stringify(t.lessons.map((l) => l.steps.map((s) => [
  Boolean(s.say), Boolean(s.rows), Boolean(s.shots), Boolean(s.code), s.options.map((o) => [Boolean(o.next), o.set ?? null, Boolean(o.lead), Boolean(o.answer)]),
])));
if (shape(T.es) !== shape(T.en)) throw new Error('src/es/guide.mjs y src/en/guide.mjs no tienen los mismos pasos y respuestas');
for (const [lang, t] of Object.entries(T)) {
  for (const l of t.lessons) {
    if (!l.steps[0].say) throw new Error(`${lang}/guide.mjs: "${l.id}" tiene que empezar con un pedido`);
    for (const s of l.steps) for (const o of s.options) if (Boolean(o.next) === Boolean(o.answer)) throw new Error(`${lang}/guide.mjs: "${o.say}" avanza (next) o contesta (answer), una de las dos`);
  }
}

const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** site: dirección del sitio para los zips, o '' para la copia que va dentro del sitio. */
export function guideHtml(lang, site) {
  const t = T[lang];
  const text = read(`${lang}/guide.mjs`).replace(/^\/\/.*\n/gm, '').replace(/^export default /m, 'const T = ').trim();
  const put = { LANG: lang, TITLE: attr(t.title), DESCRIPTION: attr(t.description), NOSCRIPT: attr(t.noscript), TEXT: text };
  return Buffer.from(read('guide/page.html')
    .replace(/\{\{(LANG|TITLE|DESCRIPTION|NOSCRIPT|TEXT)\}\}/g, (_, k) => put[k])
    .replaceAll('{{SITE}}', site).replaceAll('{{ORIGIN}}', ORIGIN));
}
