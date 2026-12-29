// Arma site/.pages/ con las páginas del sitio a partir de src/<idioma>/docs y dist/release.
// No edites .pages/: se borra y se rehace en cada build.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LICENSE_URL, ORIGIN, REPO_NAME, ROOT, VERSION } from '../scripts/meta.mjs';
import { DOCS, GROUPS, GUIDE_HTML, LANGS, prefix } from './pages.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '.pages');
const RELEASE = join(ROOT, 'dist', 'release');
const fail = (m) => { throw new Error(m); };

// ---------------------------------------------------------------- lectura

/** Recorre las líneas y avisa cuáles están dentro de un bloque de código. */
function* lines(text) {
  let fence = null;
  for (const line of text.split('\n')) {
    const m = /^\s*(`{3,}|~{3,})/.exec(line);
    const inside = fence !== null || Boolean(m);
    if (m && fence === null) fence = m[1];
    else if (m && line.trim().startsWith(fence) && line.trim().replace(/[`~]/g, '') === '') fence = null;
    yield [line, inside];
  }
}

function sections(text) {
  const out = { intro: '', list: [] };
  let cur = null;
  for (const [line, code] of lines(text)) {
    if (!code && line.startsWith('# ')) continue;
    if (!code && line.startsWith('## ')) { cur = { title: line.slice(3), body: '' }; out.list.push(cur); continue; }
    if (cur) cur.body += `${line}\n`; else out.intro += `${line}\n`;
  }
  return out;
}

const docs = {};
for (const lang of LANGS) {
  docs[lang] = {};
  for (const [k, f] of Object.entries(DOCS)) {
    const raw = readFileSync(join(ROOT, 'src', lang, 'docs', f[lang]), 'utf8').replace(/\r\n/g, '\n');
    docs[lang][k] = sections(raw.replaceAll('{{VERSION}}', VERSION).replaceAll('{{ORIGIN}}', ORIGIN));
  }
}
for (const k of Object.keys(DOCS)) if (docs.es[k].list.length !== docs.en[k].list.length) fail(`${k}: las secciones no coinciden entre es y en`);

// ---------------------------------------------------------------- transformaciones

const PAGES = GROUPS.flatMap((g) => g.pages);
const pageOf = (doc, section) => PAGES.find((p) => p.from.some(([d, s]) => d === doc && s === section));
const NUMBER = /^(\d+(?:\.\d+)*)\.? +/;

/** Número de cada subsección de la guía ("3.10") -> título, para enlazar las referencias del texto. */
const numbered = Object.fromEntries(LANGS.map((lang) => [lang, new Map(docs[lang].guide.list.flatMap((s, i) =>
  [...lines(s.body)].filter(([l, code]) => !code && /^### \d/.test(l)).map(([l]) => {
    const n = NUMBER.exec(l.slice(4))[1];
    return [n, { title: l.slice(4).replace(NUMBER, '').replace(/ — .*$/, ''), page: pageOf('guide', i) }];
  })))]));

function links(text, lang, doc) {
  const at = (slug, hash = '') => `${prefix(lang)}guide/${slug}${hash}`;
  const title = (slug) => PAGES.find((p) => p.slug === slug).title[lang];
  const to = (slug) => `[${title(slug)}](${at(slug)})`;
  const guideHtml = `[${{ es: 'guía interactiva', en: 'interactive guide' }[lang]}](/${GUIDE_HTML[lang]}){target="_self"}`;
  let t = text
    .replace(/`ADOPTION\.md` §(\d)/g, (_, n) => to(pageOf('adoption', Number(n) - 1).slug))
    .replace(/`ADOPTION\.md`/g, to('install'))
    .replace(/\[`(?:guia-interactiva|interactive-guide)\.html`\]\([^)]*\)/g, guideHtml)
    .replace(/\[`(?:GUIA-DE-USO|USAGE-GUIDE)\.md`\]\([^)]*\)/g, to('overview'))
    .replace(/`agentic-testing-(es|en)-<[^>]+>-(plugin|copy)\.zip`/g, (_, l, k) => `[\`agentic-testing-${l}-${VERSION}-${k}.zip\`](${prefix(lang)}downloads)`);
  if (doc === 'guide') {
    t = t
      .replace(/(secci[oó]n|section) (\d)\b/g, (_, w, n) => `${w} ${to(pageOf('guide', Number(n) - 1).slug)}`)
      .replace(/\((\d\.\d+)\)/g, (all, n) => {
        const s = numbered[lang].get(n);
        return s ? `([${s.title}](${at(s.page.slug, `#s-${n.replace('.', '-')}`)}))` : all;
      });
  }
  return t;
}

/** Fuera del código, <algo> es texto y no una etiqueta. */
const escapeTags = (line) => line.split(/(`+[^`]*`+)/).map((part, i) => (i % 2 ? part : part.replace(/<(?=[a-zA-Z/])/g, '&lt;'))).join('');

/** up: cuántos niveles suben los títulos (una página de una sola sección los sube uno). */
function render(body, lang, doc, up) {
  let out = '';
  let code = '';
  const flush = () => { out += code; code = ''; };
  for (const [line, inside] of lines(body)) {
    if (inside) { code += `${line}\n`; continue; }
    flush();
    if (/^---+$/.test(line)) continue; // separadores entre secciones del documento
    const h = /^(#{3,6}) (.*)$/.exec(line);
    if (h) {
      const n = NUMBER.exec(h[2])?.[1];
      const id = n ? ` {#s-${n.replaceAll('.', '-')}}` : '';
      out += `${h[1].slice(up)} ${escapeTags(h[2].replace(NUMBER, ''))}${id}\n`;
    } else out += `${escapeTags(links(line, lang, doc))}\n`;
  }
  flush();
  return out.replace(/\n{3,}/g, '\n\n').trim();
}

// Texto que en el sitio no aplica: la fila que lista los archivos y el cierre que manda a ellos.
const DROP = {
  readme: [/^\| (?:Documentación|Documentation) \| `README\.md`.*\n/m, /^(?:Ver|See) `ADOPTION\.md` .*\n?/m],
};

function page(p, lang) {
  const single = p.from.length === 1;
  const parts = p.from.map(([doc, s]) => {
    const src = s === 'intro' ? { title: null, body: docs[lang][doc].intro } : docs[lang][doc].list[s] ?? fail(`${doc}: no hay sección ${s}`);
    let body = src.body;
    if (p.slug === 'introduction' || p.slug === 'first-run') for (const re of DROP[doc] ?? []) body = body.replace(re, '');
    const text = render(body, lang, doc, single ? 1 : 0);
    // La primera parte abre la página; las demás conservan su título.
    return src.title && p.from[0][1] !== s ? `## ${src.title.replace(NUMBER, '')}\n\n${text}` : text;
  });
  return `---\ntitle: ${JSON.stringify(p.title[lang])}\n---\n\n# ${p.title[lang]}\n\n${parts.join('\n\n')}\n`;
}

// ---------------------------------------------------------------- páginas propias del sitio

const T = {
  es: {
    home: 'Testing agéntico con una persona en el ciclo', homeDesc: 'Agentes de QA para Claude Code y Cursor: del requerimiento al plan Gherkin, y de ahí a tests automatizados o a una ejecución manual en la app real, con evidencia.',
    dl: 'Descargas', dlIntro: `Versión ${VERSION}. El contenido es el mismo que se instala desde el repo: baja un zip si no puedes usar el comando, o si prefieres copiar los archivos a tu proyecto.`,
    head: '| Archivo | Idioma | Para qué | Tamaño |', langs: { es: 'Español', en: 'Inglés' },
    kind: { plugin: 'Instalar como plugin en Claude Code o Cursor', copy: 'Copiar los archivos al repo, sin plugin' },
    how: `Después de bajarlo, sigue [Instalar](/guide/install). Elige un solo idioma por proyecto.`,
    license: `Es gratis, también para el trabajo. Conserva el nombre del autor, y pide su aprobación si quieres modificarlo: [licencia](${LICENSE_URL}).`,
    sum: 'Comprobar la descarga', sumText: 'Compara el resultado con esta lista:', changes: 'Cambios por versión',
  },
  en: {
    home: 'Agentic testing with a human in the loop', homeDesc: 'QA agents for Claude Code and Cursor: from the requirement to the Gherkin plan, and from there to automated tests or a manual execution on the real app, with evidence.',
    dl: 'Downloads', dlIntro: `Version ${VERSION}. The content is the same you get from the repo: download a zip if you can't use the command, or if you prefer to copy the files into your project.`,
    head: '| File | Language | What for | Size |', langs: { es: 'Spanish', en: 'English' },
    kind: { plugin: 'Install as a plugin in Claude Code or Cursor', copy: 'Copy the files into the repo, without a plugin' },
    how: `Once downloaded, follow [Install](/en/guide/install). Pick a single language per project.`,
    license: `It is free, including at work. Keep the author's name, and ask for approval if you want to modify it: [license](${LICENSE_URL}).`,
    sum: 'Check the download', sumText: 'Compare the result with this list:', changes: 'Changes per version',
  },
};

function downloads(lang) {
  const t = T[lang];
  const order = lang === 'es' ? ['es', 'en'] : ['en', 'es'];
  const rows = order.flatMap((l) => ['plugin', 'copy'].map((k) => {
    const f = `agentic-testing-${l}-${VERSION}-${k}.zip`;
    const kb = Math.round(statSync(join(RELEASE, f)).size / 1024);
    return `| <a href="/${REPO_NAME}/downloads/${f}" download>${f}</a> | ${t.langs[l]} | ${t.kind[k]} | ${kb} KB |`;
  }));
  const sums = readFileSync(join(RELEASE, 'SHA256SUMS.txt'), 'utf8').trim();
  return `---\ntitle: ${t.dl}\n---\n\n# ${t.dl}\n\n${t.dlIntro}\n\n${t.head}\n|---|---|---|---|\n${rows.join('\n')}\n\n${t.how}\n\n${LICENSE_URL ? `${t.license}\n\n` : ''}## ${t.sum}\n\n::: code-group\n\n\`\`\`powershell [Windows]\nGet-FileHash agentic-testing-${lang}-${VERSION}-plugin.zip\n\`\`\`\n\n\`\`\`sh [macOS / Linux]\nshasum -a 256 agentic-testing-${lang}-${VERSION}-plugin.zip\n\`\`\`\n\n:::\n\n${t.sumText}\n\n\`\`\`text\n${sums}\n\`\`\`\n`;
}

const home = (lang) => `---\nlayout: page\nsidebar: false\ntitle: ${JSON.stringify(T[lang].home)}\ndescription: ${JSON.stringify(T[lang].homeDesc)}\npageClass: at-home\n---\n\n<Home lang="${lang}" />\n`;

const CHANGELOG = { es: 'CHANGELOG.md', en: 'CHANGELOG.en.md' };
function changelog(lang) {
  const text = readFileSync(join(ROOT, CHANGELOG[lang]), 'utf8').replace(/\r\n/g, '\n').replace(/^# .*\n+/, '').replace(/^.*package\.json.*\n+/m, '');
  return `---\ntitle: ${T[lang].changes}\n---\n\n# ${T[lang].changes}\n\n${text}`;
}

// ---------------------------------------------------------------- salida

if (!existsSync(join(RELEASE, 'SHA256SUMS.txt'))) fail('faltan los zips: corre "npm run release" en la raíz');
const zips = readdirSync(RELEASE).filter((f) => f.endsWith('.zip'));
for (const f of zips) if (!f.includes(`-${VERSION}-`)) fail(`dist/release tiene ${f}, que no es de la versión ${VERSION}`);

rmSync(OUT, { recursive: true, force: true });
const write = (f, text) => { const p = join(OUT, f); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); };
for (const lang of LANGS) {
  const base = lang === 'es' ? '' : `${lang}/`;
  write(`${base}index.md`, home(lang));
  write(`${base}downloads.md`, downloads(lang));
  write(`${base}changelog.md`, changelog(lang));
  for (const p of PAGES) write(`${base}guide/${p.slug}.md`, page(p, lang));
  write(`public/${GUIDE_HTML[lang]}`, readFileSync(join(ROOT, 'src', lang, 'docs', GUIDE_HTML[lang])));
}
for (const f of [...zips, 'SHA256SUMS.txt']) cpSync(join(RELEASE, f), join(OUT, 'public', 'downloads', f));
cpSync(join(HERE, 'public'), join(OUT, 'public'), { recursive: true });
console.log(`ok ${(PAGES.length + 3) * LANGS.length} páginas en site/.pages`);
