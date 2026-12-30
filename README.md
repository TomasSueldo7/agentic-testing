# agentic-testing

Flujo de testing agéntico con una persona en el ciclo, para Claude Code y Cursor. Va del requerimiento al plan Gherkin, y de ahí a tests automatizados o a una ejecución manual hecha por el agente en la app real, con evidencia. Funciona con cualquier framework, driver de dispositivos, tracker o test manager.

- Sitio, con guía y descargas: https://tomassueldo7.github.io/agentic-testing/
- Qué es y cómo está pensado: [`src/es/docs/README.md`](src/es/docs/README.md) · [English](src/en/docs/README.md)
- Instalarlo o actualizarlo: [`src/es/docs/ADOPTION.md`](src/es/docs/ADOPTION.md) · [English](src/en/docs/ADOPTION.md)
- Uso diario: [`src/es/docs/GUIA-DE-USO.md`](src/es/docs/GUIA-DE-USO.md) · [English](src/en/docs/USAGE-GUIDE.md)
- Cambios por versión: [`CHANGELOG.md`](CHANGELOG.md) · [English](CHANGELOG.en.md)

## Instalación rápida (Claude Code)

```
claude plugin marketplace add TomasSueldo7/agentic-testing --scope project
claude plugin install agentic-testing-es@agentic-testing --scope project
```

Después, en el repo de tests: "Configura el proyecto para testing agéntico."

## Estructura

| Ruta | Qué es |
|---|---|
| `src/<es\|en>/` | Fuente única: `rules.md`, `agents/`, `skills/`, `docs/`, `plugin/` y `guide.mjs`. Los dos idiomas tienen los mismos archivos |
| `src/guide/page.html` | La página de la guía interactiva. Sus conversaciones están en `src/<es\|en>/guide.mjs` |
| `plugins/agentic-testing-<es\|en>/` | **Generado y versionado.** Un plugin que sirve para las dos herramientas: comparten `skills/`; Claude Code usa `agents/` y Cursor, `cursor/agents/` |
| `.claude-plugin/`, `.cursor-plugin/` | **Generado y versionado.** Los catálogos que hacen de este repo un marketplace |
| `scripts/` | El build, sin dependencias |
| `site/` | El sitio (VitePress). Las páginas de la guía salen de `src/<es\|en>/docs`: no hay textos duplicados |
| `dist/` | Generado, sin versionar: variante para copiar, documentación y zips |

```
npm run build      # plugins, catálogos y dist/
npm run check      # falla si lo versionado no coincide con src/
npm run release    # además, los zips y sus checksums en dist/release/
```

## Sitio

```
npm install --prefix site    # una vez
npm run site:dev             # verlo en local mientras se edita
npm run site                 # armarlo en site/.vitepress/dist y revisar enlaces
```

- Para cambiar una página de la guía, edita `src/<es|en>/docs`. Qué sección va en cada página está en `site/pages.mjs`; la portada, en `site/.vitepress/theme/home-text.js`; la guía interactiva, en `src/<es|en>/guide.mjs`.
- `.github/workflows/site.yml` lo publica en GitHub Pages con cada push a `main`. Hay que habilitarlo una vez: Settings → Pages → Source: GitHub Actions.
- El usuario u organización y el nombre del repo se definen en un solo lugar: `"repository": "github:<dueño>/<repo>"` en `package.json`. De ahí salen el comando de instalación, el enlace al código y la dirección del sitio.

## Al hacer un cambio

1. Edita `src/es` y `src/en` en el mismo cambio. Nunca `plugins/`: lo pisa el build.
2. Si cambia algo que los proyectos tienen que incorporar (una sección de CONFIG, un índice), anótalo en "Qué cambia por versión" de `project-setup/references/update.md`.
3. Corre `npm run build` y versiona también lo generado. Completa el cambio en los dos `CHANGELOG`.
4. No nombres clientes ni proyectos reales en skills, agentes o ejemplos.
5. No agregues casos de una herramienta puntual dentro de las skills: van en los perfiles que genera el setup (`.qa/integrations/`).

## Publicar una versión

1. Sube `version` en `package.json`. Sin ese cambio, quienes ya instalaron el plugin no reciben nada.
2. Completa la fecha en `CHANGELOG.md` y `CHANGELOG.en.md`.
3. `npm run release`, y valida: `claude plugin validate . --strict` y `claude plugin validate plugins/agentic-testing-es --strict` (ídem `-en`).
4. Commit, tag `v<versión>` y push. El sitio se publica solo, con los zips de esa versión en Descargas.

## Licencia

© 2026 Tomas Sueldo. Se puede usar gratis, también en el trabajo, con dos condiciones: conservar el nombre del autor y no modificarlo sin su aprobación. El texto completo está en [`LICENSE`](LICENSE), en español y en inglés.

Para pedir un cambio o una aprobación, abre un issue. También puedes mandar un pull request: el autor decide si entra.
