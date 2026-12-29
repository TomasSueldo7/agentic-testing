# Paso 3 — Generar

Requiere el OK del cierre del Paso 2. Si un archivo ya existe, muestra el diff y pide OK antes de tocarlo.

## 3a — `.qa/` desde el esqueleto

Copia `assets/qa-skeleton/` a `.qa/`:

| Origen | Destino | Cómo |
|---|---|---|
| `INDEX.md` | `.qa/INDEX.md` | Completa "Raíces del repo" desde el Bloque 3. Una fila por dominio del Bloque 4 (si hubo) |
| `CONFIG.md` | `.qa/CONFIG.md` | Completa con las decisiones. Lo no decidido queda `TODO`. En la columna "Decisión", el `D-NNN` correspondiente |
| `DECISIONS.md` | `.qa/DECISIONS.md` | Una entrada por decisión del Paso 2, desde `D-001`, `Origen: setup` |
| `conventions/*` | `.qa/conventions/` | Completa lo que el equipo definió; el resto queda en `TODO` |
| `integrations/device.md` | `.qa/integrations/device.md` | Solo si el Bloque 6 declaró al menos una superficie. Deja solo las que se usan. Complétalo con `references/connect-tools.md` |
| `integrations/test-manager.md` | `.qa/integrations/test-manager.md` | Solo si el Bloque 8 declaró un test manager. Si quedó para después, no lo crees |
| `domain/INDEX.md`, `domain/CONTEXT.md` | `.qa/<dominio>/` | Solo para los dominios del Bloque 4. Si no hubo, no crees carpetas: las crea `navigate-reqs` |
| `gitignore.snippet` | `.gitignore` | Agrega la línea si falta |

No copies a CONFIG el porqué de las decisiones: va en DECISIONS.md.

Si existe `.qa/SETUP-PROPOSAL.md`, muévelo a `.qa/.tmp/setup/SETUP-PROPOSAL.md` una vez generado `.qa/`: lo confirmado ya vive en CONFIG y DECISIONS. No copies a CONFIG propuestas sin confirmar.

## 3b — Agentes y skills

**Con el paquete copiado:** verifica que los agentes y skills estén en `<ai-dir>` y ajusta ahí la línea `tools:`.

**Con el plugin:** no copies skills ni agentes al repo, salvo los que necesiten tools que el plugin no trae (ver "Agentes propios del repo").

- Agentes: `qa-explorer`, `qa-implementor`, `qa-reviewer`, `qa-tester`, `qa-diagnostic`, `qa-documenter`.
- Skills: `qa-orchestrate`, `navigate-reqs`, `test-planning`, `test-codegen`, `test-review`, `manual-execution`, `test-diagnose`, `qa-document`, `project-setup`.

### Tools de MCP por agente (solo Claude Code)

En Claude Code, un subagente con `tools:` en el frontmatter solo ve esas tools. Usa `assets/agent-tools.md` y los nombres exactos que listaste en el Paso 1e:

- `qa-explorer`: agrega las tools de **lectura** del tracker y de las fuentes declaradas (wiki, diseño si está activo).
- `qa-documenter`: agrega las tools de **lectura y escritura** de los destinos de "Documentación externa" y del test manager. Si el acceso es por CLI o API, agrega `Bash`.
- `qa-tester`, `qa-explorer`, `qa-implementor` y `qa-diagnostic`: agrega `mcp__<server>__*` de cada driver de `device.md`. Vienen con los nombres habituales; reemplázalos por los reales y quita los que no se usan.
- `qa-diagnostic`: si en el Bloque 2 se decidió que puede leer el tracker, agrega las tools de **lectura** del tracker; si no, ninguna.
- Ningún otro agente recibe tools de escritura externas.

Muestra la línea `tools:` resultante de cada agente antes de escribirla.

### Agentes propios del repo (plugin en Claude Code)

Los agentes del plugin ya ven los drivers con nombre habitual. Un agente va al repo solo si su línea `tools:` tiene que cambiar: lo normal es `qa-explorer` (tracker, wiki) y `qa-documenter` (destinos, test manager). Si nada cambia, no crees ninguno.

1. Copia el archivo con un comando, sin reescribirlo: de `../../agents/<agente>.md` (relativo a la carpeta base de esta skill) a `.claude/agents/<agente>.md`.
2. Cambia solo `tools:` y `disallowedTools:`. Deja `skills:` como está: el prefijo del plugin es necesario.
3. Debajo del frontmatter agrega `<!-- agentic-testing v{{VERSION}}: copia del agente del plugin; solo cambia "tools:". Se regenera al actualizar. -->`.

Quedan los dos en la lista: `qa-explorer` (el del repo, que se usa) y `<plugin>:qa-explorer`. Los agentes nuevos aparecen al reiniciar la sesión.

Claude Code pide permiso para escribir en `.claude/agents/`: dile antes a la persona qué vas a crear y por qué. Si el comando de copia no está permitido, lee el archivo, escríbelo igual y compara los dos con `diff`: solo pueden diferir `tools:`, `disallowedTools:` y el comentario.

### Servers MCP del proyecto

Por cada driver o test manager que use un MCP y no esté registrado, agrégalo al proyecto según `references/connect-tools.md` (`.mcp.json` en Claude Code, `.cursor/mcp.json` en Cursor), mostrando el diff. No registres servers de superficies que el equipo no usa: cada uno ocupa contexto en todas las sesiones.

En Claude Code, cada acción del driver pide permiso. Ofrece agregar a `.claude/settings.json` → `permissions.allow` solo las tools de lectura e interacción del driver; deja afuera las que ejecutan código arbitrario (ej. `browser_run_code_unsafe`, `browser_evaluate`). Es decisión de la persona.

Con el plugin, ofrece también `Read(~/.claude/plugins/cache/agentic-testing/**)`: sin eso, al retomar una sesión Claude Code vuelve a pedir permiso por cada archivo del plugin que lee.

En Cursor no hay lista de tools por agente: los subagentes heredan las del entorno. Las restricciones quedan en las instrucciones de cada agente (y `readonly: true` en reviewer y diagnostic).

## 3c — Reglas del repo

Van en el repo con cualquier instalación: el plugin no las carga solo. El texto es `assets/rules.md`, entero y con sus marcadores `agentic-testing:start` y `agentic-testing:end`.

- Claude Code: si el repo ya tiene `CLAUDE.md` (raíz o `.claude/`), agrega el bloque al final; no reemplaces el archivo. Si no tiene, créalo con ese bloque.
- Cursor: `.cursor/rules/agentic-testing.mdc`, con `alwaysApply: true` y el bloque (o fusiónala con una regla existente que ya cubra QA).

Las reglas propias del equipo van fuera de los marcadores: lo de adentro se reemplaza en cada actualización.

## 3d — Migración desde un layout viejo (si el Paso 1f lo detectó)

Propón la migración; no la ejecutes sin OK. Mapeo:

| Layout viejo | Layout nuevo |
|---|---|
| `.qa/domains/<d>.md` (narrativa) | `.qa/<d>/CONTEXT.md` (solo lo vigente) + `.qa/<d>/HISTORY.md` (lo histórico, con fecha) |
| `.qa/domains/<d>.md` → "Planes de prueba", "Identificadores de escenario", "Documentación de referencia" | `.qa/<d>/INDEX.md` |
| `.qa/PLANS-INDEX.md` | Una fila por dominio en `.qa/INDEX.md` + una fila por plan en `.qa/<d>/INDEX.md`. Las listas de issues por plan no se migran: se buscan por tag |
| Notas fechadas dentro de `CONFIG.md` ("Actualización 2026-…", "Notas de adopción") | Una entrada por decisión en `DECISIONS.md` (responsable: la persona que figure; si no figura, "sin registro" y se pide confirmación) + CONFIG con solo el valor vigente |
| `.qa/<d>/<capacidad>.md` (planes índice) | Sin cambios |

Hazlo dominio por dominio, mostrando el diff de cada uno. Los artefactos de `.qa/.tmp/` no se migran.

## 3e — Reporte del paso

```
Generado:
  .qa/INDEX.md, CONFIG.md (N TODO), DECISIONS.md (D-001…D-0NN)
  .qa/conventions/ (mandatorias: …)
  .qa/<dominio>/ × N
  .qa/integrations/ device.md (superficies: …) · test-manager.md (nivel: …) | sin conectar
  .gitignore: .qa/.tmp/ agregado | ya estaba
Paquete: {{VERSION}} como plugin | copia
Agentes ajustados: [con plugin: solo los creados en .claude/agents/, o "ninguno"]
  qa-explorer — tools de lectura: …
  qa-documenter — destinos: … | sin destinos activos
  qa-tester, qa-explorer, qa-implementor, qa-diagnostic — drivers: …
MCP registrados en el proyecto: … (reinicia la sesión para usarlos)
Reglas del repo: CLAUDE.md (sección agregada) | .cursor/rules/agentic-testing.mdc
```
