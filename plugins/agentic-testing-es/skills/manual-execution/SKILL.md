---
name: manual-execution
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
description: Ejecuta escenarios Gherkin a mano sobre la app real con el driver de dispositivos del equipo (por ejemplo Playwright MCP, Maestro MCP o Appium MCP), guarda evidencia de cada resultado y redacta el informe de ejecución. Si el equipo quiere, guarda un guion para repetir el recorrido sin el agente. Activar con "ejecuta estos escenarios a mano", "corre la regresión manual de X", "prueba AB-01 en el emulador", "guarda el guion de AB-01", o cuando qa-tester recibe un despacho execute o save-replay. No genera tests automatizados ni modifica .feature.
---

# manual-execution

Recorre la app como una persona, siguiendo escenarios ya aprobados, y deja prueba de cada resultado.

Existe para los escenarios que no se automatizan: porque no se puede, porque el equipo no quiere o porque no hay framework. **No reemplaza la automatización**: lo que tiene vía `automatizar` va por `test-codegen`.

Input mínimo: `.feature` de los IDs + plan + `.qa/integrations/device.md`. Sin alguno, detente.

Carga solo eso. No cargues `CONTEXT.md` ni otros planes. La plantilla del informe (`references/report-template.md`), recién al escribir. `references/replay.md`, si el despacho es `save-replay`, si trae un guion que no resolvió o si CONFIG → "Guiones de repetición" no es `no`.

## Paso 1 — Preparar la corrida

1. Resuelve la superficie de cada ID (scope del escenario) y su fila en `device.md`. Sin driver verificado → `bloqueado`, motivo `driver`. Un escenario puede usar dos (actuar en la app y comprobar en la API): necesita las dos conectadas, y la evidencia es de las dos.
2. Abre la app en el ambiente del despacho y anota ambiente, versión o build y dispositivo. Un resultado sin versión no sirve para reportar: si no la encuentras, dilo en el informe.
3. Haz una captura de prueba a archivo (`00-prueba.png`). Si no queda en disco, detente: sin evidencia no hay ejecución.
4. Ordena los IDs para reutilizar estado sin que uno dependa de otro. Si un escenario ensucia el estado, límpialo antes del siguiente.

Carpeta de evidencia: la de CONFIG → "Evidencia". Nombre: `<ID-escenario>-<NN>-<qué-muestra>.png`, con `NN` correlativo dentro del escenario: `AB-01-03-pedido-confirmado.png` es la tercera captura de `AB-01`. Empieza con el ID del **escenario**, no con el del issue ni el del despacho. Nómbrala bien al guardarla; no cuentes con renombrarla después.

## Paso 2 — Ejecutar cada escenario

| Paso Gherkin | Qué haces |
|---|---|
| `Given` | Deja la app en ese estado y **compruébalo**. Se puede preparar por API o seed si `conventions/data.md` lo permite |
| `When` | La acción del actor, por la interfaz. Sin scripts en la página, sin tocar el DOM y sin saltar pasos por una URL interna |
| `Then` | Espera la condición (un texto o un estado, no un tiempo fijo), lee la pantalla, compara con el texto del `Then` y guarda una captura |

- Lee la pantalla con el árbol de accesibilidad o el texto que da el driver: es más preciso y gasta menos. La captura es la evidencia.
- Un `Then` se cumple si se **observa** lo que dice. "No apareció ningún error" no prueba "el pedido queda confirmado".
- Scenario Outline: una ejecución por fila de `Examples`. El ID pasa solo si pasan todas; si no, anota qué fila falló.
- API: la evidencia es el request y el response en un archivo de texto, sin tokens ni datos personales.
- Lo raro que veas fuera del escenario va a "Observaciones". No cambia el resultado.

## Paso 3 — Resultado

| Resultado | Cuándo |
|---|---|
| `pasa` | Se observaron todos los `Then`, con evidencia |
| `falla` | Se hizo el recorrido completo hasta un `Then` y el producto mostró otra cosa |
| `bloqueado` | No se pudo llegar al `Then`. Motivo: `driver`, `dato`, `entorno`, `acción-sin-OK`, `bug-abierto` (un bug ya reportado impide llegar; anota su clave) |
| `no-ejecutado` | Quedó fuera de esta corrida, o lo ejecuta una persona |

Duda entre `falla` y `bloqueado` → `bloqueado`, y lo explicas.

Ante una falla, **repítela una vez desde un estado limpio**:

- Vuelve a fallar → propone la clase:
  - el `Then` no describe lo que pide el AC o el análisis → `defecto-escenario`
  - el `Then` es correcto y el producto no lo cumple → `defecto-sistema`
  - no puedes separarlo → `indefinido`
- Pasa la segunda vez → sigue siendo `falla`, clase `indefinido`, nota `intermitente (1 de 2)`. No lo redondees a `pasa`.

Guarda de cada falla: qué esperabas, qué viste, el paso exacto, la captura y, si el driver lo da, el extracto de consola, red o log. Nunca propongas `defecto-test`: acá no hay test.

Si las primeras ejecuciones caen todas igual y en el mismo punto (la app no abre, la sesión no entra), es el entorno: detente, marca el resto `no-ejecutado` e informa. No sigas escenario por escenario.

## Paso 4 — Escenarios para una persona

Para los IDs con vía `manual-persona`, escribe `.qa/.tmp/<ID>/checklist-persona.md`: por escenario, datos concretos, pasos y qué mirar en cada `Then`, con casilla de resultado y dónde dejar la evidencia. Quedan `no-ejecutado` hasta que la persona informe.

## Paso 5 — Informe, handoff y cierre

1. Informe en `.qa/<dominio>/executions/<AAAA-MM-DD>-<slug>.md`, estado `borrador`. `slug` = el ID del issue o el tag del plan. Segunda corrida del día: sufijo `-2`. Se versiona: es el registro de la ejecución cuando no hay test manager. Presupuesto: 150 líneas.
2. Handoff `handoff-execution.md`.
3. Deja el dispositivo como lo encontraste: sesión, permisos, red y orientación. Cierra lo que abriste.

En "Para automatizar después" anota los selectores estables que viste (rol y nombre, test id, id nativo) de los escenarios cuyo tag es `@auto-candidate` o `@possible-auto`. Si el equipo los automatiza más adelante, el implementor arranca de ahí.

En "Guiones" anota qué escenarios se pueden repetir sin el agente, con el borrador de cada uno, y cuáles no y por qué. No los guardes todavía: decide la persona.

## Prohibido

- `pasa` sin evidencia, o con evidencia de otra corrida.
- Editar `.feature`, plan, código de test o CONFIG.
- Guardar en `.qa/<dominio>/replays/` un guion que la persona no aprobó, o informar como `falla` un guion rojo sin recorrerlo a mano.
- Producción.
- Credenciales, tokens o datos personales en capturas, nombres de archivo, informe o handoff.
- Publicar resultados. Lo hace `qa-document`, después del OK de la persona.
