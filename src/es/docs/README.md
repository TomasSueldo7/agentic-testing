# Agentic Testing v2 — pipeline genérico de testing agéntico

Flujo de testing agéntico con **una persona en el ciclo**. La persona habla solo con el **coordinador**. El coordinador despacha subagentes. Los subagentes no deciden: devuelven preguntas.

```
Persona  ←→  Coordinador (sesión principal, skill qa-orchestrate)
                  │
   ┌──────────────┼──────────────┬──────────────┬──────────────┐
   ▼              ▼              ▼              ▼              ▼
Explorer     Implementor     Reviewer      Diagnostic     Documenter (opcional)
navigate-reqs  test-codegen   test-review   test-diagnose  qa-document
test-planning
                  ▲
                  └── heal SOLO después de un diagnóstico aprobado
```

- **Pipeline:** análisis → plan Gherkin → código → review, con un gate humano entre cada fase.
- **Flujos alternativos** (nunca automáticos): mantenimiento (diagnóstico → heal), regresión en lote (agrupar fallas por causa), plan de ataque de una épica (solo a pedido), documentación externa (opcional).
- **Setup:** `project-setup` detecta el repo y entrevista al equipo; cada decisión queda registrada con su responsable.

Esta versión une lo mejor de las dos generaciones anteriores (el catálogo de codegen y el setup del linaje de julio, y la arquitectura orquestada de septiembre) con lo aprendido en un proyecto real (Maestro + Playwright, Jira, decenas de dominios).

## Qué hay en este paquete

```
es/
  claude/.claude/        → para Claude Code (copiar a la raíz del repo)
    CLAUDE.md
    agents/   qa-explorer, qa-implementor, qa-reviewer, qa-diagnostic, qa-documenter
    skills/   qa-orchestrate, project-setup, navigate-reqs, test-planning,
              test-codegen, test-review, test-diagnose, qa-document
  cursor/.cursor/        → para Cursor (generado desde claude/ con build-cursor.sh)
    agents/  rules/agentic-testing.mdc  skills/
  README.md  ADOPTION.md  GUIA-DE-USO.md  guia-interactiva.html
```

La plantilla de `.qa/` no se copia a mano: la genera `project-setup` desde `skills/project-setup/assets/qa-skeleton/`.

## Contrato con la persona (no negociable)

1. Ningún subagente habla con la persona.
2. Ninguna decisión se infiere. Si falta un dato, se devuelve una pregunta y el flujo se detiene.
3. Cada fase produce un artefacto y un **handoff**. El coordinador lo muestra y espera aprobación explícita antes de la fase siguiente.
4. Toda decisión tiene un responsable (la persona que interactúa con el agente) y queda en `.qa/DECISIONS.md`.
5. Escribir en un sistema compartido (tracker, test manager, wiki) es opcional y siempre pide OK en el momento.
6. El Reviewer corre en otra ventana de contexto. Nunca revisa el mismo agente que implementó.

## Fases y gates

| Fase | Quién | Skill | Gate |
|---|---|---|---|
| 1. Análisis | Explorer | `navigate-reqs` | Aprobar el análisis o responder gaps |
| 2. Plan Gherkin | Explorer | `test-planning` | Aprobar escenarios y tags de automatización |
| 3. Código | Implementor | `test-codegen` | Aprobar el enfoque y después el diff |
| 4. Review | Reviewer | `test-review` | Aceptar findings o pedir correcciones |

| Flujo alternativo | Quién | Skill | Gate |
|---|---|---|---|
| Diagnóstico (una falla) | Diagnostic | `test-diagnose` | Clase y acción |
| Diagnóstico en lote | Diagnostic | `test-diagnose` (batch) | Clase y acción **por grupo de fallas** |
| Heal | Implementor | `test-codegen` (heal) | Aprobar el parche, nunca un cambio silencioso del escenario |
| Plan de ataque | Explorer | `test-planning` (attack-plan) | Lotes y orden |
| Documentación | Documenter | `qa-document` | Payload exacto, destino por destino |

## Decisiones de diseño

### 1. `.qa/` tiene índices para agentes, no para personas

El objetivo es que cada agente cargue **solo** los archivos que su tarea necesita y que el sistema escale a decenas de dominios.

```
.qa/
  INDEX.md               raíz: una fila por dominio, raíces del repo, recetas de búsqueda, qué cargar por tarea
  CONFIG.md              configuración vigente (solo estado actual)
  DECISIONS.md           log de decisiones con responsable (solo crece)
  conventions/           reglas de la casa para codegen
  <dominio>/
    INDEX.md             capacidades (planes), prefijos de ID y próximo número, docs de referencia
    CONTEXT.md           contexto de negocio vigente (lo cargan análisis y plan, nadie más)
    HISTORY.md           lo que salió de CONTEXT al compactar
    <capacidad>.md       plan: trazabilidad ID → issue → .feature
    <capacidad>-e2e.md   E2E de dominio
    attack-plan.md       solo si se pidió
  .tmp/<ID>/             análisis, gaps, handoffs, exports (gitignored)
```

- **Navegación jerárquica:** `INDEX.md` → `<dominio>/INDEX.md` → el plan → los `.feature`. Nunca se recorre `.qa/` entero.
- **Lo que se puede buscar por tag no se indexa a mano.** "¿Qué escenarios cubren el issue X?" es un `grep "@X"` sobre los `.feature`; "¿dónde está implementado AB-01?" es un `grep "AB-01"` sobre el código. Los índices no guardan listas de issues: así no se desactualizan ni crecen sin control.
- **Presupuestos:** índice raíz ≤ 100 líneas, índice de dominio ≤ 150, CONTEXT ≤ 300, plan ≤ 300, CONFIG ≤ 250. Al pasarse, se compacta (lo no vigente va a `HISTORY.md` o `DECISIONS.md` con un puntero).
- **Celdas de una línea.** Fechas sin texto. La prosa va al plan o a DECISIONS.

### 2. CONFIG describe el presente; DECISIONS, la historia

`CONFIG.md` solo tiene valores vigentes y cita la decisión que los fijó (`D-012`). `DECISIONS.md` es un log que solo crece, con fecha, alcance, responsable y qué reemplaza. Así CONFIG no se convierte en un changelog de 40 KB que cada agente tiene que leer.

### 3. El análisis es temporal

`.qa/.tmp/<ID>/analysis.md` es un snapshot del issue en el momento del análisis. No se versiona: el ticket cambia. Lo que se acumula entre issues es el dominio (`INDEX.md` + `CONTEXT.md`) y los planes.

### 4. Documentar afuera es opcional y lo decide el equipo

Cada equipo tiene su forma de documentar (comentarios, subtareas con su propio nombre, issues de validación separados, Xray, Zephyr, TestRail, wiki) y la va a ir ajustando. Por eso no hay subtareas hardcodeadas: el equipo declara en CONFIG qué documenta, dónde y cuándo se ofrece, y el agente opcional `qa-documenter` lo ejecuta en dos tiempos (preview + OK).

### 5. Codegen en tres capas

1. **Adapter** del framework — corto, siempre se carga.
2. **Convenciones de la casa** (`.qa/conventions/`) — siempre, y ganan.
3. **Patrones profundos** (`test-codegen/references/patterns/`) — solo cuando hay que crear algo que el repo todavía no tiene (el primer page object, el primer fixture de auth).

### 6. Defecto del sistema ≠ error del escenario ≠ error del test

| Clase | Qué es | Qué está prohibido |
|---|---|---|
| `defecto-sistema` | El producto no hace lo que el escenario aprobado describe | Cambiar el Then, relajar la aserción, skip |
| `defecto-escenario` | El Gherkin o el AC están mal | Corregirlo en el código "como si el producto tuviera razón" |
| `defecto-test` | Selector, espera, fixture, page object | Disfrazarlo de bug de producto o de cambio de escenario |
| `infra` | El entorno no permitió correr | Diagnosticar test por test |
| `indefinido` | No hay evidencia suficiente para separar sistema de test | Actuar (heal, bug o cambio de escenario) antes de que la persona decida con la evidencia a la vista |

### 7. Las preferencias del equipo se deciden en el setup

Naming, carpetas, selectores, política de datos, comentarios, ambientes, qué se documenta: no tienen default oculto. `project-setup` muestra lo inferido y ejemplos, y el equipo decide. Se pueden cambiar cuando quieran ("cambiemos la decisión de X"), y el cambio queda en DECISIONS.md.

### 8. El plan de ataque es a pedido

El pipeline trabaja issue por issue. Agrupar una épica entera en lotes es útil, pero solo cuando la persona lo pide.

## Cómo arrancar

En un repo con el paquete copiado:

```
Configura el proyecto para testing agéntico.        → project-setup
Analiza PROJ-123 y sigue el flujo de testing agéntico.   → qa-orchestrate
Se rompió AB-04. Diagnostica; no hagas heal sin que yo elija la clase.
Agrupa por causa las fallas de esta corrida: <ruta al reporte>.
Arma un plan de ataque de la épica PROJ-10.
Documenta los escenarios de PROJ-123 en Xray.
```

Ver `ADOPTION.md` para la instalación paso a paso y [`GUIA-DE-USO.md`](GUIA-DE-USO.md) para el uso diario: diagramas del flujo, qué verifica cada paso, reglas del revisor, clases de defecto y qué hacer si algo sale mal. Para recorrerlo de forma visual, abre [`guia-interactiva.html`](guia-interactiva.html) en el navegador: mapa clickeable del pipeline, un issue paso a paso y el árbol para clasificar un rojo.
