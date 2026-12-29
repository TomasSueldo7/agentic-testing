# agentic-testing

Flujo de testing agéntico con una persona en el ciclo, para Claude Code y Cursor. Va del requerimiento al plan Gherkin, y de ahí a tests automatizados o a una ejecución manual hecha por el agente en la app real, con evidencia. Funciona con cualquier framework, driver de dispositivos, tracker o test manager.

- Qué es y cómo está pensado: [`src/es/docs/README.md`](src/es/docs/README.md) · [English](src/en/docs/README.md)
- Instalarlo o actualizarlo: [`src/es/docs/ADOPTION.md`](src/es/docs/ADOPTION.md) · [English](src/en/docs/ADOPTION.md)
- Uso diario: [`src/es/docs/GUIA-DE-USO.md`](src/es/docs/GUIA-DE-USO.md) · [English](src/en/docs/USAGE-GUIDE.md)
- Cambios por versión: [`CHANGELOG.md`](CHANGELOG.md)

## Instalación rápida (Claude Code)

```
claude plugin marketplace add <este repo> --scope project
claude plugin install agentic-testing-es@agentic-testing --scope project
```

Después, en el repo de tests: "Configura el proyecto para testing agéntico."

## Estructura

| Ruta | Qué es |
|---|---|
| `src/<es\|en>/` | Fuente única: `rules.md`, `agents/`, `skills/`, `docs/`, `plugin/`. Los dos idiomas tienen los mismos archivos |
| `plugins/agentic-testing-<es\|en>/` | **Generado y versionado.** Un plugin que sirve para las dos herramientas: comparten `skills/`; Claude Code usa `agents/` y Cursor, `cursor/agents/` |
| `.claude-plugin/`, `.cursor-plugin/` | **Generado y versionado.** Los catálogos que hacen de este repo un marketplace |
| `scripts/` | El build, sin dependencias |
| `dist/` | Generado, sin versionar: variante para copiar, documentación y zips |

```
npm run build      # plugins, catálogos y dist/
npm run check      # falla si lo versionado no coincide con src/
npm run release    # además, los zips y sus checksums en dist/release/
```

## Al hacer un cambio

1. Edita `src/es` y `src/en` en el mismo cambio. Nunca `plugins/`: lo pisa el build.
2. Si cambia algo que los proyectos tienen que incorporar (una sección de CONFIG, un índice), anótalo en "Qué cambia por versión" de `project-setup/references/update.md`.
3. Corre `npm run build` y versiona también lo generado.
4. No nombres clientes ni proyectos reales en skills, agentes o ejemplos.
5. No agregues casos de una herramienta puntual dentro de las skills: van en los perfiles que genera el setup (`.qa/integrations/`).

## Publicar una versión

1. Sube `version` en `package.json`. Sin ese cambio, quienes ya instalaron el plugin no reciben nada.
2. Completa `CHANGELOG.md`.
3. `npm run release`, y valida: `claude plugin validate . --strict` y `claude plugin validate plugins/agentic-testing-es --strict` (ídem `-en`).
4. Commit, tag `v<versión>` y push. Sube los zips y `SHA256SUMS.txt` a la publicación.
