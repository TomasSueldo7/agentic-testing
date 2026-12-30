#!/usr/bin/env node
// Genera todo lo instalable a partir de src/<lang>, la única fuente de verdad.
//
//   node scripts/build.mjs             plugins + dist/ (los dos idiomas)
//   node scripts/build.mjs --release   además, los zips en dist/release/ con sus checksums
//   node scripts/build.mjs --check     no escribe: falla si lo versionado no coincide con src/
//
// Versionado (se instala apuntando al repo):
//   plugins/agentic-testing-<lang>/    un plugin que sirve para Claude Code y para Cursor
//   .claude-plugin/marketplace.json    catálogo para Claude Code
//   .cursor-plugin/marketplace.json    catálogo para Cursor
// Sin versionar:
//   dist/<lang>/claude/.claude         variante para copiar al repo, Claude Code
//   dist/<lang>/cursor/.cursor         variante para copiar al repo, Cursor
//   dist/<lang>/*.md, *.html           documentación para personas
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, sep } from 'node:path';
import { AUTHOR, LICENSE, LICENSE_TEXT, ORIGIN, REPO_URL, ROOT, SITE_URL, VERSION } from './meta.mjs';
import { GUIDE_HTML, guideHtml } from './guide.mjs';
import { zip } from './zip.mjs';

const MARKETPLACE = 'agentic-testing';
const OWNER = { name: AUTHOR };
const pluginName = (lang) => `agentic-testing-${lang}`;

const TEXT = {
  es: {
    rule: 'Reglas del flujo de testing agéntico (coordinador y subagentes de QA)',
    load: (list) => `Antes de empezar, lee la(s) skill(s) que usas: ${list}. Sigue sus pasos.`,
    loadPlugin: (list) => `Antes de empezar, carga la(s) skill(s) que usas, de este mismo plugin: ${list}. Sigue sus pasos.`,
    displayName: 'Agentic Testing (español)',
    description: 'Testing agéntico con una persona en el ciclo: del requerimiento al plan Gherkin, y de ahí a tests automatizados o a una ejecución manual en la app real, con evidencia. Funciona con cualquier framework, tracker, driver de dispositivos o test manager.',
  },
  en: {
    rule: 'Agentic testing flow rules (QA coordinator and subagents)',
    load: (list) => `Before you start, read the skill(s) you use: ${list}. Follow their steps.`,
    loadPlugin: (list) => `Before you start, load the skill(s) you use, from this same plugin: ${list}. Follow their steps.`,
    displayName: 'Agentic Testing (English)',
    description: 'Agentic testing with a human in the loop: from the requirement to the Gherkin plan, and from there to automated tests or a manual execution on the real app, with evidence. Works with any framework, tracker, device driver or test manager.',
  },
};
const LANGS = Object.keys(TEXT);
const KEYWORDS = ['testing', 'qa', 'gherkin', 'bdd', 'e2e', 'manual-testing', 'playwright', 'cypress', 'maestro', 'appium'];

// Claves de frontmatter que Cursor no usa.
const CLAUDE_ONLY = /^(tools|disallowedTools|skills|maxTurns):/;
const isText = (p) => /\.(md|mdc|html|json|snippet)$/.test(p);
const json = (o) => Buffer.from(`${JSON.stringify(o, null, 2)}\n`);

// ---------------------------------------------------------------- lectura

function walk(dir, base = dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? walk(p, base) : [relative(base, p).split(sep).join('/')];
  }).sort();
}

/** Lee una carpeta de src/ como ruta -> Buffer, con LF, la versión y el origen puestos. */
function load(dir) {
  const files = new Map();
  for (const f of walk(dir)) {
    const raw = readFileSync(join(dir, f));
    files.set(f, isText(f) ? Buffer.from(raw.toString('utf8').replace(/\r\n/g, '\n').replaceAll('{{VERSION}}', VERSION).replaceAll('{{ORIGIN}}', ORIGIN)) : raw);
  }
  return files;
}

const put = (out, prefix, files) => { for (const [f, b] of files) out.set(`${prefix}${f}`, b); };

// ---------------------------------------------------------------- transformaciones

export function splitFrontmatter(text, file) {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  if (!m) throw new Error(`${file}: falta el frontmatter`);
  return { head: m[1].split('\n'), body: m[2] };
}

const field = (head, k) => (head.find((l) => l.startsWith(`${k}:`)) ?? '').slice(k.length + 1).trim();
const skillsOf = (head) => field(head, 'skills').split(',').map((s) => s.trim()).filter(Boolean);

function toCursorAgent(text, lang, file, inPlugin) {
  const { head, body } = splitFrontmatter(text, file);
  const readonly = /\bWrite\b/.test(field(head, 'disallowedTools'));
  const skills = skillsOf(head);
  const lines = body.split('\n').filter((l) => !l.startsWith('<!-- project-setup'));
  if (skills.length) {
    const at = lines.findIndex((l) => /^(# |You are |Eres )/.test(l));
    if (at < 0) throw new Error(`${file}: no encuentro dónde insertar la carga de skills`);
    const say = inPlugin
      ? TEXT[lang].loadPlugin(skills.map((s) => `\`${s}\``).join(', '))
      : TEXT[lang].load(skills.map((s) => `\`.cursor/skills/${s}/SKILL.md\``).join(', '));
    lines.splice(at + 1, 0, '', say);
  }
  const fm = [...head.filter((l) => !CLAUDE_ONLY.test(l)), `readonly: ${readonly}`];
  return `---\n${fm.join('\n')}\n---\n${lines.join('\n')}`;
}

/** En un plugin las skills llevan prefijo. Con él, la copia que el setup deja en el repo también las encuentra. */
function toPluginAgent(text, lang, file) {
  const { head, body } = splitFrontmatter(text, file);
  const skills = skillsOf(head).map((s) => `${pluginName(lang)}:${s}`).join(', ');
  return `---\n${head.map((l) => (l.startsWith('skills:') ? `skills: ${skills}` : l)).join('\n')}\n---\n${body}`;
}

/** Sin esto, Claude Code pide permiso por cada referencia que lee: el plugin vive fuera del repo. */
function toPluginSkill(text, file) {
  const { head, body } = splitFrontmatter(text, file);
  const at = head.findIndex((l) => l.startsWith('name:'));
  if (at < 0 || head.some((l) => l.startsWith('allowed-tools:'))) throw new Error(`${file}: revisar el frontmatter`);
  head.splice(at + 1, 0, 'allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)');
  return `---\n${head.join('\n')}\n---\n${body}`;
}

const mapAgents = (files, fn) => new Map([...files].map(([f, b]) => [f, Buffer.from(fn(b.toString('utf8'), f))]));

// ---------------------------------------------------------------- variantes

function read(lang) {
  const src = join(ROOT, 'src', lang);
  const rules = `<!-- agentic-testing:start v${VERSION} -->\n${readFileSync(join(src, 'rules.md'), 'utf8').replace(/\r\n/g, '\n').trim()}\n<!-- agentic-testing:end -->\n`;
  const skills = load(join(src, 'skills'));
  skills.set('project-setup/assets/rules.md', Buffer.from(rules));
  const docs = load(join(src, 'docs'));
  docs.set(GUIDE_HTML[lang], guideHtml(lang, SITE_URL ?? ''));
  return { rules, skills, agents: load(join(src, 'agents')), docs, readme: load(join(src, 'plugin')) };
}

/** Variante para copiar al repo. */
function copyVariant(lang, s) {
  const out = new Map();
  put(out, 'claude/.claude/skills/', s.skills);
  put(out, 'claude/.claude/agents/', s.agents);
  out.set('claude/.claude/CLAUDE.md', Buffer.from(s.rules));
  put(out, 'cursor/.cursor/skills/', s.skills);
  put(out, 'cursor/.cursor/agents/', mapAgents(s.agents, (t, f) => toCursorAgent(t, lang, f, false)));
  out.set('cursor/.cursor/rules/agentic-testing.mdc', Buffer.from(`---\ndescription: ${TEXT[lang].rule}\nalwaysApply: true\n---\n\n${s.rules}`));
  put(out, '', s.docs);
  // Va también dentro de una skill: así acompaña a lo que se copia al repo.
  if (LICENSE_TEXT) for (const d of ['', 'claude/.claude/skills/qa-orchestrate/', 'cursor/.cursor/skills/qa-orchestrate/']) out.set(`${d}LICENSE`, LICENSE_TEXT);
  return out;
}

/** Una carpeta que sirve de plugin para las dos herramientas: comparten skills/ y difieren en los agentes. */
function pluginVariant(lang, s) {
  const manifest = {
    name: pluginName(lang),
    displayName: TEXT[lang].displayName,
    version: VERSION,
    description: TEXT[lang].description,
    author: OWNER,
    ...(SITE_URL && { homepage: SITE_URL, repository: REPO_URL }),
    ...(LICENSE && { license: LICENSE }),
    keywords: KEYWORDS,
  };
  const out = new Map();
  out.set('.claude-plugin/plugin.json', json(manifest));
  out.set('.cursor-plugin/plugin.json', json({ ...manifest, agents: './cursor/agents/' }));
  put(out, 'skills/', new Map([...s.skills].map(([f, b]) => [f, basename(f) === 'SKILL.md' ? Buffer.from(toPluginSkill(b.toString('utf8'), f)) : b])));
  put(out, 'agents/', mapAgents(s.agents, (t, f) => toPluginAgent(t, lang, f)));
  put(out, 'cursor/agents/', mapAgents(s.agents, (t, f) => toCursorAgent(t, lang, f, true)));
  put(out, '', s.readme);
  if (LICENSE_TEXT) out.set('LICENSE', LICENSE_TEXT);
  return out;
}

const DESCRIPTION = 'Testing agéntico con una persona en el ciclo / Agentic testing with a human in the loop';
function catalogs(entries) {
  return new Map([
    ['.claude-plugin/marketplace.json', json({
      name: MARKETPLACE, owner: OWNER, metadata: { description: DESCRIPTION },
      plugins: entries.map(([lang, source]) => ({ name: pluginName(lang), source, description: TEXT[lang].description })),
    })],
    ['.cursor-plugin/marketplace.json', json({
      name: MARKETPLACE, owner: OWNER, metadata: { description: DESCRIPTION },
      plugins: entries.map(([lang, source]) => ({ name: pluginName(lang), source: source.replace(/^\.\//, '') || '.', description: TEXT[lang].description })),
    })],
  ]);
}

// ---------------------------------------------------------------- salida

function writeTree(dir, files) {
  for (const [f, b] of files) {
    const p = join(dir, f);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, b);
  }
}

function checkSources(sources) {
  const bad = [];
  const names = (m) => [...m.keys()].join('\n');
  for (const part of ['skills', 'agents', 'readme']) {
    if (names(sources.es[part]) !== names(sources.en[part])) bad.push(`src/es y src/en no tienen los mismos archivos en ${part}`);
  }
  for (const lang of LANGS) {
    const skills = new Set([...sources[lang].skills.keys()].map((f) => f.split('/')[0]));
    for (const [f, b] of sources[lang].agents) {
      for (const s of skillsOf(splitFrontmatter(b.toString('utf8'), f).head)) if (!skills.has(s)) bad.push(`${lang}/${f}: la skill "${s}" no existe`);
    }
    for (const [f, b] of [...sources[lang].skills, ...sources[lang].agents, ...sources[lang].docs]) {
      if (isText(f) && /\{\{[A-Z_]+\}\}/.test(b.toString('utf8'))) bad.push(`${lang}/${f}: quedó un marcador sin reemplazar`);
    }
  }
  if (bad.length) throw new Error(bad.join('\n'));
}

/** Diferencias entre lo versionado y lo que saldría de src/. */
function diff(committed) {
  const bad = [];
  for (const [f, b] of committed) {
    const p = join(ROOT, f);
    if (!existsSync(p)) bad.push(`falta ${f}`);
    else if (Buffer.compare(Buffer.from(readFileSync(p).toString('latin1').replace(/\r\n/g, '\n'), 'latin1'), b)) bad.push(`desactualizado ${f}`);
  }
  if (existsSync(join(ROOT, 'plugins'))) for (const f of walk(join(ROOT, 'plugins'))) if (!committed.has(`plugins/${f}`)) bad.push(`sobra plugins/${f}`);
  return bad;
}

function main() {
  const args = process.argv.slice(2);
  const unknown = args.filter((a) => !['--check', '--release'].includes(a));
  if (unknown.length) throw new Error(`opción desconocida: ${unknown.join(' ')}`);

  const sources = Object.fromEntries(LANGS.map((l) => [l, read(l)]));
  checkSources(sources);
  const plugins = Object.fromEntries(LANGS.map((l) => [l, pluginVariant(l, sources[l])]));

  const committed = catalogs(LANGS.map((l) => [l, `./plugins/${pluginName(l)}`]));
  for (const l of LANGS) put(committed, `plugins/${pluginName(l)}/`, plugins[l]);

  if (args.includes('--check')) {
    const bad = diff(committed);
    if (bad.length) throw new Error(`${bad.join('\n')}\nCorre "node scripts/build.mjs" y versiona el resultado.`);
    console.log(`ok: ${committed.size} archivos versionados al día (v${VERSION})`);
    return;
  }

  rmSync(join(ROOT, 'plugins'), { recursive: true, force: true });
  rmSync(join(ROOT, 'dist'), { recursive: true, force: true });
  writeTree(ROOT, committed);
  const copies = Object.fromEntries(LANGS.map((l) => [l, copyVariant(l, sources[l])]));
  for (const l of LANGS) {
    writeTree(join(ROOT, 'dist', l), copies[l]);
    console.log(`ok ${l} -> plugins/${pluginName(l)} (${plugins[l].size} archivos), dist/${l}`);
  }

  if (args.includes('--release')) {
    const sums = [];
    const release = join(ROOT, 'dist', 'release');
    mkdirSync(release, { recursive: true });
    const save = (name, files) => {
      const b = zip(files);
      writeFileSync(join(release, name), b);
      sums.push(`${createHash('sha256').update(b).digest('hex')}  ${name}`);
      console.log(`ok dist/release/${name} (${files.size} archivos, ${Math.round(b.length / 1024)} KB)`);
    };
    for (const l of LANGS) {
      const base = `${pluginName(l)}-${VERSION}`;
      // El zip es a la vez plugin y catálogo de un solo plugin: se descomprime y se agrega como marketplace.
      const one = new Map(plugins[l]);
      put(one, '', catalogs([[l, './']]));
      put(one, 'docs/', sources[l].docs);
      save(`${base}-plugin.zip`, one);
      save(`${base}-copy.zip`, copies[l]);
    }
    writeFileSync(join(release, 'SHA256SUMS.txt'), `${sums.join('\n')}\n`);
  }
}

try { main(); } catch (e) { console.error(`error: ${e.message}`); process.exit(1); }
