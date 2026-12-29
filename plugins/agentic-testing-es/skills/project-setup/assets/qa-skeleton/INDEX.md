# Índice QA (para agentes)

> Punto de entrada de `.qa/`. Es un índice para agentes, no un documento para personas.
> No cargues otros archivos de `.qa/` sin pasar por acá. Carga solo lo que la tarea necesita.
> Presupuesto: este archivo no pasa de 100 líneas. Una fila por dominio, celdas de una línea.

## Dominios

| Dominio | Qué cubre (una línea) | Épicas / padres | Prefijos de escenario | Índice del dominio |
|---|---|---|---|---|
<!-- | checkout | Carrito, pago y confirmación | PROJ-10 | CK, PG | checkout/INDEX.md | -->

## Raíces del repo

Copiadas de CONFIG → "Layout de tests". Son las rutas donde buscar con grep.

| Qué | Ruta |
|---|---|
| Features automatizables | TODO |
| Features manuales | TODO |
| Código de test | TODO |
| Análisis y handoffs (temporal) | `.qa/.tmp/<ID>/` |

## Cómo buscar sin cargar todo

Las preguntas frecuentes se responden con grep sobre los tags, que son la fuente de verdad. No hace falta (ni conviene) mantener listas de issues en los índices.

| Pregunta | Cómo |
|---|---|
| ¿Qué escenarios cubren el issue X? | `grep -rn "@X\b" <features automatizables> <features manuales>` |
| ¿Dónde está implementado el escenario AB-01? | `grep -rn "AB-01" <código de test>` |
| ¿A qué dominio y plan pertenece AB-01? | Prefijo `AB` → tabla de Dominios → `<dominio>/INDEX.md` → plan |
| ¿Todo lo de un plan? | `grep -rln "@<dominio>-<capacidad>" <features>` |
| ¿Ya se analizó el issue X? | `ls .qa/.tmp/X/` (puede no estar: es temporal) y `grep -rln "X" .qa/*/CONTEXT.md` |
| ¿Qué se ejecuta a mano en un plan? | `grep -nE "manual-(agente\|persona)" .qa/<dominio>/<capacidad>.md` |
| ¿Cómo salió AB-01 la última vez que se ejecutó a mano? | `grep -rn "AB-01" .qa/*/executions/` y mirar la fecha más nueva |
| ¿Qué escenarios se pueden repetir sin el agente? | `ls .qa/*/replays/` |
| ¿Hay una decisión sobre Y? | `grep -n "Y" .qa/DECISIONS.md` |

## Qué cargar por tarea

| Tarea | Carga | No cargues |
|---|---|---|
| Análisis | este índice → `<dominio>/INDEX.md` → `<dominio>/CONTEXT.md` | planes, features, código |
| Plan | `<dominio>/INDEX.md` → el plan elegido → sus `.feature` | otros planes, otros dominios (salvo "Relaciones") |
| Plan de ataque | `<dominio>/INDEX.md` → `<dominio>/CONTEXT.md` | features, código |
| Codegen / heal | el plan → los `.feature` de los IDs → `conventions/` que CONFIG marque → código existente por grep | CONTEXT, otros planes |
| Review | análisis → plan → `.feature` de los IDs → código por grep | otros dominios |
| Ejecución manual | el plan → `.feature` de los IDs → `integrations/device.md` | CONTEXT, código, otros planes |
| Diagnóstico | grep del ID → `.feature` + test → plan si hace falta | CONTEXT |
| Documentación | solo el artefacto a documentar; `integrations/test-manager.md` si ese es el destino | todo lo demás |

## Archivos de la raíz de `.qa/`

| Archivo | Para qué |
|---|---|
| `CONFIG.md` | Configuración vigente del proyecto. Solo estado actual |
| `DECISIONS.md` | Log de decisiones con responsable. Solo crece |
| `conventions/` | Reglas de la casa para codegen |
| `integrations/` | Cómo se usan acá los dispositivos (`device.md`), el test manager (`test-manager.md`) y, si hace falta, el tracker (`tracker.md`) |
| `<dominio>/` | Una carpeta por dominio: `INDEX.md`, `CONTEXT.md`, planes, `executions/` (informes de ejecución manual), `replays/` (guiones para repetirlos) |
