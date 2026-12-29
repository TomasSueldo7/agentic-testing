# Agentic Testing — pipeline genérico de testing agéntico

Flujo de testing agéntico con **una persona en el ciclo**. La persona habla solo con el **coordinador**. El coordinador despacha subagentes. Los subagentes no deciden: devuelven preguntas.

```
Persona  ←→  Coordinador (sesión principal, skill qa-orchestrate)
                │
                ├─ Explorer      navigate-reqs, test-planning
                ├─ Implementor   test-codegen
                ├─ Reviewer      test-review
                ├─ Tester        manual-execution
                ├─ Diagnostic    test-diagnose
                └─ Documenter    qa-document (opcional)
```

El Implementor repara un test (heal) solo después de un diagnóstico aprobado.

- **Pipeline:** análisis → plan Gherkin → código → review, con un gate humano entre cada fase. Automatizar es el camino por defecto.
- **Ejecución manual por el agente:** lo que no se puede o no se quiere automatizar lo ejecuta `qa-tester` en la app real (navegador, emulador, dispositivo o API), con evidencia e informe.
- **Cualquier herramienta:** el pipeline pide capacidades, no marcas. El setup conecta el driver de dispositivos y el test manager que use el equipo.
- **Flujos alternativos** (nunca automáticos): mantenimiento (diagnóstico → heal), regresión en lote (agrupar fallas por causa), plan de ataque de una épica (solo a pedido), ejecución manual a pedido, documentación externa (opcional).
- **Setup:** `project-setup` detecta el repo y entrevista al equipo; cada decisión queda registrada con su responsable.

## Qué hay en este paquete

Seis agentes y nueve skills, para Claude Code y Cursor. Se instalan como plugin o copiados al repo (ver `ADOPTION.md`).

| Pieza | Qué incluye |
|---|---|
| Agentes | `qa-explorer`, `qa-implementor`, `qa-reviewer`, `qa-tester`, `qa-diagnostic`, `qa-documenter` |
| Skills | `qa-orchestrate`, `project-setup`, `navigate-reqs`, `test-planning`, `test-codegen`, `test-review`, `manual-execution`, `test-diagnose`, `qa-document` |
| Reglas | El bloque que el setup agrega a `CLAUDE.md` o a la regla de Cursor |
| Documentación | `README.md`, `ADOPTION.md`, `GUIA-DE-USO.md`, `guia-interactiva.html` |

La plantilla de `.qa/` no se copia a mano: la genera `project-setup`.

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
| 2. Plan Gherkin | Explorer | `test-planning` | Aprobar escenarios, tags de automatización y la vía de cada uno |
| 3. Código | Implementor | `test-codegen` | Aprobar el enfoque y después el diff |
| 4. Review | Reviewer | `test-review` | Aceptar findings o pedir correcciones |
| 5. Ejecución manual (solo los escenarios con vía manual) | Tester | `manual-execution` | Aprobar resultados mirando la evidencia |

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
  integrations/          cómo se usan acá los dispositivos y el test manager
  <dominio>/
    INDEX.md             capacidades (planes), prefijos de ID y próximo número, docs de referencia
    CONTEXT.md           contexto de negocio vigente (lo cargan análisis y plan, nadie más)
    HISTORY.md           lo que salió de CONTEXT al compactar
    <capacidad>.md       plan: trazabilidad ID → issue → .feature
    <capacidad>-e2e.md   E2E de dominio
    attack-plan.md       solo si se pidió
    executions/          informes de ejecución manual, uno por corrida
    replays/             guiones para repetir una ejecución manual sin el agente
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

Cada equipo tiene su forma de documentar (comentarios, subtareas con su propio nombre, issues de validación separados, un test manager, wiki) y la va a ir ajustando. Por eso no hay subtareas hardcodeadas: el equipo declara en CONFIG qué documenta, dónde y cuándo se ofrece, y el agente opcional `qa-documenter` lo ejecuta en dos tiempos (preview + OK).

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

### 9. El tag dice si se puede automatizar; la vía, qué se va a hacer

`@auto-candidate` / `@possible-auto` / `@manual` describen al escenario. La **vía** (`automatizar`, `manual-agente`, `manual-persona`) es una decisión del equipo que se toma en GATE_PLAN y vive en el plan. Están separadas para que ejecutar algo a mano hoy no borre que mañana se puede automatizar.

### 10. Sin evidencia no hay `pasa`

`qa-tester` maneja la app como una persona y guarda una captura de cada `Then`. Una falla se repite desde un estado limpio antes de informarla. La persona aprueba los resultados mirando la evidencia, y solo un informe aprobado se publica.

Si un escenario manual se va a repetir, el agente ofrece guardar un **guion**: la próxima vez se corre con un comando, sin gastar otra ejecución del agente. Un guion en verde con capturas vale como `pasa`; uno en rojo no es un resultado, y el agente recorre a mano solo ese escenario. No reemplaza a un test automatizado: no pasa por review ni entra a la suite.

### 11. Las herramientas se conectan por capacidades

Ninguna skill sabe cómo funciona un test manager o un driver en particular. `.qa/integrations/` guarda, para cada capacidad (crear un caso, reportar un resultado, capturar a un archivo), la tool, el comando, el endpoint o el archivo que usa este equipo. Lo que la herramienta no ofrece tiene una alternativa definida, y siempre queda el informe en el repo.

## Cómo arrancar

En un repo con el paquete instalado:

```
Configura el proyecto para testing agéntico.        → project-setup
Analiza PROJ-123 y sigue el flujo de testing agéntico.   → qa-orchestrate
Se rompió AB-04. Diagnostica; no hagas heal sin que yo elija la clase.
Agrupa por causa las fallas de esta corrida: <ruta al reporte>.
Arma un plan de ataque de la épica PROJ-10.
Ejecuta AB-01 a mano en el emulador.                     → qa-tester
Corre la regresión manual de checkout y reporta la ejecución.
Conecta el test manager.                                 → project-setup
```

Ver `ADOPTION.md` para la instalación paso a paso y [`GUIA-DE-USO.md`](GUIA-DE-USO.md) para el uso diario: diagramas del flujo, qué verifica cada paso, reglas del revisor, clases de defecto y qué hacer si algo sale mal. Para recorrerlo de forma visual, abre [`guia-interactiva.html`](guia-interactiva.html) en el navegador: mapa clickeable del pipeline, un issue paso a paso y el árbol para clasificar un rojo.
