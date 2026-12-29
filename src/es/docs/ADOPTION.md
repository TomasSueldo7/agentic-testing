# Guía de adopción

Cómo llevar este paquete a un repo.

## 1. Copiar

**Claude Code:** copia `claude/.claude/` a la raíz del repo. Si el repo ya tiene `CLAUDE.md`, `project-setup` agrega la sección "Agentic testing" en vez de reemplazarlo.

**Cursor:** copia `cursor/.cursor/` a la raíz del repo.

No copies nada a `.qa/`: lo genera el setup.

## 2. Correr el setup

```
Configura el proyecto para testing agéntico.
```

`project-setup` hace cuatro pasos:

1. **Detectar** — frameworks, carpetas, runner, ambientes, tracker, MCPs conectados, si ya hay un `.qa/` viejo.
2. **Decidir** — entrevista por bloques: identidad, tracker y fuentes (incluido diseño), layout de tests, dominios iniciales, convenciones de la casa, ambientes, IDs, documentación externa. Cada respuesta queda en `DECISIONS.md` con tu nombre.
3. **Generar** — `.qa/` (índices, CONFIG, DECISIONS, convenciones), `.gitignore`, tools de MCP de cada agente (Claude Code), reglas del repo.
4. **Validar** — consistencia y resumen.

Lo que no sepas todavía, respóndelo con "después": queda en `TODO` y se pregunta cuando haga falta. Una CONFIG chica y cierta es mejor que una completa e inventada.

## 3. Primera corrida

Elige un issue chico, una sola superficie, con AC claros:

```
Analiza <ID>. Sigue qa-orchestrate. No te saltes gates.
```

Espera el handoff del análisis, corrige, y recién después el plan.

## 4. Dónde se arregla cada cosa

| Síntoma | Dónde se arregla |
|---|---|
| Resuelve mal el ID o el proyecto | CONFIG → Identidad / Tracker |
| Busca docs por el issue en vez de la épica | CONFIG → Fuentes + `navigate-reqs/references/sources.md` |
| No puede leer el tracker desde el explorer | `tools:` de `qa-explorer` (re-sync del setup) |
| Parte mal FE/BE | CONFIG → "Issues partidos por capa" |
| Crea un plan nuevo cuando debía expandir | Tú en el gate; después, el índice del dominio |
| Mete Look & Feel en Gherkin | Rechaza en el gate. No toques la skill |
| Codegen inventa un layout | CONFIG → Layout de tests + `conventions/folders.md` |
| Codegen ignora el naming del repo | `conventions/naming.md`, marcada mandatoria |
| El reviewer es blando | No bajes severidades en la skill: devuelve el informe |
| El agente responde él las ambigüedades | Rechaza el handoff |
| Un test rojo "se arregló" cambiando el Then | Rechaza el handoff: es `defecto-sistema` o `defecto-escenario` |
| Quiere re-analizar un ticket porque se rompió un selector | Flujo de diagnóstico, no pipeline |
| Un agente carga demasiado contexto | Revisa presupuestos de índices y compacta CONTEXT |
| CONFIG crece con historia | Mueve la historia a DECISIONS.md |

No agregues casos de un solo producto dentro de las skills. Eso vive en CONFIG, en `conventions/` o en un `references/` propio de tu fork.

## 5. Cambiar una decisión

```
Cambiemos la decisión de <tema>.
```

`project-setup` en modo "cambio de decisión": agrega una entrada nueva en DECISIONS.md (con `Reemplaza: D-NNN`) y actualiza CONFIG o la convención. Nunca se edita una entrada vieja.

## 6. Migrar desde la versión anterior

Si el repo ya usa la versión anterior (`.qa/domains/<d>.md`, `.qa/PLANS-INDEX.md`, CONFIG con notas fechadas), corre el setup: detecta el layout viejo y propone la migración dominio por dominio (ver `project-setup/steps/3-generate.md`, "Migración"). Los planes `.qa/<dominio>/<capacidad>.md` y los `.feature` no cambian.

## 7. Recordatorios de runtime

**Claude Code**

- Los subagentes solo precargan las skills de su frontmatter (`skills:`).
- Un subagente con `tools:` solo ve esas tools: las de MCP se agregan por nombre en el setup. El explorer recibe solo lectura; el documenter, solo los destinos activos.
- Los subagentes no pueden preguntarle a la persona: las preguntas vuelven en el handoff.
- `qa-reviewer` y `qa-diagnostic` no tienen escritura: el coordinador guarda sus handoffs.
- No uses los agentes genéricos (Explore, Plan) para este flujo: no precargan estas skills.

**Cursor**

- Los agentes de `.cursor/agents/` leen su skill al empezar (lo indica su primera instrucción).
- No hay lista de tools por agente: las restricciones están en las instrucciones, y reviewer y diagnostic son `readonly`.
- La regla `agentic-testing.mdc` está siempre activa.

## 8. Mantener el paquete

La fuente de verdad es `claude/.claude/`. La variante Cursor se regenera con:

```
bash build-cursor.sh es
```
