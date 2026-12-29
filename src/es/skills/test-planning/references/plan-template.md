# Plantillas — test-planning

## Plan nuevo — `.qa/<dominio>/<capacidad>.md`

El plan **no contiene Gherkin embebido**: conecta issues, escenarios y archivos `.feature`. Presupuesto: 300 líneas; si se pasa, probablemente sean dos capacidades.

~~~markdown
# Plan de pruebas — [título legible de la capacidad]

**Plan:** `<dominio>-<capacidad>`
**Dominio:** [dominio]
**Épica / padre:** [ID o —]
**Framework(s):** [los de CONFIG que apliquen]
**Creado:** [fecha]

---

## Historias

| Historia | Prefijo | Issues | Archivo .feature |
|---|---|---|---|
| [nombre] | [AB] | [IDs] | [ruta] |

## Cobertura

| Issue | Qué aporta al plan | Iteración |
|---|---|---|
| [ID] | [una línea] | [nro o nombre] |

## Datos de prueba

| Dato | Tipo | Valor / descripción | Origen | Cómo crearlo |
|---|---|---|---|---|
| [nombre] | [tipo] | [valor] | existente / sintético | [instrucción accionable] |

## Trazabilidad

| ID | Issue(s) | Feature | Escenario | Automatización | Vía | Caso | Archivo .feature |
|---|---|---|---|---|---|---|---|
| [AB-01] | [ID] | [Feature] | [Scenario] | `@auto-candidate` / `@possible-auto` / `@manual` | `automatizar` / `manual-agente` / `manual-persona` | [clave en el test manager o —] | [ruta] |

## Notas para el implementador

[Fixtures o helpers a reutilizar, mocks, orden, entorno, y qué dato o mock volvería `@auto-candidate` a cada `@possible-auto`]
~~~

"Vía" y "Caso" las mantiene el coordinador después de GATE_PLAN: la vía si la persona la cambia, el caso cuando se publica en un test manager.

## Expansión (se agrega al final del plan)

~~~markdown
---

## Expansión — [fecha] — [issue] — [motivo en una línea]

**Issues incorporados:** [IDs]
**Escenarios agregados:** [N] · **Modificados:** [N]

### Contexto
[Por qué pertenecen a este plan, en una o dos oraciones]

### Escenarios modificados
[Qué cambió y por qué. El Gherkin actualizado va al `.feature`]
~~~

Las filas nuevas van a Historias, Cobertura y Trazabilidad del encabezado. No crees tablas duplicadas abajo.

Si la tabla de Trazabilidad del plan no tiene las columnas "Vía" y "Caso" (es anterior a ellas), agrégalas en la misma expansión. En las filas que ya estaban: vía según el tag (tabla "Vía" de `SKILL.md`) y caso `—`. No toques nada más de esas filas, y dilo en el handoff para que la persona las confirme.

Si el plan acumula muchas secciones de expansión y pasa el presupuesto, mueve las más viejas a `.qa/<dominio>/HISTORY.md` (con el nombre del plan) y deja una línea de puntero.

## E2E de dominio — `.qa/<dominio>/<capacidad>-e2e.md`

```markdown
# E2E — [nombre del plan]

**Dominio:** [dominio]
**Estado:** ✅ generado / ⏳ bloqueado
**Última actualización:** [fecha]

## Issues necesarios

| Issue | Tag de capa | Estado | ¿Bloquea? |
|---|---|---|---|
| [ID] | — | analizado / bloqueado / pendiente | sí / no |

## Por qué está bloqueado

[Si aplica]

## Trazabilidad (si ya se generó)

| ID | Issues | Automatización | Archivo .feature |
|---|---|---|---|
```

## Filas de índice

`.qa/<dominio>/INDEX.md` → Capacidades:

```markdown
| <dominio>-<capacidad> | [capacidad en una línea] | <capacidad>.md | [rutas .feature] | [rutas de código o —] | [AAAA-MM-DD] |
```

`.qa/<dominio>/INDEX.md` → Identificadores de escenario:

```markdown
| AB | [historia] | <capacidad>.md | [próximo NN] | [retirados o —] |
```

Columna "Código": la completa `test-codegen` cuando existe el código; mientras tanto `—`.
