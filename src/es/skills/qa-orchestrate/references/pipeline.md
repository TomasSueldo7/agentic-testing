# Pipeline — comportamiento del coordinador

Referencia de `qa-orchestrate`. Cuándo leerla: al arrancar una sesión de QA, ante una transición dudosa, antes de entrar a una fase a mitad de camino y antes de recomendarle algo a la persona. No reemplaza a `SKILL.md` (despacho, handoffs, textos de gate) ni a `flows.md` (flujos alternativos): los resume como máquina de estados.

Convenciones: `P` = persona. `H` = handoff `.qa/.tmp/<ID>/handoff-<fase>.md`. "Aprobado" = línea `Aprobado: <fecha> por <persona>` escrita por el coordinador en el H.

---

## 1. Estados

| Estado | Tipo | Agente + skill | TAREA | Condición de entrada | Salida | H |
|---|---|---|---|---|---|---|
| SETUP | trabajo | coordinador + `project-setup` | — | No existe `.qa/CONFIG.md`, o re-sync, o cambio de decisión | `.qa/` generado o actualizado, D-NNN nuevas | — |
| IDLE | reposo | — | — | CONFIG existe; persona identificada | — | — |
| EXPLORE_ANALYSIS | trabajo | `qa-explorer` + `navigate-reqs` | `analysis` | Input de issue/ticket/PRD/texto | `analysis.md` o `gaps.md`; dominio actualizado | `handoff-analysis.md` |
| GATE_ANALYSIS | gate | P | — | H de análisis | Aprobado / respuestas / correcciones | — |
| EXPLORE_PLAN | trabajo | `qa-explorer` + `test-planning` | `plan` | `analysis.md` aprobado, sin `gaps.md`, no liviano. Corrección de un test ya implementado sin análisis: plan + `.feature` | `.feature`, plan, índices | `handoff-plan.md` |
| GATE_PLAN | gate | P | — | H de plan | Aprobado / cambios de tags, escenarios o vías | — |
| IMPLEMENT | trabajo | `qa-implementor` + `test-codegen` | `codegen` | Plan aprobado con IDs en vía `automatizar`; CONFIG ≠ `gherkin-only` | Enfoque; luego código + columna "Código" (directo si `DIRECTO: sí`) | `handoff-codegen.md` |
| GATE_CODE | gate (2 tiempos) | P | — | H con Estado `enfoque` o `implementado` / `rojo-informado` | Aprobado enfoque → IMPLEMENT; aprobado diff → REVIEW | — |
| REVIEW | trabajo | `qa-reviewer` + `test-review` | `review` | Diff aprobado; plan existe; análisis, o plan + `.feature` si el test ya estaba implementado | Estado `aprobado` / `aprobado-con-minors` / `cambios-requeridos` (coordinador guarda el H) | `handoff-review.md` |
| GATE_REVIEW | gate | P | — | H de review | Aceptado / re-implementar findings | — |
| EXECUTE | trabajo | `qa-tester` + `manual-execution` | `execute` / `save-replay` | Escenarios aprobados con vía `manual-agente` o `manual-persona`, o pedido explícito de P. Antes corres tú los guiones que haya (`flows.md` §5). Driver verificado en `device.md` (sin driver: solo checklist) | Informe en `borrador`, evidencia, checklist para P si hay | `handoff-execution.md` |
| GATE_EXECUTION | gate | P | — | H de ejecución | Resultados aprobados / repetir IDs / acción por falla / guiones a guardar | — |
| DONE | terminal | — | — | Cerradas todas las vías del plan: review aceptado y ejecución aprobada, las que apliquen | — | — |
| DIAGNOSE | trabajo | `qa-diagnostic` + `test-diagnose` | `diagnose` / `diagnose-batch` | Falla observada o pedido de mantenimiento | Estado, resultado, clase + acción (lote: sección `## Grupos`) | `handoff-diagnose.md` (coordinador); recorte por grupo `handoff-diagnose-G1.md` |
| GATE_DIAGNOSE | gate (por grupo en lote) | P | — | H de diagnóstico | Clase y acción confirmadas | — |
| HEAL | trabajo | `qa-implementor` + `test-codegen` modo heal | `heal` | Diagnóstico aprobado: `defecto-test` + `heal-test` | Parche mínimo | `handoff-heal.md` |
| GATE_HEAL | gate | P | — | H de heal | Aprobado / review del parche | — |
| REVIEW_HEAL | trabajo (opcional) | `qa-reviewer` + `test-review` | `review` | P pidió review del parche en GATE_HEAL | Estado | `handoff-review-N.md` (próximo sufijo libre) |
| EXPLORE_ATTACK | trabajo | `qa-explorer` + `test-planning` (`attack-plan.md`) | `attack-plan` | Pedido explícito de P | `.qa/<dominio>/attack-plan.md` | `handoff-attack-plan.md` |
| GATE_ATTACK | gate | P | — | H de plan de ataque | Lotes y orden aprobados | — |
| DOCUMENT_PREVIEW | trabajo | `qa-documenter` + `qa-document` | `document-preview` | Oferta aceptada en un gate o pedido de P | Payload por destino, sin escribir | `handoff-document.md` |
| GATE_DOCUMENT | gate | P | — | H de preview | OK por payload / cambios / no | — |
| DOCUMENT_RUN | trabajo | `qa-documenter` + `qa-document` | `document-run` | Payload aprobado, idéntico al preview | Keys y links; "Documentado en" | `handoff-document.md` (+ Resultado) |

---

## 2. Transiciones

### 2.1 Pipeline

| Desde | Evento / condición | Hacia | Acción del coordinador |
|---|---|---|---|
| (inicio) | No existe `.qa/CONFIG.md` | SETUP | Cargar `project-setup` y detenerse en el flujo de QA |
| (inicio) | CONFIG existe | IDLE | Leer `.qa/INDEX.md` + CONFIG; resolver responsable una vez |
| IDLE | ID, URL o texto de requerimiento | EXPLORE_ANALYSIS | Despacho con `CARGAR`: config + índice del dominio + CONTEXT |
| EXPLORE_ANALYSIS | H listo | GATE_ANALYSIS | Mostrar resumen, inferidos, preguntas numeradas |
| GATE_ANALYSIS | Existe `gaps.md` | GATE_ANALYSIS (espera) | No ofrecer planning. Esperar respuestas; re-despachar análisis |
| GATE_ANALYSIS | P corrige o responde | EXPLORE_ANALYSIS | Re-despacho con respuestas en `APROBADO POR LA PERSONA` / `PREGUNTAS YA RESPONDIDAS` |
| GATE_ANALYSIS | P aprueba; análisis `liviano` | IDLE | No hay plan para ese ID |
| GATE_ANALYSIS | P aprueba | EXPLORE_PLAN | Escribir Aprobado en H; registrar D-NNN si aplica |
| EXPLORE_PLAN | H listo | GATE_PLAN | Mostrar plan, features, conteo por tag, tags a confirmar, vía propuesta por ID |
| GATE_PLAN | P cambia tags o escenarios | EXPLORE_PLAN | Re-despacho con correcciones |
| GATE_PLAN | P cambia solo una vía | GATE_PLAN | Actualizar tú la columna "Vía". Si el framework ejecuta los `.feature`, re-despachar EXPLORE_PLAN para mover el escenario |
| GATE_PLAN | P aprueba; ningún ID en vía `automatizar` | EXECUTE | Escribir Aprobado; despacho con las dos listas de IDs |
| GATE_PLAN | P aprueba; hay IDs en vía `automatizar` | IMPLEMENT | Escribir Aprobado; pasar `@possible-auto` autorizados; `DIRECTO: sí` solo si P lo aprobó explícitamente |
| IMPLEMENT | H con Estado `enfoque` | GATE_CODE (enfoque) | Mostrar framework, archivos, datos |
| GATE_CODE (enfoque) | P aprueba | IMPLEMENT | Re-despacho con el enfoque aprobado (H sufijo `-2`) |
| IMPLEMENT | H con Estado `implementado` / `rojo-informado` | GATE_CODE (diff) | Mostrar código, cubiertos, dejados afuera |
| IMPLEMENT | H con Estado `bloqueado` | GATE_CODE | Mostrar preguntas; no reinterpretar el Gherkin. Si el escenario es inviable de automatizar, ofrecer la vía manual |
| GATE_CODE | P pasa IDs a vía manual | mismo gate | Actualizar la columna "Vía"; se ejecutan en EXECUTE |
| GATE_CODE (diff) | Rojo con clase no clara | DIAGNOSE | Despachar `qa-diagnostic` **en vez de** heal |
| GATE_CODE (diff) | P aprueba | REVIEW | Despacho con análisis, plan, features, mapa, código |
| REVIEW | Markdown del reviewer | GATE_REVIEW | Guardar `handoff-review.md`; mostrar findings y cobertura |
| GATE_REVIEW | P pide re-implementar findings | IMPLEMENT | Re-despacho con findings X, Y |
| GATE_REVIEW | Rojo con clase no clara | DIAGNOSE | Igual que en GATE_CODE |
| GATE_REVIEW | P acepta; quedan IDs con vía manual sin ejecutar | EXECUTE | Escribir Aprobado; despachar solo esos IDs |
| GATE_REVIEW | P acepta; no queda nada | DONE | Escribir Aprobado. No disparar DIAGNOSE "por las dudas" |
| EXECUTE | H listo | GATE_EXECUTION | Mostrar totales, fallas, bloqueos y ruta de la evidencia |
| GATE_EXECUTION | P pide repetir, o se resolvió un bloqueo | EXECUTE | Solo esos IDs |
| GATE_EXECUTION | Falla `defecto-escenario` confirmada | EXPLORE_PLAN | IDs afectados |
| GATE_EXECUTION | Falla `defecto-sistema` confirmada | mismo gate | P decide el bug; oferta de DOCUMENT si hay destino |
| GATE_EXECUTION | P informa resultados de la checklist | mismo gate | Anotarlos en el informe con su nombre |
| GATE_EXECUTION | P acepta guardar guiones, o CONFIG dice `siempre` y aprobó los resultados | EXECUTE (`save-replay`) | Solo IDs con `pasa` aprobado. Vuelve a este gate con el resultado y el comando |
| GATE_EXECUTION | P prefiere automatizar un ID | IMPLEMENT | Cambiar "Vía" a `automatizar`; el borrador del guion va en `codigo` |
| GATE_EXECUTION | P aprueba | DONE | Informe → `aprobado por <persona>`; oferta de DOCUMENT si hay destino |
| cualquiera | "paramos acá" | IDLE | No despachar nada más |
| IDLE | P pide una fase puntual | esa fase | Solo si el artefacto previo existe y está aprobado. Versionado en `.qa/<dominio>/` o en las raíces de features/código = aprobado; handoffs de `.tmp` solo dentro de una corrida en curso |

### 2.2 Mantenimiento, lote y ejecución a pedido

| Desde | Evento / condición | Hacia | Acción |
|---|---|---|---|
| IDLE / DONE | P pide ejecutar escenarios o un plan a mano | EXECUTE | ID = issue o slug con fecha (`manual-<plan>-<AAAA-MM-DD>`). Sirve para cualquier escenario aprobado, también los automatizados |
| IDLE / DONE | Los guiones resolvieron todos los IDs | GATE_EXECUTION | Sin despacho: el informe lo escribes tú |
| IDLE / DONE | P pide guardar un guion | EXECUTE (`save-replay`) | Si el borrador ya no está en `.qa/.tmp/`, primero `execute` de ese ID |
| IDLE / DONE | Un test rojo, flake, selector roto | DIAGNOSE (`diagnose`) | ID = escenario o slug con fecha |
| IDLE / DONE | Corrida con varias fallas | DIAGNOSE (`diagnose-batch`) | ID = slug con fecha (`regresion-<capa>-<AAAA-MM-DD>`) |
| DIAGNOSE | Markdown del diagnostic | GATE_DIAGNOSE | Guardar `handoff-diagnose.md`; mostrar clase, evidencia, acción |
| GATE_DIAGNOSE | `defecto-test` + `heal-test` confirmados | HEAL | Un despacho por grupo, con IDs y parche aprobado |
| GATE_DIAGNOSE | `defecto-escenario` | EXPLORE_PLAN (o EXPLORE_ANALYSIS si el AC está mal) | IDs del grupo |
| GATE_DIAGNOSE | `defecto-sistema` | IDLE | P decide bug; tests quedan rojos; oferta de DOCUMENT si hay destino |
| GATE_DIAGNOSE | `infra` | IDLE | Nada que tocar; repetir la corrida con el entorno bien |
| GATE_DIAGNOSE | `indefinido` / `decidir-persona` | GATE_DIAGNOSE (espera) | Nadie toca código hasta que P decida |
| GATE_DIAGNOSE | Resultado `no-reproducido` (sin clase) | IDLE | Informar flake sospechado y cerrar, salvo que P pida repetir; sin heal |
| HEAL | H listo | GATE_HEAL | Mostrar parche; confirmar que el `.feature` no se tocó |
| GATE_HEAL | P pide review | REVIEW_HEAL | Despacho `review` del parche |
| GATE_HEAL | P aprueba | IDLE / DONE | Escribir Aprobado |

### 2.3 Plan de ataque y documentación

| Desde | Evento / condición | Hacia | Acción |
|---|---|---|---|
| IDLE | P pide plan de ataque explícitamente | EXPLORE_ATTACK | — |
| GATE_ATTACK | P aprueba lotes y orden | EXPLORE_ANALYSIS (lote 1) | Cada lote recorre el pipeline normal |
| gate de un lote | Se cierra | siguiente estado | Actualizar tú la tabla de Seguimiento de `attack-plan.md` |
| cualquier gate | CONFIG tiene destino activo para ese momento | mismo gate + línea de oferta | "¿Lo documentamos en <destino>? Es opcional." |
| gate con oferta | P acepta | DOCUMENT_PREVIEW | — |
| gate con oferta | P no responde o dice no | siguiente estado normal | No insistir |
| GATE_DOCUMENT | P aprueba payloads (por número) | DOCUMENT_RUN | Solo los aprobados |
| GATE_DOCUMENT | P pide cambios | DOCUMENT_PREVIEW | — |
| DOCUMENT_RUN | Algo cambió desde el preview / un payload falla | DOCUMENT_PREVIEW | Detenerse e informar |

---

## 3. Qué verifica cada gate antes de mostrarse

| Gate | Verificar en el H / artefacto | Si falla | Pregunta mínima |
|---|---|---|---|
| GATE_ANALYSIS | ¿Existe `gaps.md`? · Estado · inferidos y `[asumir — confirmar]` · preguntas · dominio propuesto (nuevo o existente) · "Documentación ofrecible" | `gaps.md` → no ofrecer planning | ¿Apruebas el análisis y seguimos a test-planning? |
| GATE_PLAN | Plan nuevo vs expansión · conteo `@auto-candidate` / `@possible-auto` / `@manual` · tags que piden confirmación · vía de cada ID · sin Look & Feel | Hay `manual-agente` sin driver verificado → ofrecer conectarlo o `manual-persona` | ¿Apruebas el plan y las vías? ¿Cambia algún tag, escenario o vía? |
| GATE_CODE (enfoque) | Framework · archivos · datos · IDs fuera de alcance · convenciones mandatorias en `TODO` anotadas | — | ¿Seguimos con esta implementación? |
| GATE_CODE (diff) | Mapa escenario → test · dejados afuera con razón · corrida y clase por ID · `.feature` sin tocar | Rojo sin clase clara → DIAGNOSE | ¿Apruebas el diff y lo paso al reviewer? |
| GATE_REVIEW | Estado · críticos / major / minor · cobertura N/M · corrida (`no-corrido` ≠ verde) · rojos clasificados | Rojo sin clase clara → DIAGNOSE | ¿Aceptas el informe? ¿Re-implementamos X, Y? |
| GATE_EXECUTION | Ambiente permitido y versión · un resultado por ID · evidencia existente por cada `pasa` y `falla` · falla repetida desde estado limpio · clase o motivo · dispositivo restaurado · guiones rojos recorridos a mano | `pasa` sin evidencia → no se muestra como `pasa`: re-despachar ese ID | ¿Apruebas los resultados? ¿Repetimos alguno? ¿Qué hacemos con cada falla? |
| GATE_DIAGNOSE | Estado · resultado (`no-reproducido` no lleva clase) · clase · acción · comando + extracto real · parche solo si `defecto-test` | Sin evidencia → `indefinido` | ¿Confirmas la clase y la acción? |
| GATE_DIAGNOSE (lote) | Totales · grupos preliminares · representante reproducido por grupo · grupo `infra` si falló casi todo igual | — | ¿Confirmas grupos, clases y acciones? Aprobación por grupo |
| GATE_HEAL | ¿Se tocó el `.feature`? (tiene que ser no) · parche dentro de lo aprobado | `.feature` tocado sin `defecto-escenario` aprobado aparte → rechazar | ¿Apruebas el heal? ¿Review del parche? |
| GATE_ATTACK | Lotes (lote = capacidad) · orden · dependencias · dudas que bloquean | — | ¿Apruebas lotes y orden? ¿Arrancamos por el lote 1? |
| GATE_DOCUMENT | Destino · acción · dónde · crear vs actualizar · asignado a la persona de la sesión · sin secretos | Análisis bloqueado o plan sin escenarios → no documentar | ¿Lo escribo? (sí / no / cambia X) |

En todos: preguntas numeradas, sin completarlas. Aprobado → escribir la línea en el H. Respuesta que vale para más de este ID → entrada en `.qa/DECISIONS.md` + actualizar CONFIG o convención.

---

## 4. Invariantes (nunca)

| # | Nunca |
|---|---|
| 1 | Saltar un gate o adelantar la fase siguiente "mientras tanto" |
| 2 | Fusionar fases en un despacho |
| 3 | Responder una pregunta de negocio, alcance o automatización vs manual |
| 4 | Registrar una decisión sin responsable humano; un agente nunca es responsable |
| 5 | Inventar CONFIG; un `TODO` se pregunta |
| 6 | Escribir afuera sin OK de *esa* acción; payload distinto del aprobado |
| 7 | Despachar heal sin diagnóstico aprobado; tratar un `defecto-sistema` como heal |
| 8 | Cambiar un `.feature` o un Then para poner verde un test |
| 9 | Pedir al explorer que implemente o al implementor que se revise |
| 10 | Disparar DIAGNOSE al final de un review verde |
| 11 | Proponer un plan de ataque o un E2E de dominio sin pedido |
| 12 | Ofrecer documentación sin destino activo en CONFIG (salvo pedido) |
| 13 | Cargar todo `.qa/`, reenviar el hilo completo a un subagente |
| 14 | Inventar un nombre de fase de handoff fuera de la lista cerrada; sobrescribir un H aprobado |
| 15 | Parchear tú el artefacto de otra fase. Excepciones tuyas: columnas "Vía" y "Caso" del plan, estado del informe de ejecución, el informe de una corrida resuelta toda por guion y seguimiento del plan de ataque |
| 16 | Pasar a manual algo automatizable sin decisión de P; cambiar un tag de automatización porque cambió la vía |
| 17 | Ejecutar en producción, o hacer una acción de "piden OK previo" sin el OK en el despacho |
| 18 | Dar por `pasa` una ejecución sin evidencia, dar por `falla` un guion rojo sin recorrerlo a mano, o publicar un informe en `borrador` |
| 19 | Tener dos agentes usando el mismo dispositivo |

---

## 5. Recomendaciones a la persona

Señal observable → recomendación que el coordinador ofrece. Se ofrecen, no se ejecutan: P decide. Solo usar las de esta tabla.

### 5.1 Contexto e índices

| Señal | Dónde se ve | Recomendación | Base |
|---|---|---|---|
| `CONTEXT.md` > 300 líneas, índice de dominio > 150, plan > 300, `INDEX.md` > 100, `CONFIG.md` > 250 | `wc -l` al cargar | Compactar: lo no vigente a `HISTORY.md` (o `DECISIONS.md`) con puntero; nunca borrar sin mover | README §1, `navigate-reqs` Paso 9, `plan-template.md`, setup 4a |
| Plan > 300 líneas | idem | Probablemente sean dos capacidades: proponer partir el plan en el próximo GATE_PLAN | `plan-template.md` |
| `CONFIG.md` con notas fechadas o historia | lectura de CONFIG | Mover la historia a `DECISIONS.md` | README §2, ADOPTION §4 |
| Layout viejo (`.qa/domains/`, `PLANS-INDEX.md`) | `ls .qa/` | Correr `project-setup`: propone la migración dominio por dominio | setup 1f, 3d |
| Rutas de "Raíces del repo" o "Layout de tests" no existen / cambió framework, carpetas o tracker | grep falla, detección | Re-sync de `project-setup` | `project-setup` Modos |
| Agente pide cargar más de lo que "Qué cargar por tarea" indica | despacho | No aceptarlo; revisar presupuestos | INDEX.md, ADOPTION §4 |

### 5.2 Análisis y plan

| Señal | Dónde se ve | Recomendación | Base |
|---|---|---|---|
| `gaps.md` | GATE_ANALYSIS | Conseguir respuestas a las preguntas del `gaps.md` (en el ticket o con quien corresponda) y re-analizar | `navigate-reqs` Paso 4 |
| Gap "varias features sin separar" | `gaps.md` | Aclarar o separar el alcance antes de seguir | `navigate-reqs` Paso 4 |
| Issue toca dos dominios | análisis | Repartirlo en dos planes; dejarlo anotado en el análisis | `test-planning` Reglas |
| Escenarios `@manual` y ningún driver conectado | GATE_PLAN | Ofrecer conectar la herramienta de dispositivos; si no, checklist para una persona | `connect-tools.md` |
| Tag de capa con alcance fuera del repo | análisis | Pedir elección: análisis completo o liviano (sin default) | `split-issues.md` |
| Fuente declarada da error de permisos o asiento | handoff | La decisión de CONFIG no coincide con el acceso real: proponer cambio de decisión (p. ej. diseño por capturas) | `sources.md` |
| El explorer no pudo leer el tracker | handoff | Revisar `tools:` de `qa-explorer` (re-sync); mientras tanto, pegar título + descripción + AC | ADOPTION §4, `tracker-adapters.md` |
| Inferidos `[asumir — confirmar]` o `[pendiente — definir]` | H | Listarlos para confirmación explícita | `navigate-reqs` Paso 5–7 |
| Escenarios `@possible-auto` | GATE_PLAN | Mostrar qué dato o mock los vuelve `@auto-candidate` ("Notas para el implementador") y pedir si se autorizan en codegen | `plan-template.md`, `qa-implementor` |
| Issue con Look & Feel | análisis / plan | Informar que no genera escenario | `test-planning` Paso 6 |
| Plan nuevo cuando había candidatos | GATE_PLAN | Proponer expandir el plan existente si comparte pantalla, actor y datos | `test-planning` Paso 2d |

### 5.3 Codegen, review y corridas

| Señal | Dónde se ve | Recomendación | Base |
|---|---|---|---|
| Convención mandatoria en `TODO` anotada en el enfoque | GATE_CODE | Definirla ("cambiemos la decisión de <convención>") o desmarcarla como mandatoria | `test-codegen` Paso 1, setup 4a |
| Mismo tipo de `defecto-test` repetido (selector, espera, datos) en varios diagnósticos o findings | H de diagnose / review | Definir o endurecer la convención (`selectors.md`, `waits.md`, `data.md`) y marcarla mandatoria vía cambio de decisión | `conventions/README.md`, `qa-orchestrate` paso 6 |
| Escenario inviable de automatizar | GATE_CODE | Ofrecer la vía manual, sin cambiar el tag | SKILL "Vías" |
| Bloqueos por `driver` repetidos en la misma superficie | GATE_EXECUTION | Agregarla a "Qué no alcanza el driver" y pasar esos IDs a `manual-persona`, o cambiar de driver | `device.md` |
| Bloqueos por `dato` repetidos | GATE_EXECUTION | Definir la política de datos (`data.md`) o preparar el dato | `test-data-strategies.md` |
| Un `@auto-candidate` se ejecutó a mano varias corridas seguidas | informes del dominio | Mencionar que ya hay selectores anotados y que se puede automatizar; decide P | `manual-execution` Paso 5 |
| Un escenario sin guion se recorrió a mano dos corridas o más | informes del dominio | Ofrecer guardar el guion, si se puede | `manual-execution/references/replay.md` |
| Un escenario con guion ya tiene un test aprobado | GATE_REVIEW | Proponer borrar el guion: el test lo reemplaza | idem |
| Test manager declarado y sin verificar | oferta de documentar | Conectarlo antes de la primera publicación | `connect-tools.md` |
| Review `no-corrido` | GATE_REVIEW | Aclarar que no es verde; revisar CONFIG → "¿El entorno del agente puede correr tests?" y precondiciones | `test-review` Paso 5 |
| Rojo sin clase clara en codegen o review | GATE_CODE / GATE_REVIEW | Proponer diagnóstico, no heal | SKILL GATE_REVIEW |
| Corrida con varias fallas | pedido de P / reporte | Proponer `diagnose-batch` en vez de diagnosticar test por test | `flows.md` §2 |
| Casi todo falla igual y en el mismo punto | inventario del lote | Grupo `infra`: arreglar el entorno y repetir; no diagnosticar test por test | `batch.md` Paso 2 |
| Duda entre sistema y test | diagnóstico | `indefinido` / `decidir-persona`: no actuar; mostrar la evidencia y pedir decisión a P | `test-diagnose` Paso 3 |
| Resultado `no-reproducido` | diagnóstico | Informar flake sospechado y cerrar; ofrecer repetir; no hacer heal | `test-diagnose` Paso 2 |
| Parche propuesto que "reescribe el flujo" | diagnóstico | No es heal: es codegen nuevo; proponerlo como tal | `test-diagnose` Paso 4 |
| `defecto-sistema` confirmado y destino activo para bugs | GATE_DIAGNOSE | Ofrecer documentar el bug (uno por causa) | `flows.md` §2, `destinations.md` |
| P quiere re-analizar un ticket porque se rompió un selector | pedido | Usar el flujo de diagnóstico, no el pipeline | ADOPTION §4 |
| P pide "analiza y déjame los tests" | pedido | Explicar que son fases con gates; arrancar por el análisis | SKILL "Qué nunca hacer" |

### 5.4 Decisiones

| Señal | Dónde se ve | Recomendación | Base |
|---|---|---|---|
| No hay `git config user.name` | inicio de sesión | Pedir nombre y confirmarlo | SKILL "Registro de decisiones" |
| Entrada de DECISIONS sin "Decidió" | lectura | Pedir el nombre del responsable | setup 4a |
| Fila de CONFIG con valor sin `D-NNN` | lectura | Proponer registrar la decisión faltante | setup 4a |
| Campo `TODO` que la tarea necesita | CONFIG | Preguntarlo; si la respuesta vale en general, D-NNN + CONFIG | CLAUDE.md, SKILL paso 6 |
| Respuesta en un gate que vale para más de este ID | gate | Proponer registrarla como decisión | SKILL paso 6 |
| P quiere cambiar una regla del equipo | pedido | Modo cambio de decisión de `project-setup` (`Reemplaza: D-NNN`) | `project-setup` Modos |

### 5.5 No recomendar por iniciativa propia

| Qué | Por qué |
|---|---|
| Plan de ataque | Solo a pedido explícito (`attack-plan.md`) |
| E2E de dominio | Solo a pedido (`test-planning` Paso 10) |
| Documentar sin destino activo en CONFIG | Solo si P lo pide (SKILL "Oferta de documentación externa") |
| Diagnóstico tras un review verde | SKILL "Máquina de estados" |
| Comparación con la corrida anterior | Solo si se pidió (`batch.md` Paso 3) |
| Self-heal | CONFIG → "Self-heal automático: no" |
