---
name: test-review
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
description: Valida en contexto aislado que el código de test cubre cada escenario Gherkin y los AC de la historia, y que respeta las convenciones del repo. Activar después de codegen, con "revisa los tests", "cuestiona la cobertura", o cuando qa-reviewer recibe un review. No edita código. No acepta el trabajo del mismo agente que implementó.
---

# test-review

Review de cobertura y calidad. Lee `.qa/CONFIG.md`. No edites nada.

## Paso 1 — Corpus

Carga solo esto:

- Análisis (AC, flujos, notas)
- Plan (trazabilidad, datos, notas para el implementador)
- `.feature` de los IDs bajo review
- Handoff de codegen (mapa escenario → test) **como índice, no como prueba**
- Código real de esas rutas (specs, steps, page objects, fixtures). Si el mapa falta, búscalo por grep del ID en las raíces de código de `.qa/INDEX.md`
- `.qa/conventions/` que CONFIG marque
- Salida de la corrida del implementor, si vino en el handoff

Si falta el plan, detente. No hagas un review "de oído". Si falta el análisis de un test ya implementado (REVIEW_HEAL o mantenimiento), la fuente es el plan + los `.feature`: sigue y anota en el handoff `sin análisis: fuente plan + .feature`. Para un issue nuevo sin análisis, detente.

## Paso 2 — Cobertura escenario por escenario

Para cada ID con vía `automatizar` (`@auto-candidate`, o `@possible-auto` autorizado):

1. ¿Existe un test con ese ID?
2. ¿El Given se materializa (fixture, seed, preparación por API) y no se "asume"?
3. ¿El When ejecuta la acción del actor, y no otra parecida?
4. ¿El Then observa el resultado del Gherkin y no un proxy (status 200 cuando el Then habla de un texto en pantalla)?
5. ¿El AC relacionado queda ejercido?

Marca `cubre` / `cubre-parcial` / `no-cubre`.

`@manual` y los escenarios con vía manual no se penalizan por no tener código: los cubre EXECUTE. Se penaliza si alguien lo implementó mal, o si un `@auto-candidate` quedó sin implementar sin nota.

## Paso 3 — Fidelidad a la historia

Contra el análisis, no contra lo que el código "parece querer":

- Happy path del análisis presente.
- Unhappy literales presentes.
- Inferidos omitidos: menciónalos; no los vuelvas críticos salvo que la persona los haya aprobado como obligatorios.
- Regresión listada y no cubierta: major.

No inventes AC.

## Paso 4 — Prácticas

Checklist (fallar es major salvo que CONFIG lo permita):

- [ ] Selectores fuera del page / screen object (o del módulo de locators del repo)
- [ ] Esperas fijas
- [ ] Dependencia de orden entre tests
- [ ] Datos de producción o secretos
- [ ] Duplicación de un helper que ya existía
- [ ] Test que no corre con el comando documentado
- [ ] `.only` / `skip` / `xit` olvidado
- [ ] Aserción vacía o `expect(true)`
- [ ] Escenario reescrito en silencio para calzar con el código
- [ ] Skip / xfail sobre un Then que documenta un AC
- [ ] Violación de una convención mandatoria de `.qa/conventions/`
- [ ] ID del escenario ausente del título o tag del test (rompe la búsqueda por grep)

## Paso 5 — Correr y clasificar

Corre el recorte si el entorno lo permite. Un review que no corrió lo dice (`no-corrido`): no asume verde.

Si hay rojo, clasifica; no lo reduzcas a "falta una espera" por defecto:

- El producto no cumple el Then aprobado → `defecto-sistema`. Pedido: que la persona decida bug o replanteo. **Prohibido** pedir que se cambie el escenario para poner verde.
- El Then no coincide con el AC o el análisis → `defecto-escenario`. Pedido: volver a Explorer.
- Locator, espera, fixture, page object → `defecto-test`. Pedido: Diagnostic + heal, no reescribir el Feature.
- No se pudo ejecutar → `infra`.

## Paso 6 — Estado

| Estado | Criterio |
|---|---|
| aprobado | Cero críticos, cero majors |
| aprobado-con-minors | Solo minors |
| cambios-requeridos | Algún crítico o major |

| Severidad | Cuándo |
|---|---|
| crítico | Escenario aprobado sin test, aserción que no observa el Then, test que no corre, o `.feature`/Then alterado para ocultar un defecto-sistema |
| major | Violación de convenciones o datos, flakiness evidente, escenario cubierto a medias |
| minor | Naming, duplicación menor, comentarios |

Cada finding con un pedido concreto ("agregar la aserción del texto X en `checkout.spec.ts:42`", no "mejorar las aserciones").

## Output

El markdown del handoff de review (formato en el agente `qa-reviewer`). El coordinador lo guarda en `.qa/.tmp/<ID>/handoff-review.md`.
