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
| `domain/INDEX.md`, `domain/CONTEXT.md` | `.qa/<dominio>/` | Solo para los dominios del Bloque 4. Si no hubo, no crees carpetas: las crea `navigate-reqs` |
| `gitignore.snippet` | `.gitignore` | Agrega la línea si falta |

No copies a CONFIG el porqué de las decisiones: va en DECISIONS.md.

Si existe `.qa/SETUP-PROPOSAL.md`, muévelo a `.qa/.tmp/setup/SETUP-PROPOSAL.md` una vez generado `.qa/`: lo confirmado ya vive en CONFIG y DECISIONS. No copies a CONFIG propuestas sin confirmar.

## 3b — Agentes y skills

Copia (o verifica que estén) los agentes y skills del paquete en `<ai-dir>`:

- Agentes: `qa-explorer`, `qa-implementor`, `qa-reviewer`, `qa-diagnostic`, `qa-documenter`.
- Skills: `qa-orchestrate`, `navigate-reqs`, `test-planning`, `test-codegen`, `test-review`, `test-diagnose`, `qa-document`, `project-setup`.

### Tools de MCP por agente (solo Claude Code)

En Claude Code, un subagente con `tools:` en el frontmatter solo ve esas tools. Usa `assets/agent-tools.md` y los nombres exactos que listaste en el Paso 1e:

- `qa-explorer`: agrega las tools de **lectura** del tracker y de las fuentes declaradas (wiki, diseño si está activo).
- `qa-documenter`: agrega las tools de **lectura y escritura** de los destinos de "Documentación externa".
- `qa-diagnostic`: si en el Bloque 2 se decidió que puede leer el tracker, agrega las tools de **lectura** del tracker; si no, ninguna.
- Ningún otro agente recibe tools de escritura externas.

Muestra la línea `tools:` resultante de cada agente antes de escribirla.

En Cursor no hay lista de tools por agente: los subagentes heredan las del entorno. Las restricciones quedan en las instrucciones de cada agente (y `readonly: true` en reviewer y diagnostic).

## 3c — Reglas del repo

- Claude Code: si el repo ya tiene `CLAUDE.md` (raíz o `.claude/`), agrega la sección "Agentic testing" del paquete; no reemplaces el archivo. Si no tiene, copia el del paquete.
- Cursor: copia `.cursor/rules/agentic-testing.mdc` (o fusiónala con una regla existente que ya cubra QA).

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
  .gitignore: .qa/.tmp/ agregado | ya estaba
Agentes ajustados:
  qa-explorer — tools de lectura: …
  qa-documenter — destinos: … | sin destinos activos
Reglas del repo: CLAUDE.md (sección agregada) | .cursor/rules/agentic-testing.mdc
```
