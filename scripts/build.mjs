#!/usr/bin/env node
// Genera las variantes instalables a partir de src/<lang>, la única fuente de verdad.
//
//   node scripts/build.mjs           todos los idiomas
//   node scripts/build.mjs es        solo uno
//
// Salida (no se edita a mano ni se versiona):
//   dist/<lang>/claude/.claude   Claude Code: agents, skills, CLAUDE.md
//   dist/<lang>/cursor/.cursor   Cursor: agents, skills, rules/agentic-testing.mdc
//   dist/<lang>/*.md, *.html     documentación para personas
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const DIST = join(ROOT, 'dist');

const TEXT = {
  es: {
    rule: 'Reglas del flujo de testing agéntico (coordinador y subagentes de QA)',
    load: (list) => `Antes de empezar, lee la(s) skill(s) que usas: ${list}. Sigue sus pasos.`,
  },
  en: {
    rule: 'Agentic testing flow rules (QA coordinator and subagents)',
    load: (list) => `Before you start, read the skill(s) you use: ${list}. Follow their steps.`,
  },
};

// Claves de frontmatter que Cursor no usa.
const CLAUDE_ONLY = /^(tools|disallowedTools|skills|maxTurns):/;

const read = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const write = (p, s) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s); };

export function splitFrontmatter(text, file) {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  if (!m) throw new Error(`${file}: falta el frontmatter`);
  return { head: m[1].split('\n'), body: m[2] };
}

export function toCursorAgent(text, lang, file) {
  const { head, body } = splitFrontmatter(text, file);
  const field = (k) => (head.find((l) => l.startsWith(`${k}:`)) ?? '').slice(k.length + 1).trim();
  const readonly = /\bWrite\b/.test(field('disallowedTools'));
  const skills = field('skills').split(',').map((s) => s.trim()).filter(Boolean);

  const lines = body.split('\n').filter((l) => !l.startsWith('<!-- project-setup'));
  if (skills.length) {
    const at = lines.findIndex((l) => /^(# |You are |Eres )/.test(l));
    if (at < 0) throw new Error(`${file}: no encuentro dónde insertar la carga de skills`);
    const list = skills.map((s) => `\`.cursor/skills/${s}/SKILL.md\``).join(', ');
    lines.splice(at + 1, 0, '', TEXT[lang].load(list));
  }
  const fm = [...head.filter((l) => !CLAUDE_ONLY.test(l)), `readonly: ${readonly}`];
  return `---\n${fm.join('\n')}\n---\n${lines.join('\n')}`;
}

function build(lang) {
  const src = join(SRC, lang);
  const out = join(DIST, lang);
  rmSync(out, { recursive: true, force: true });

  const claude = join(out, 'claude', '.claude');
  const cursor = join(out, 'cursor', '.cursor');
  for (const dst of [claude, cursor]) cpSync(join(src, 'skills'), join(dst, 'skills'), { recursive: true });
  cpSync(join(src, 'agents'), join(claude, 'agents'), { recursive: true });

  const rules = read(join(src, 'rules.md'));
  write(join(claude, 'CLAUDE.md'), rules);
  write(join(cursor, 'rules', 'agentic-testing.mdc'),
    `---\ndescription: ${TEXT[lang].rule}\nalwaysApply: true\n---\n\n${rules}`);

  for (const f of readdirSync(join(src, 'agents')).filter((n) => n.endsWith('.md'))) {
    write(join(cursor, 'agents', f), toCursorAgent(read(join(src, 'agents', f)), lang, basename(f)));
  }
  cpSync(join(src, 'docs'), out, { recursive: true });
  console.log(`ok ${lang} -> dist/${lang}`);
}

const langs = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(TEXT);
for (const lang of langs) {
  if (!TEXT[lang] || !existsSync(join(SRC, lang))) { console.error(`idioma desconocido: ${lang}`); process.exit(1); }
  build(lang);
}
