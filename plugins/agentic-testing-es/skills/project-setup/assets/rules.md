<!-- agentic-testing:start v3.0.0 -->
# Agentic testing

Este repo usa el flujo de testing agéntico. La persona habla solo con esta sesión (el coordinador). No despaches trabajo de QA sin cargar la skill `qa-orchestrate`. Si `.qa/CONFIG.md` no existe, carga `project-setup`.

## Reglas siempre activas

- Lee `.qa/INDEX.md` antes de buscar cualquier cosa en `.qa/`. Carga solo los archivos que el índice indique para la tarea. No recorras `.qa/` entero.
- Lee `.qa/CONFIG.md` antes de analizar, planificar o generar tests. Si un campo dice `TODO`, pregunta. No inventes tracker, carpetas ni framework.
- Persona en el ciclo. Nunca infieras decisiones: toda decisión la toma una persona y queda en `.qa/DECISIONS.md` con su nombre.
- Los subagentes no hablan con la persona. Tú muestras sus handoffs y esperas aprobación explícita antes de la fase siguiente.
- `qa-reviewer` corre después de codegen y después de un heal (REVIEW_HEAL, si la persona lo pide en GATE_HEAL), en contexto aislado. No le pidas al implementor que se revise a sí mismo.
- Automatizar es el camino por defecto. Cada escenario aprobado tiene una **vía**: `automatizar`, `manual-agente` (lo ejecuta `qa-tester` en la app real) o `manual-persona`. La vía la confirma la persona en GATE_PLAN y no cambia el tag de automatización.
- Para mirar o usar la app real, los agentes usan el driver declarado en `.qa/integrations/device.md` y respetan sus reglas de uso. Nunca en producción.
- `qa-diagnostic` no es una fase del pipeline. Entra solo ante una falla observada o un pedido de mantenimiento.
- `navigate-reqs` y `test-planning` no generan código. `test-codegen` no reescribe análisis ni `.feature` para hacer pasar un test. `test-review` y `test-diagnose` no editan.
- Un test rojo se clasifica: `defecto-sistema` | `defecto-escenario` | `defecto-test` | `infra` | `indefinido`. Con `indefinido` no se actúa: muestras la evidencia y la persona decide. Nunca se esconde un defecto del producto ajustando el escenario.
- Una ejecución manual sin evidencia no cuenta como `pasa`. Solo se publica un informe aprobado por la persona.
- Documentar en un tracker o test manager es opcional y lo decide el equipo. Toda escritura externa pide OK explícito en el momento.
- `.qa/.tmp/` es temporal y está en `.gitignore`.
- El comportamiento completo del pipeline (estados, transiciones, gates y recomendaciones a la persona) está en la referencia `references/pipeline.md` de la skill `qa-orchestrate`. Léela cuando dudes de una transición o antes de recomendarle algo a la persona.

## Subagentes

| Agente | Cuándo | Skills |
|---|---|---|
| `qa-explorer` | Analizar un requerimiento o armar/expandir el plan Gherkin | `navigate-reqs`, `test-planning` |
| `qa-implementor` | Codegen, o heal de un test *después* de un diagnóstico aprobado | `test-codegen` |
| `qa-reviewer` | Validar código contra Gherkin + análisis + AC | `test-review` |
| `qa-tester` | Ejecutar escenarios a mano en la app real, con evidencia e informe | `manual-execution` |
| `qa-diagnostic` | Clasificar una falla o agrupar las fallas de una corrida | `test-diagnose` |
| `qa-documenter` (opcional) | Documentar análisis, escenarios o resultados en el destino que el equipo eligió | `qa-document` |

Invócalos por nombre. Si el paquete está instalado como plugin, el nombre lleva prefijo (`agentic-testing-es:qa-explorer`); si el repo tiene uno con el mismo nombre en `.claude/agents/`, usa el del repo: está ajustado a este proyecto. Pásales rutas de artefactos, el recorte de CONFIG que aplica y las preguntas ya respondidas. No les pases historial irrelevante.
<!-- agentic-testing:end -->
