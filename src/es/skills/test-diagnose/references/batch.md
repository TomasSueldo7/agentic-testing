# Diagnóstico en lote — agrupar las fallas de una corrida

Para una corrida (regresión, suite de un dominio, CI) con varias fallas. El objetivo es que la persona decida **por causa**, no test por test, y que ningún heal masivo se haga a ciegas.

## Entrada

- El resultado de la corrida: JUnit XML, JSON del runner (ej. reporter `json` de Playwright), log de CI, o la salida de consola.
- Si existe, la sección `## Grupos` del `handoff-diagnose.md` de la corrida anterior de la misma capa (para comparar).

Si la persona pide correr la suite, el coordinador lo hace (o lo despacha) con el comando de CONFIG; este modo trabaja sobre un resultado ya existente.

## Paso 1 — Inventario

| ID | Test | Estado | Mensaje (primera línea) | Duración |
|---|---|---|---|---|

- ID: el del escenario (título o tag del test). Si no tiene, el nombre del test.
- Cuenta: pasan / fallan / omitidos. Para cada omitido, el motivo declarado en el código (`skip` con razón).

## Paso 2 — Detectar falla de entorno

Antes de agrupar por causa, mira si **casi todo** falló de la misma forma y en el mismo punto (los primeros segundos, la misma pantalla inicial, el mismo error de conexión). Eso es un grupo `infra` (app caída, VPN, dispositivo bloqueado, credenciales vencidas). Repórtalo y **no diagnostiques test por test**: la corrida se repite cuando el entorno esté bien.

## Paso 3 — Agrupar por causa

Agrupa por **firma de falla**: mismo mensaje normalizado (sin ids, fechas ni números variables), mismo paso, mismo endpoint o pantalla, mismo dato.

Reglas:

- Un grupo = una causa. Mismo mensaje con causas distintas → dos grupos (separa por endpoint, por dato o por paso).
- Para cada grupo, elige **un representante** y aplícale los Pasos 2 y 3 de `SKILL.md` (reproducir + tres preguntas). La clase del representante es la del grupo, salvo evidencia contraria.
- Si no pudiste reproducir ni explicar el grupo, la clase es `indefinido`. No inventes una causa.
- Comparando con la corrida anterior: parte de sus grupos, quita los IDs que ahora pasan, no arrastres texto viejo.

## Paso 4 — Salida

Sección `## Grupos` dentro de `handoff-diagnose.md` (el coordinador guarda el handoff en `.qa/.tmp/<ID-corrida>/handoff-diagnose.md`). No hay un archivo `groups.md` aparte:

```markdown
## Grupos — <ID-corrida>

**Corrida:** <origen> · **Ambiente:** <env> · **Fecha:** <fecha>
**Resultado:** pasan X / fallan Y / omitidos Z
**Comparación:** <corrida anterior: pasaban A de B> | —
**Estado:** preliminar (no confirmado por la persona)

| Grupo | Clase | Causa (una línea) | Tests | Representante reproducido | Acción sugerida |
|---|---|---|---|---|---|
| G1 | defecto-sistema | <endpoint> devuelve 500 con <dato> | AB-03, AB-07 | sí | abrir-bug |
| G2 | defecto-test | Locator de <pantalla> cambió | CD-01 | sí | heal-test |
| G3 | indefinido | <síntoma> | EF-02 | no | decidir-persona |

### G1 — <causa>
- **Para negocio:** <qué significa sin jerga>
- **Técnico:** <endpoint / flow, datos, mensaje, comando de reproducción>
- **Falta confirmar:** <qué>
- **Bug relacionado:** <key si se encontró uno abierto, o —>

### Omitidos
| ID | Motivo | ¿Sigue vigente? |
|---|---|---|
```

## Bugs relacionados (opcional)

Si CONFIG → Tracker dice que el diagnóstico puede leer el tracker (Bloque 2 del setup), busca bugs abiertos que describan la causa de un grupo y anótalos. Leer es libre; **crear o editar un bug** no es parte de este modo: lo hace `qa-document` con OK de la persona, bug por bug.

## Después del gate

La persona confirma o corrige cada grupo. El coordinador despacha una acción por grupo (ver `qa-orchestrate/references/flows.md`). Un heal se despacha por grupo, con sus IDs y el parche aprobado. Si hace falta un recorte por grupo, su handoff es `handoff-diagnose-G1.md`, `handoff-diagnose-G2.md`…
