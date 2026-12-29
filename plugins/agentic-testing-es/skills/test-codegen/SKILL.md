---
name: test-codegen
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
description: Implementa en código los escenarios Gherkin aprobados, o aplica un heal de defecto-test ya aprobado. Activar con "implementa los tests", "codea los escenarios", "automatiza el plan", o cuando qa-implementor recibe codegen o heal. Elige el adapter del framework de CONFIG y respeta las convenciones del repo. No reescribe el plan, el análisis ni los .feature.
---

# test-codegen

Baja a código escenarios ya planificados, o aplica un heal de `defecto-test` ya aprobado. Lee `.qa/CONFIG.md` primero.

- Input mínimo (codegen): plan + `.feature` de los IDs + análisis. Sin plan aprobado, detente.
- Input mínimo (heal): `handoff-diagnose.md` aprobado + rutas del test. Sin OK de clase `defecto-test` y acción `heal-test`, detente.

Carga solo lo que necesitas: el plan, los `.feature` de los IDs del despacho, las convenciones que CONFIG liste y el código existente que encuentres por grep. No cargues `CONTEXT.md` ni otros planes.

## Paso 0 — Enfoque (gate)

Antes de escribir código, inspecciona el repo y redacta:

- Framework resuelto (CONFIG → tag de capa → pregunta)
- Archivos a crear o editar
- Page / screen objects y helpers a reutilizar
- Estrategia de datos
- IDs a implementar (vía `automatizar`) y los que quedan afuera (vía manual, `@manual`, o `@possible-auto` sin el dato preparado)

Si el despacho no trae `DIRECTO: sí`, escribe esto en el handoff y detente.

## Paso 1 — Adapter, patrones y convenciones

Tres capas, en este orden de carga:

1. **Adapter** (siempre, uno solo): `references/adapters.md` → el archivo del framework. Es corto a propósito: dónde va cada cosa, reglas que no se negocian y el comando típico.
2. **Convenciones de la casa** (siempre): todas las que CONFIG liste en `.qa/conventions/`.
3. **Patrones profundos** (solo si hacen falta): `references/patterns/<framework>/`. Cárgalos cuando vayas a crear algo que el repo todavía no tiene (el primer page object, el primer fixture de auth, el primer cliente de API) y ninguna convención lo cubre. Si el repo ya tiene ejemplos de eso, copia el estilo del repo y no cargues patrones.

Orden de precedencia en conflicto:

1. Lo que la persona aprobó en esta corrida
2. `.qa/conventions/`
3. CONFIG
4. Adapter
5. Patrones profundos

Si una convención mandatoria falta o está en `TODO`, anótalo en el enfoque. No inventes naming ni carpetas.

Si CONFIG dice `gherkin-only`, detente: no hay código que generar.

## Paso 2 — Inventario

Mapea cada escenario del despacho con vía `automatizar` (`@auto-candidate`, y `@possible-auto` autorizado):

| ID | Ruta del .feature | Ruta del test propuesta | Page / screen | Datos |
|---|---|---|---|---|

Busca primero si ya existe código para esa pantalla o endpoint (`grep` por nombres de la pantalla, del endpoint o del prefijo de ID). No crees un page object gemelo.

**Selectores desde la app real.** Si `.qa/integrations/device.md` tiene un driver verificado para la superficie, abre la pantalla y lee los selectores del árbol de accesibilidad en vez de adivinarlos. Respeta sus reglas de uso. Si un informe de `.qa/<dominio>/executions/` o su handoff ya los anotó, o hay un guion en `.qa/<dominio>/replays/`, parte de ahí: un guion es un borrador, no un test que cumpla las convenciones. Sin driver, sácalos del código del producto o de los tests existentes, y anota en el enfoque los que no pudiste confirmar.

## Paso 3 — Implementar

Orden: datos y fixtures → page / screen objects → hooks de preparación → spec / steps / flow.

Reglas:

1. El `Then` del Gherkin es una aserción observable, no un efecto secundario que "pasó".
2. El spec habla el idioma del dominio. Los selectores viven en el page / screen object (o en el módulo de locators que use el repo).
3. Un test no depende del anterior. La preparación va en un hook o en el Given.
4. Nada de `sleep` / `wait(2000)` / `delay`. Espera condiciones.
5. Nada de secretos ni datos personales reales.
6. El ID del escenario (`AB-01`) va en el título o en un tag del test: es lo que permite encontrarlo por grep.
7. No implementes escenarios `@manual` ni con vía manual.
8. No "completes" el feature con casos extra.

Si un paso Gherkin no se puede implementar con lo que hay (no existe la pantalla, no hay forma de preparar el dato), no lo reinterpretes. Pregunta. Si la razón es que no es viable automatizarlo, dilo así en el handoff (`inviable: <por qué>`): la persona puede pasarlo a vía manual.

## Paso 4 — Verificar el recorte

Corre solo lo que escribiste (o healeaste), con el comando de CONFIG o el del adapter. Si CONFIG dice que este entorno no puede correr tests, dilo. Nunca finjas un pass.

Si hay rojo, **no toques el `.feature` ni aflojes el Then**. Clasifica cada ID:

| Clase | Señal | Tu acción |
|---|---|---|
| `defecto-sistema` | El Then correcto falla porque el producto no hace lo que el escenario aprobado dice | Informar. El test queda rojo |
| `defecto-escenario` | El Gherkin contradice el AC, es imposible o tiene un error de negocio | Informar. No corregir el feature en silencio |
| `defecto-test` | Selector, espera, fixture, page object, dato de preparación | En codegen: si es un error obvio de *tu* código recién escrito, corrígelo; si es código que ya existía, eleva a Diagnostic. En heal: solo el cambio aprobado |
| `infra` | No hay entorno, app caída, credenciales, dispositivo | Informar. No hay parche |

## Paso 5 — Índice y handoff

- En `.qa/<dominio>/INDEX.md` → "Capacidades", completa la columna "Código" del plan con las rutas de los tests (solo esa columna).
- Completa el mapa escenario → test del handoff, los comandos y lo que quedó afuera con su razón.

## Prohibido

- Reescribir un `.feature` para que el código "entre" (salvo un error ortográfico evidente, y aun así anotarlo).
- Un test E2E enorme que no corresponde al Scenario.
- `skip` / `.only` / `xit` / xfail para esconder un `defecto-sistema`.
- Escribir en un tracker o test manager.
- Heal sin diagnóstico aprobado.
- Editar el plan más allá de la columna "Código" del índice del dominio.
