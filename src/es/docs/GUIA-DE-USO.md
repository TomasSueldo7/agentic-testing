# Guía de uso — testing agéntico

Para la persona (QA lead o QA) que lleva este paquete a su proyecto y lo usa día a día. Explica qué pasa en cada paso, quién lo hace, qué se verifica, qué se produce y qué te va a preguntar el agente.

- **Instalación y primera corrida:** `ADOPTION.md`. Esta guía no la repite.
- **Principios y decisiones de diseño:** `README.md`.
- **Comportamiento del pipeline para el agente** (estados, transiciones, gates, recomendaciones que te puede hacer): `skills/qa-orchestrate/references/pipeline.md`.

Los diagramas son Mermaid: se ven en GitHub y en la vista previa de VS Code. Para practicar cómo se usa, con conversaciones de ejemplo: `guia-interactiva.html` (ábrela en el navegador).

---

## 1. Mapa general

Tú hablas solo con el **coordinador** (la sesión principal, skill `qa-orchestrate`). El coordinador despacha subagentes, te muestra sus handoffs y espera tu aprobación en cada gate. Ningún subagente decide ni te habla.

```mermaid
flowchart TD
    SETUP["project-setup: detectar, decidir, generar, validar"] --> IDLE["IDLE"]
    IDLE -->|"issue, ticket o PRD"| AN["Análisis: qa-explorer + navigate-reqs"]
    AN --> GA{"GATE_ANALYSIS"}
    GA -->|"gaps.md o correcciones"| AN
    GA -->|"aprobado"| PL["Plan Gherkin: qa-explorer + test-planning"]
    PL --> GP{"GATE_PLAN"}
    GP -->|"cambios"| PL
    GP -->|"vía automatizar"| CG["Codegen: qa-implementor + test-codegen"]
    GP -->|"solo vías manuales"| EX["Ejecución manual: qa-tester + manual-execution"]
    CG --> GC{"GATE_CODE: enfoque y diff"}
    GC -->|"correcciones"| CG
    GC -->|"aprobado"| RV["Review: qa-reviewer + test-review"]
    RV --> GR{"GATE_REVIEW"}
    GR -->|"re-implementar findings"| CG
    GR -->|"aceptado, quedan manuales"| EX
    GR -->|"aceptado"| DONE["DONE"]
    EX --> GE{"GATE_EXECUTION"}
    GE -->|"repetir IDs"| EX
    GE -->|"escenario mal"| PL
    GE -->|"aprobado"| DONE
    DONE -.->|"falla observada: CI, regresión, test viejo"| RUN["Corrida con fallas"]
    RUN --> DG["Diagnóstico: qa-diagnostic + test-diagnose"]
    DG --> GD{"GATE_DIAGNOSE"}
    GD -->|"defecto-test"| HL["Heal: qa-implementor + test-codegen modo heal"]
    HL --> GH{"GATE_HEAL"}
    GH -.->|"opcional"| RH["REVIEW_HEAL"]
    GD -->|"defecto-escenario"| PL
    GD -.->|"si el AC está mal"| AN
    GD -->|"defecto-sistema"| BUG["Bug: decides tú. El test queda rojo"]
    GD -->|"infra"| ENV["Arreglar el entorno y repetir"]
    GD -->|"indefinido"| HUM["Decides tú. Nadie toca código"]
```

Flujos laterales: no son fases del pipeline y nunca arrancan solos.

```mermaid
flowchart LR
    subgraph LOTE["Diagnóstico en lote"]
        L1["Reporte de una corrida con N fallas"] --> L2["diagnose-batch: grupos por causa"]
        L2 --> L3{"GATE_DIAGNOSE por grupo"}
        L3 --> L4["Una acción por grupo"]
    end
    subgraph ATAQUE["Plan de ataque: solo a pedido"]
        A1["Pides el plan de ataque de una épica"] --> A2["EXPLORE_ATTACK"]
        A2 --> A3{"GATE_ATTACK"}
        A3 --> A4["Cada lote entra al pipeline normal"]
    end
    subgraph MANU["Ejecución manual a pedido"]
        E1["Pides ejecutar escenarios o la regresión manual de un plan"] --> E2["qa-tester en la app real"]
        E2 --> E3{"GATE_EXECUTION"}
        E3 --> E4["Informe aprobado; opcional: reportarlo"]
    end
    subgraph DOCU["Documentación externa: opcional"]
        D1["Oferta en un gate o pedido tuyo"] --> D2["document-preview"]
        D2 --> D3{"GATE_DOCUMENT"}
        D3 --> D4["document-run: solo lo aprobado"]
    end
    subgraph MANT["Mantenimiento de la configuración"]
        M1["Cambió el repo: carpetas, framework, tracker"] --> M2["project-setup en modo re-sync"]
        M3["Quieres cambiar una decisión"] --> M4["project-setup en modo cambio de decisión"]
    end
```

| Flujo | Cómo entra | Quién | Gate |
|---|---|---|---|
| Pipeline | Le pasas un issue, ticket, PRD o texto | Explorer → Implementor → Reviewer, y Tester para lo manual | Uno entre cada fase |
| Ejecución manual a pedido | "Ejecuta AB-01 a mano", "corre la regresión manual de X" | Tester | Resultados con evidencia |
| Mantenimiento | Un test rojo, un flake, un selector roto | Diagnostic → Implementor (heal) | Clase y acción; después el parche |
| Diagnóstico en lote | Una corrida con varias fallas | Diagnostic | Clase y acción **por grupo** |
| Plan de ataque | Solo si lo pides para una épica | Explorer | Lotes y orden |
| Documentación | Oferta en un gate (si CONFIG la tiene activa) o pedido tuyo | Documenter | Payload exacto, destino por destino |
| Setup / re-sync / cambio de decisión | Primera vez, cambio del repo o cambio de una decisión | Coordinador con `project-setup` | Confirmas cada bloque y cada cambio |

---

### Cómo se cubre cada escenario: la vía

Automatizar es el camino por defecto. En GATE_PLAN confirmas la vía de cada escenario:

| Vía | Cuándo se propone | Quién |
|---|---|---|
| `automatizar` | `@auto-candidate`, y `@possible-auto` con lo que falta anotado | Implementor → Reviewer |
| `manual-agente` | `@manual` que el driver de dispositivos alcanza, o decidiste no automatizarlo | Tester, en la app real |
| `manual-persona` | El driver no llega (hardware, canvas, biometría) o no hay driver conectado | Tú, con la checklist que prepara el Tester |

La vía no cambia el tag: un `@auto-candidate` que ejecutas a mano se puede automatizar cuando quieras. Si en codegen un escenario resulta inviable, se te ofrece pasarlo a manual ahí mismo.

---

## 2. Un issue de punta a punta

```mermaid
sequenceDiagram
    actor P as Persona
    participant C as Coordinador
    participant E as qa-explorer
    participant I as qa-implementor
    participant R as qa-reviewer
    participant T as qa-tester
    participant Q as Repo y .qa

    P->>C: Analiza PROJ-123
    C->>Q: Lee .qa/INDEX.md y .qa/CONFIG.md
    C->>E: TAREA analysis
    E->>Q: analysis.md, CONTEXT.md e INDEX.md del dominio
    E-->>C: handoff-analysis.md
    C->>P: GATE_ANALYSIS con resumen, inferidos y preguntas
    P->>C: Respuestas y aprobación
    Note over C: Anota Aprobado en el handoff. Si la respuesta vale para más de este ID, la registra en DECISIONS.md
    C->>E: TAREA plan
    E->>Q: Plan, archivos .feature e índices
    E-->>C: handoff-plan.md
    C->>P: GATE_PLAN con escenarios y tags de automatización
    P->>C: Aprobación
    C->>I: TAREA codegen
    I-->>C: handoff-codegen.md con el Enfoque
    C->>P: GATE_CODE con el enfoque
    P->>C: Aprobación
    C->>I: TAREA codegen con el enfoque aprobado
    I->>Q: Tests y columna Código del índice del dominio
    I-->>C: handoff-codegen-2.md con mapa escenario a test y corrida
    C->>P: GATE_CODE con el diff
    P->>C: Aprobación
    C->>R: TAREA review en contexto aislado
    R-->>C: Markdown del review
    C->>Q: Guarda handoff-review.md
    C->>P: GATE_REVIEW con estado, findings y cobertura
    P->>C: Acepta el informe
    opt Hay escenarios con vía manual
        C->>T: TAREA execute
        T->>Q: Informe, capturas y checklist para la persona
        T-->>C: handoff-execution.md
        C->>P: GATE_EXECUTION con resultados y evidencia
        P->>C: Aprueba, pide repetir o decide cada falla
    end
    opt Hay un destino activo en CONFIG para ese momento
        C->>P: Ofrece documentar. Es opcional
    end
```

Notas:

- Si el despacho de codegen trae `DIRECTO: sí` (solo si lo aprobaste explícitamente), el implementor no se detiene en el enfoque y hay un solo `handoff-codegen.md`.
- Cada vuelta nueva de la misma fase usa sufijo `-2`, `-3`. Un handoff aprobado nunca se sobrescribe.
- Todos los handoffs viven en `.qa/.tmp/<ID>/`, que es temporal y está en `.gitignore`. Solo hacen falta dentro de una corrida en curso: para entrar a una fase más adelante, un artefacto versionado (en `.qa/<dominio>/` o en las raíces de features y código) cuenta como aprobado.
- Si dices "paramos acá", el coordinador queda en IDLE y no despacha nada más.

---

## 3. Paso por paso

### 3.0 Setup — `project-setup`

| | |
|---|---|
| **Quién** | El coordinador con la skill `project-setup` (no hay subagente) |
| **Cuándo** | No existe `.qa/CONFIG.md` (setup inicial), cambió el repo (re-sync) o quieres cambiar una decisión |
| **Pasos** | 1 Detectar (no escribe nada) → 2 Decidir (entrevista por bloques) → 3 Generar → 4 Validar |
| **Verifica (paso 4)** | Cada superficie tiene adapter (o usa el genérico); las raíces del repo existen; el ruteo de `.feature` cubre todas las combinaciones en uso; las convenciones mandatorias no están en `TODO`; toda fila de CONFIG cita un `D-NNN` existente; toda decisión tiene "Decidió"; el explorer tiene tools de lectura, el documenter solo las de destinos activos y el diagnostic lectura del tracker solo si se decidió; cada superficie con driver abrió la app y guardó una captura; el test manager, si hay, respondió una lectura; `.qa/.tmp/` está en `.gitignore`; `INDEX.md` ≤ 100 líneas y `CONFIG.md` ≤ 250 |
| **Produce** | `.qa/INDEX.md`, `.qa/CONFIG.md`, `.qa/DECISIONS.md`, `.qa/conventions/`, `.qa/integrations/` (dispositivos y test manager, si se declararon), `.qa/<dominio>/` (solo dominios iniciales), línea en `.gitignore`, línea `tools:` de cada agente (Claude Code), sección en `CLAUDE.md` o regla `.cursor/rules/agentic-testing.mdc` |
| **Te pregunta** | Que confirmes el reporte de detección; un bloque de decisiones por mensaje; OK para generar; diff y OK antes de tocar un archivo existente |
| **Tus opciones** | Adoptar lo inferido, definirlo ahora, o "después" (queda `TODO` y se pregunta cuando una skill lo necesite) |

Si el setup se corta: "continúa el setup desde el paso N". Lo decidido ya está en `DECISIONS.md` y no se vuelve a preguntar.

### 3.1 Análisis — `qa-explorer` + `navigate-reqs`

| | |
|---|---|
| **Recibe** | ID o URL del tracker, texto pegado, PRD, archivo local. Con CONFIG: wiki (por épica) y diseño (MCP o capturas), si están declarados |
| **Verifica** | Gate de calidad: que se entienda qué hace el sistema, que el scope no sea desconocido, que haya al menos un AC inferible, que no sean varias features sin separar, que no dependa de algo técnico que no existe. Tag de capa en el título si CONFIG lo define |
| **Marca** | Cada dato inferido con su origen: `[inferido-dominio]`, `[inferido-prompt]`, `[prd]`, `[diseño]`, `[diseño-captura]`, `[asumir — confirmar]`, `[pendiente — definir]` |
| **Produce** | `.qa/.tmp/<ID>/analysis.md` (o solo `gaps.md` si está bloqueado), `.qa/<dominio>/CONTEXT.md` ("Issues analizados"), `.qa/<dominio>/INDEX.md` ("Documentación de referencia"); dominio nuevo → su carpeta y una fila en `.qa/INDEX.md`. Handoff: `handoff-analysis.md` |
| **No hace** | Gherkin, código, escribir en el tracker o la wiki, crear un dominio nuevo en silencio si hay candidatos parecidos |
| **GATE_ANALYSIS** | "¿Apruebas el análisis y seguimos a test-planning? ¿O respondes las preguntas primero?" |
| **Tus opciones** | Aprobar · responder preguntas o corregir (se re-despacha) · si hay `gaps.md`, no se ofrece seguir a planning: hay que conseguir las respuestas · aceptar o no la oferta de documentar (si está activa) |

Casos especiales que te va a preguntar:

- **Tag de capa con alcance fuera de este repo:** análisis `completo` o `liviano` (solo contexto de dominio, sin plan). No hay default.
- **Dominio dudoso:** si hay varios candidatos, te pregunta cuál.
- **Wiki con varios resultados:** te muestra título, espacio y link, y te pregunta cuál corresponde.

### 3.2 Plan Gherkin — `qa-explorer` + `test-planning`

| | |
|---|---|
| **Recibe** | Análisis aprobado y no bloqueado; índice del dominio; `CONTEXT.md`; en expansión, el plan elegido y sus `.feature` |
| **Verifica antes** | Que exista el análisis; que no esté bloqueado (`gaps.md`); que no esté en modo liviano. Si falla alguna, se detiene. Excepción: al corregir un test ya implementado (por ejemplo, un `defecto-escenario`) sin `analysis.md`, la fuente es el plan + los `.feature` y lo anota en el handoff. Solo un issue nuevo exige análisis |
| **Decide contigo** | Si el issue expande un plan existente (misma pantalla, actor y datos) o es una capacidad nueva. Siempre propone antes de crear |
| **Reglas de escritura** | Un Feature por flujo principal · Outline solo para el mismo flujo con 2–4 variantes · escenarios como recorridos, no casos sueltos · Look & Feel no genera escenario · `Given` estado, `When` acción, `Then` resultado observable · idioma de CONFIG |
| **Cobertura mínima** | Happy path, unhappy literales, unhappy inferidos con razonable certeza, regresión si el análisis la marca |
| **Tags** | `@<ID-issue> @<PREFIJO>-<NN> @<dominio>-<capacidad> @<tipo> @<scope> @<automatización>` por defecto; CONFIG → "Tags Gherkin" puede mapear cada rol a los tags que ya usa el repo |
| **Produce** | `.feature` en `<carpeta-raíz>/<dominio>/<historia>.feature`; plan `.qa/<dominio>/<capacidad>.md` (índice y trazabilidad, sin Gherkin); `.qa/<dominio>/INDEX.md` (capacidad, prefijo y próximo NN); `CONTEXT.md` (columna Plan). Handoff: `handoff-plan.md` |
| **GATE_PLAN** | "¿Apruebas el plan y las vías? ¿Cambia algún tag, escenario o vía?" |
| **Tus opciones** | Aprobar · cambiar tags de automatización · cambiar la vía de un escenario · pedir cambios de escenarios (se re-despacha) · aceptar o no documentar los escenarios |

Tag de automatización:

| Tag | Cuándo | Qué pasa en codegen |
|---|---|---|
| `@auto-candidate` | Determinístico con los datos y el entorno actuales | Se implementa |
| `@possible-auto` | Determinístico si se prepara el dato o el mock | Se implementa solo con tu OK; el plan dice qué falta |
| `@manual` | Hardware, permisos nativos, precondiciones no simulables, o sin framework para su scope | No se implementa: lo ejecuta el Tester o una persona (3.10) |
| (ninguno) | Look & Feel | No se genera escenario |

El **E2E de dominio** solo se arma si lo pides ("genera el E2E de checkout"). Si falta algún issue del flujo, queda `⏳ Bloqueado` en `<capacidad>-e2e.md`.

### 3.3 Codegen — `qa-implementor` + `test-codegen`

| | |
|---|---|
| **Recibe** | Plan aprobado, `.feature` de los IDs, análisis, convenciones que CONFIG liste, código existente encontrado por grep |
| **Primero: Enfoque** | Framework resuelto, archivos a crear o editar, page objects y helpers a reutilizar, estrategia de datos, IDs a implementar y los que quedan afuera. Se detiene ahí salvo que el despacho traiga `DIRECTO: sí` |
| **Capas** | Adapter del framework (siempre) → convenciones de `.qa/conventions/` (siempre) → patrones profundos (solo para crear algo que el repo todavía no tiene) |
| **Precedencia** | Lo que aprobaste en esta corrida > `.qa/conventions/` > CONFIG > adapter > patrones |
| **Reglas** | Un escenario = un test · `Then` como aserción observable · selectores en page / screen object · tests independientes · cero esperas fijas · sin secretos ni datos reales · ID del escenario en el título o tag del test · no implementa `@manual` ni vías manuales · no agrega casos |
| **Selectores** | Si hay un driver verificado, los lee de la app real. Si no, anota cuáles no pudo confirmar |
| **Verifica después** | Corre solo el recorte escrito. Si hay rojo, lo clasifica (ver sección 5); no toca el `.feature` ni afloja el `Then` |
| **Produce** | Código de test; columna "Código" en `.qa/<dominio>/INDEX.md`. Handoff: `handoff-codegen.md` con mapa escenario → test, comando y resultado |
| **GATE_CODE (enfoque)** | "¿Seguimos con esta implementación?" |
| **GATE_CODE (diff)** | "¿Apruebas el diff y lo paso al reviewer?" |
| **Tus opciones** | Aprobar · corregir el enfoque · autorizar `@possible-auto` · pedir cambios del diff · ante un rojo de clase dudosa, el coordinador despacha un diagnóstico en vez de un heal |

Si CONFIG dice `gherkin-only`, no hay código que generar: los escenarios van a ejecución manual.

### 3.4 Review — `qa-reviewer` + `test-review`

Corre en otra ventana de contexto. No revisa el mismo agente que implementó. Es de solo lectura: el coordinador guarda su handoff. Las reglas completas están en la sección 4.

| | |
|---|---|
| **Recibe** | Análisis, plan, `.feature` de los IDs, handoff de codegen (como índice, no como prueba), código real, convenciones, salida de la corrida. Sin plan se detiene; sin análisis de un test ya implementado (REVIEW_HEAL, mantenimiento) usa plan + `.feature` y lo anota |
| **Verifica** | Cobertura escenario por escenario, fidelidad a la historia, prácticas, que el recorte corra |
| **Produce** | `handoff-review.md` con estado, findings, cobertura y corrida |
| **GATE_REVIEW** | "¿Aceptas el informe? ¿Re-implementamos los findings X, Y?" |
| **Tus opciones** | Aceptar · pedir re-implementar findings (vuelve a codegen) · ante rojos, decidir según la clase |

### 3.5 Diagnóstico — `qa-diagnostic` + `test-diagnose`

No es una fase del pipeline. Entra solo ante una falla observada o un pedido de mantenimiento. Solo lectura, no hace heal.

| | |
|---|---|
| **Recibe** | ID del escenario, ruta del test, comando que falló, log |
| **Verifica** | Encuentra `.feature` y test por grep · reproduce con el recorte más chico · aplica las tres preguntas (sección 5) · si duda entre sistema y test y hay un driver, recorre el escenario a mano · si puede ser un dato faltante en el ambiente, lo verifica antes de culpar al producto |
| **Produce** | `handoff-diagnose.md` (lo guarda el coordinador) con estado (`listo` / `bloqueado`), resultado (`reproducido` / `no-reproducido` / `no-se-pudo-correr`), clase, acción sugerida, comando, extracto real, evidencia y, solo si es `defecto-test`, el parche mínimo propuesto |
| **GATE_DIAGNOSE** | "¿Confirmas la clase y la acción? Sin esto no se toca código ni Gherkin." |
| **Tus opciones** | Confirmar · cambiar la clase o la acción · `defecto-sistema`: decidir si se abre bug · `defecto-escenario`: volver al plan (o al análisis) · `infra`: arreglar el entorno |

Si el test pasa al reproducirlo, el resultado es `no-reproducido`: **no es una clase**. Se informa (flake sospechado si el log decía otra cosa) y se cierra, salvo que pidas repetir. No se hace heal de un flake no observado.

### 3.6 Diagnóstico en lote — `qa-diagnostic` + `test-diagnose/references/batch.md`

| | |
|---|---|
| **Recibe** | Resultado de una corrida (JUnit XML, JSON del runner, log de CI o consola). Opcional: los grupos de la corrida anterior para comparar |
| **Verifica** | Inventario (pasan / fallan / omitidos con motivo) → ¿falló casi todo igual y en el mismo punto? entonces es un grupo `infra` y no se sigue test por test → agrupa por firma de falla → reproduce un representante por grupo |
| **Reglas** | Un grupo = una causa · la agrupación es preliminar hasta tu OK · sin evidencia, el grupo es `indefinido` · comparar con la corrida anterior solo si se pidió |
| **Produce** | Sección `## Grupos` dentro de `.qa/.tmp/<ID-corrida>/handoff-diagnose.md` (no hay un archivo aparte), con grupos `G1`, `G2`… y su clase, causa en una línea, tests, representante reproducido y acción; por grupo, una explicación para negocio y otra técnica. Si el equipo lo decidió en el setup, también anota bugs abiertos del tracker que coinciden. Un recorte por grupo usa `handoff-diagnose-G1.md` |
| **GATE_DIAGNOSE (lote)** | "¿Confirmas los grupos, las clases y las acciones? Puedes aprobar por grupo." |
| **Después** | Una acción por grupo: `defecto-test` → un heal por grupo · `defecto-escenario` → plan de los IDs del grupo · `defecto-sistema` → bug (opcional documentarlo) · `infra` → repetir la corrida cuando el entorno esté bien |

### 3.7 Heal — `qa-implementor` + `test-codegen` (modo heal)

| | |
|---|---|
| **Requiere** | Diagnóstico aprobado con clase `defecto-test` y acción `heal-test`. Sin eso no hay heal |
| **Alcance** | Solo el parche aprobado: selector, espera, fixture. Mínimo y reversible. "Reescribir el flujo" no es heal: es codegen nuevo |
| **Produce** | `handoff-heal.md` y el parche |
| **GATE_HEAL** | "¿Se tocó el .feature?: no" · "¿Apruebas el heal? ¿Quieres review del parche?" |
| **Tus opciones** | Aprobar · pedir REVIEW_HEAL (review del parche, handoff `handoff-review-N.md` con el próximo sufijo libre) · rechazar si se tocó el `.feature` sin un `defecto-escenario` aprobado aparte |

### 3.8 Plan de ataque — `qa-explorer` + `test-planning/references/attack-plan.md`

Solo si lo pides explícitamente ("arma un plan de ataque de la épica X"). El agente nunca lo propone.

| | |
|---|---|
| **Recibe** | Lista de historias de la épica, índice y `CONTEXT.md` del dominio, diseño o wiki de la épica si CONFIG los declara |
| **Produce** | `.qa/<dominio>/attack-plan.md`: mapa de historias, lotes (un lote = una capacidad), orden, dependencias, dudas y tabla de seguimiento. **Sin escenarios**. Handoff: `handoff-attack-plan.md` |
| **GATE_ATTACK** | "¿Apruebas los lotes y el orden? ¿Arrancamos por el lote 1?" |
| **Después** | Cada lote entra al pipeline normal, issue por issue. El coordinador actualiza la tabla de seguimiento al cerrar cada gate de cada lote |

### 3.9 Documentación externa — `qa-documenter` + `qa-document`

Opcional. Solo se ofrece si CONFIG → "Documentación externa" tiene un destino activo para ese momento, o si lo pides.

```mermaid
flowchart LR
    O["Oferta en un gate o pedido tuyo"] --> PV["document-preview: arma el payload, no escribe"]
    PV --> G{"GATE_DOCUMENT"}
    G -->|"sí, por número"| RN["document-run: escribe solo lo aprobado"]
    G -->|"cambia X"| PV
    G -->|"no"| FIN["No se documenta"]
    RN --> REG["Keys y links en CONTEXT.md, columna Documentado en"]
```

| | |
|---|---|
| **Qué se documenta** | Análisis, escenarios, ejecución manual (solo un informe aprobado), corrida automatizada, bug (un `defecto-sistema` confirmado) |
| **Dónde** | Tracker (comentario, subtarea con el nombre que usa el equipo, issue vinculado, campo), test manager (caso de prueba, ejecución con un resultado por caso), wiki (página), archivo de export |
| **Test manager** | Cualquiera: `.qa/integrations/test-manager.md` dice cómo se hace cada operación en el tuyo. La primera publicación es de un solo caso, para que veas cómo queda. La clave de cada caso se guarda en la columna "Caso" del plan y evita duplicados |
| **Verifica en el preview** | Si ya existe lo que va a crear; si existe, la acción es actualizar |
| **GATE_DOCUMENT** | "¿Lo escribo? (sí / no / cambia X)" |
| **Reglas** | Un OK vale para el payload que viste. No documenta un análisis bloqueado ni un plan sin escenarios del issue. No borra ni sobrescribe lo que escribieron personas. Sin acceso de escritura, el destino pasa a archivo de export |

### 3.10 Ejecución manual — `qa-tester` + `manual-execution`

El agente recorre la app real como lo haría una persona. Entra después del review (o directo desde el plan, si no hay nada que automatizar), o cuando lo pides.

| | |
|---|---|
| **Recibe** | IDs aprobados con vía manual, o los que pediste; plan; `.feature`; `.qa/integrations/device.md` |
| **Verifica antes** | Que el ambiente esté permitido (producción nunca), qué versión se prueba, y que una captura de prueba quede en disco |
| **Cómo ejecuta** | Prepara el `Given` y lo comprueba · hace el `When` por la interfaz, sin atajos · espera y observa cada `Then`, con una captura · repite toda falla una vez desde un estado limpio |
| **Resultado** | `pasa` (todos los `Then` observados, con evidencia) · `falla` (el producto mostró otra cosa) · `bloqueado` (no se pudo llegar: driver, dato, entorno o acción sin OK) · `no-ejecutado` |
| **Si falla** | Propone `defecto-sistema`, `defecto-escenario` o `indefinido`. Si pasó en la repetición, queda como falla intermitente: no se redondea a `pasa` |
| **Produce** | Informe versionado en `.qa/<dominio>/executions/`, capturas en la carpeta de evidencia, checklist para lo que ejecuta una persona, selectores vistos para automatizar después, y los guiones que apruebes. Handoff: `handoff-execution.md` |
| **No hace** | Tests automatizados, cambios en `.feature` o plan, publicar resultados, acciones de "piden OK previo" sin tu OK |
| **GATE_EXECUTION** | "¿Apruebas los resultados? ¿Repetimos alguno? ¿Qué hacemos con cada falla?" |
| **Tus opciones** | Aprobar · repetir IDs · decidir bug, corregir el escenario o descartar · informar lo que ejecutaste tú ("AB-07 pasó") · guardar un guion para repetirlo sin el agente · aceptar o no reportarlo en el test manager |

Aprueba mirando las capturas, no solo el resumen: es el único control sobre lo que el agente dice haber visto.

**Repetir sin gastar otra ejecución del agente.** Al terminar, el agente te dice qué escenarios se pueden repetir con un guion y te ofrece guardarlo. Antes de guardarlo lo corre, comprueba que sus capturas muestren lo mismo y que dé rojo si el resultado cambia.

- La próxima vez que pidas esos escenarios, el coordinador corre el guion con un comando, sin despachar al Tester. En verde, con capturas, es `pasa`. En rojo no es un resultado: el agente recorre a mano solo ese escenario y te dice si falló el producto o el guion.
- También puedes correrlos tú y no gastar nada: el comando está en `.qa/integrations/device.md`. Así no queda informe.
- Si el escenario cambió en el `.feature`, el guion queda desactualizado y se vuelve a recorrer a mano.
- No se puede guardar si hay que juzgar algo a ojo, si no hay selectores estables, si gasta un dato de un solo uso o si hace una acción que pide OK.
- Un guion no es un test automatizado: no pasa por review ni entra a la suite. Si lo quieres ahí, pide "Automatiza AB-04".

---

## 4. Reglas del revisor

`qa-reviewer` con la skill `test-review`. Lee los archivos reales: el handoff del implementor es un índice, no una prueba.

### 4.1 Cobertura, escenario por escenario

Para cada escenario `@auto-candidate` (o `@possible-auto` autorizado):

| # | Pregunta | Resultado |
|---|---|---|
| 1 | ¿Existe un test con ese ID? | `cubre` / `cubre-parcial` / `no-cubre` |
| 2 | ¿El Given se materializa (fixture, seed, preparación por API) y no se asume? | |
| 3 | ¿El When ejecuta la acción del actor y no otra parecida? | |
| 4 | ¿El Then observa el resultado del Gherkin y no un proxy? | |
| 5 | ¿El AC relacionado queda ejercido? | |

`@manual` y las vías manuales no se penalizan por no tener código. Sí se penaliza si alguien lo implementó mal, o si un `@auto-candidate` quedó sin implementar sin nota.

### 4.2 Fidelidad a la historia

| Situación | Cómo lo trata |
|---|---|
| Falta el happy path del análisis | Finding |
| Faltan unhappy literales | Finding |
| Faltan inferidos | Se mencionan; no son críticos salvo que los hayas aprobado como obligatorios |
| Regresión listada y no cubierta | major |
| Requisitos que no están en análisis, plan ni AC | No los inventa |

### 4.3 Prácticas (fallar es major salvo que CONFIG lo permita)

| Chequeo |
|---|
| Selectores fuera del page / screen object o del módulo de locators |
| Esperas fijas |
| Dependencia de orden entre tests |
| Datos de producción o secretos |
| Duplicación de un helper que ya existía |
| Test que no corre con el comando documentado |
| `.only` / `skip` / `xit` olvidado |
| Aserción vacía o `expect(true)` |
| Escenario reescrito en silencio para calzar con el código |
| Skip / xfail sobre un Then que documenta un AC |
| Violación de una convención mandatoria de `.qa/conventions/` |
| ID del escenario ausente del título o tag del test |

### 4.4 Severidad y estado

| Severidad | Cuándo |
|---|---|
| crítico | Escenario aprobado sin test, aserción que no observa el Then, test que no corre, o `.feature`/Then alterado para ocultar un `defecto-sistema` |
| major | Violación de convenciones o datos, flakiness evidente, escenario cubierto a medias |
| minor | Naming, duplicación menor, comentarios |

| Estado | Criterio |
|---|---|
| `aprobado` | Cero críticos, cero majors |
| `aprobado-con-minors` | Solo minors |
| `cambios-requeridos` | Algún crítico o major |

Cada finding trae un pedido concreto (archivo y línea), no "mejorar las aserciones".

### 4.5 Corrida y rojos

Corre el recorte si el entorno lo permite. Si no corrió, lo dice (`no-corrido`): no asume verde.

| Rojo | Clase | Pedido del reviewer |
|---|---|---|
| El producto no cumple el Then aprobado | `defecto-sistema` | Que decidas bug o replanteo. Prohibido pedir cambiar el escenario |
| El Then no coincide con el AC o el análisis | `defecto-escenario` | Volver al Explorer |
| Locator, espera, fixture, page object | `defecto-test` | Diagnostic + heal, sin reescribir el Feature |
| No se pudo ejecutar | `infra` | — |

### 4.6 Qué nunca hace el revisor

- Editar código o Gherkin.
- Dar crédito por "buena estructura" si falta un Then.
- Pedir cambios de Look & Feel que el plan omitió a propósito.
- Sugerir aflojar una aserción ante un `defecto-sistema`.

---

## 5. Clases de defecto

Todo rojo se clasifica. Nunca se esconde un defecto del producto ajustando el escenario.

```mermaid
flowchart TD
    START["Test rojo"] --> REP{"¿Se reproduce con el recorte más chico?"}
    REP -->|"pasa ahora"| NR["Resultado no-reproducido: sin clase, se informa y se cierra"]
    REP -->|"no se puede correr"| INF["infra"]
    REP -->|"falla"| Q1{"Pregunta 1: ¿El Then describe lo que pide el AC o el escenario aprobado?"}
    Q1 -->|"no"| DE["defecto-escenario"]
    Q1 -->|"sí"| Q2{"Pregunta 2: ¿El test ejercita de verdad ese Then?"}
    Q2 -->|"no"| DT["defecto-test"]
    Q2 -->|"sí"| Q3{"Pregunta 3: ¿El producto hace lo que el Then pide?"}
    Q3 -->|"no"| DS["defecto-sistema"]
    Q3 -->|"sí y aun así falla"| DT2["defecto-test: espera, timing, estado sucio"]
    Q3 -->|"duda"| MAN{"¿Hay driver? Recorrerlo a mano"}
    MAN -->|"a mano funciona"| DT
    MAN -->|"a mano también falla"| DS
    MAN -->|"no se puede separar"| IND["indefinido"]
```

| Clase | El test | El escenario | El producto | Acción sugerida | Quién sigue | Prohibido |
|---|---|---|---|---|---|---|
| `defecto-sistema` | bien | bien | mal | `abrir-bug` | Tú decides (y opcionalmente se documenta). El test queda rojo | Cambiar el Then, relajar la aserción, skip / xfail |
| `defecto-escenario` | bien o irrelevante | mal | ? | `corregir-escenario` | Explorer: plan (o análisis si el AC está mal) | Corregirlo en el código "como si el producto tuviera razón" |
| `defecto-test` | mal | bien | bien | `heal-test` | Implementor en modo heal, después de tu OK | Disfrazarlo de bug o de cambio de escenario |
| `infra` | no se pudo ejecutar | — | — | `no-hacer-nada` | Tú arreglas el entorno | Diagnosticar test por test |
| `indefinido` | — | — | sin evidencia suficiente | `decidir-persona` | No se actúa: el coordinador muestra la evidencia y tú decides | Elegir heal "por las dudas" |

Excepción en codegen: si el `defecto-test` es un error obvio del código que el implementor acaba de escribir, lo corrige él. Si es código que ya existía, lo eleva a diagnóstico.

---

## 6. Cómo cargan contexto los agentes

`.qa/` tiene índices **para agentes**: cada agente carga solo lo que su tarea necesita, para que el sistema escale a decenas de dominios.

```mermaid
flowchart TD
    ROOT[".qa/INDEX.md: una fila por dominio, raíces, recetas de grep, qué cargar por tarea"] --> DOM[".qa/dominio/INDEX.md: capacidades, prefijos y próximo NN, docs de referencia"]
    ROOT --> CFG[".qa/CONFIG.md: configuración vigente"]
    CFG -.->|"cita D-NNN"| DEC[".qa/DECISIONS.md: log con responsable"]
    DOM --> CTX[".qa/dominio/CONTEXT.md: solo análisis y plan"]
    DOM --> PLAN[".qa/dominio/capacidad.md: plan y trazabilidad"]
    ROOT --> INT[".qa/integrations/: dispositivos y test manager"]
    DOM --> EXE[".qa/dominio/executions/: informes de ejecución manual"]
    PLAN --> FEAT["Archivos .feature: fuente de verdad del Gherkin"]
    FEAT -.->|"grep del ID del escenario"| CODE["Código de test"]
    CTX -.->|"al compactar"| HIST[".qa/dominio/HISTORY.md"]
```

Lo que se puede buscar por tag no se indexa a mano:

| Pregunta | Cómo la responde el agente |
|---|---|
| ¿Qué escenarios cubren el issue X? | `grep` de `@X` en los `.feature` |
| ¿Dónde está implementado AB-01? | `grep` de `AB-01` en el código de test |
| ¿A qué plan pertenece AB-01? | Prefijo `AB` → `.qa/INDEX.md` → índice del dominio → plan |
| ¿Todo lo de un plan? | `grep` de `@<dominio>-<capacidad>` en los `.feature` |
| ¿Hay una decisión sobre Y? | `grep` en `.qa/DECISIONS.md` |

Qué cargar por tarea:

| Tarea | Carga | No carga |
|---|---|---|
| Análisis | `INDEX.md` → índice del dominio → `CONTEXT.md` | planes, features, código |
| Plan | índice del dominio → el plan elegido → sus `.feature` | otros planes, otros dominios (salvo "Relaciones") |
| Plan de ataque | índice del dominio → `CONTEXT.md` | features, código |
| Codegen / heal | el plan → `.feature` de los IDs → convenciones → código existente por grep | CONTEXT, otros planes |
| Review | análisis → plan → `.feature` de los IDs → código por grep | otros dominios |
| Ejecución manual | el plan → `.feature` de los IDs → `integrations/device.md` | CONTEXT, código, otros planes |
| Diagnóstico | grep del ID → `.feature` + test → plan si hace falta | CONTEXT |
| Documentación | solo el artefacto a documentar, y `integrations/test-manager.md` si es el destino | todo lo demás |

Presupuestos (al pasarse, se compacta: lo no vigente va a `HISTORY.md` o `DECISIONS.md` y queda un puntero; nunca se borra sin mover):

| Archivo | Máximo |
|---|---|
| `.qa/INDEX.md` | 100 líneas |
| `.qa/<dominio>/INDEX.md` | 150 líneas |
| `.qa/<dominio>/CONTEXT.md` | 300 líneas |
| Plan `.qa/<dominio>/<capacidad>.md` | 300 líneas |
| `.qa/CONFIG.md` | 250 líneas |

El coordinador tampoco reenvía el hilo completo: cada despacho dice qué cargar (`CARGAR`), qué aprobaste y qué preguntas ya respondiste.

---

## 7. Decisiones

Ninguna preferencia del equipo tiene un default oculto. El agente detecta, propone y pregunta; el equipo decide.

### 7.1 Qué decide el equipo en el setup

| Bloque | Qué se decide |
|---|---|
| 1. Identidad | Idioma de los escenarios, nombre del producto, prefijo por defecto de tickets |
| 2. Tracker y fuentes | Tracker y acceso; si el diagnóstico puede leer el tracker para cruzar bugs abiertos (propuesta: no); wiki, diseño, repo de producto, contratos de API; issues partidos por capa |
| 3. Layout de tests | Por superficie: framework, rutas de `.feature` y código, comando; ruteo de automatizables y manuales |
| 4. Dominios iniciales | Opcional: áreas de negocio en kebab-case |
| 5. Convenciones de la casa | `naming`, `folders`, `selectors`, `data`, `waits`, `comments`: adoptar lo inferido, definir o dejar para después; si son mandatorias |
| 6. Ambientes y ejecución | Ambientes, si el entorno del agente puede correr tests, precondiciones, si se corre el recorte en codegen y review. Ejecución manual: driver y dispositivo por superficie, ambientes permitidos, cuentas de prueba, acciones que piden OK, vía por defecto, dónde queda la evidencia |
| 7. Automatización e IDs | Tags de automatización, regla de Look & Feel, regla de IDs y qué cuenta como "subido" |
| 8. Documentación externa | Qué, dónde, cómo y cuándo se ofrece. Vacío = el agente no ofrece nada. Test manager: cuál y cómo se accede, o dejarlo para después |

### 7.2 Cómo queda registrada

```mermaid
flowchart LR
    ANS["Tu respuesta en el setup o en un gate"] --> Q{"¿Vale para más de este ID?"}
    Q -->|"no"| H["Queda en el handoff del ID"]
    Q -->|"sí"| D["Entrada nueva en DECISIONS.md con tu nombre"]
    D --> C["CONFIG o la convención se actualizan y citan el D-NNN"]
```

- `DECISIONS.md` solo crece. Cada entrada: fecha, título, **Decidió**, alcance, decisión, por qué, reemplaza, impacta en, origen.
- El responsable es la persona que interactúa con el agente (se resuelve con `git config user.name` o te lo pregunta, una vez por sesión). Un agente nunca es responsable: sin persona, es una pregunta abierta.
- `CONFIG.md` y `conventions/` describen solo el estado vigente y citan el `D-NNN`.

### 7.3 Cómo cambiar una decisión

Dile al coordinador: "Cambiemos la decisión de <tema>". `project-setup` entra en modo cambio de decisión: repite solo el bloque afectado, agrega una entrada nueva con `Reemplaza: D-NNN` y actualiza CONFIG o la convención. Las entradas viejas no se editan.

Si lo que cambió es el repo (carpetas, frameworks, tracker), pide un re-sync: detecta diferencias y propone solo los cambios, con OK por cambio.

---

## 8. Qué hacer si…

Para "dónde se arregla" cada síntoma en la configuración, ver `ADOPTION.md` §4. Esta tabla dice qué pedirle al coordinador.

| Situación | Qué hacer |
|---|---|
| El análisis volvió bloqueado (`gaps.md`) | Consigue las respuestas de las preguntas del `gaps.md` y vuelve a pedir el análisis. No se puede pasar a planning |
| El issue trae varias features sin separar | Es un gap crítico: aclara o separa el alcance antes de seguir |
| El issue toca dos dominios | Puede repartirse en dos planes; confirma la división en el gate |
| El handoff tiene inferidos o `[asumir — confirmar]` | Confírmalos o corrígelos en el gate. Un inferido nunca se convierte en hecho |
| Un escenario quedó `@possible-auto` | Mira en el plan qué dato o mock lo volvería `@auto-candidate`; autoriza su implementación o déjalo afuera |
| El issue pide "igual al diseño" | Look & Feel no genera escenario. Si lo pusieron en Gherkin, recházalo en el gate |
| Un test viejo falla y su `analysis.md` ya no existe | Es normal: `.qa/.tmp/` es temporal. Para mantenimiento la fuente es el plan + los `.feature`; solo un issue nuevo exige análisis |
| Un test se puso rojo en CI | "Se rompió <ID>. Diagnostica; no hagas heal sin que yo elija la clase." |
| Falló media suite | "Agrupa por causa las fallas de esta corrida: <reporte>." Decide por grupo |
| Falló casi todo en el primer paso | Es `infra`: arregla el entorno y repite la corrida |
| El agente propone heal de algo que parece un bug | Rechaza: con duda entre sistema y test la clase es `indefinido` |
| Un rojo "se arregló" cambiando el Then | Rechaza el handoff: es `defecto-sistema` o `defecto-escenario` |
| El review dice `no-corrido` | No es verde. Revisa CONFIG → "Ambientes y ejecución" (¿el entorno del agente puede correr tests?) o córrelo tú |
| El mismo tipo de `defecto-test` se repite (selectores, esperas) | "Cambiemos la decisión de selectores / esperas": define la convención y márcala mandatoria |
| Codegen avisa que una convención mandatoria está en `TODO` | Defínela (cambio de decisión) o desmárcala como mandatoria |
| Un campo de CONFIG dice `TODO` y el agente pregunta | Respóndelo; si vale en general, queda como decisión y se actualiza CONFIG |
| Un MCP de diseño o wiki da error de permisos | La configuración no coincide con el acceso real: revisa la decisión (por ejemplo, diseño por capturas) |
| Cambiaron carpetas, framework o tracker | Re-sync de `project-setup` |
| `CONTEXT.md` u otro índice pasó su presupuesto | Pide compactar: lo no vigente va a `HISTORY.md` con puntero |
| `CONFIG.md` crece con historia | Mueve la historia a `DECISIONS.md` |
| El repo tiene un `.qa/` de la versión anterior | Corre el setup: propone la migración dominio por dominio |
| Hay que encarar una épica entera | Pide un plan de ataque. El agente no lo propone solo |
| Quieres el flujo E2E completo de un dominio | "Genera el E2E de <dominio>" |
| Vas a repetir seguido una ejecución manual | "Guarda el guion de AB-04." La próxima corrida lo usa sin recorrer la app paso a paso |
| Quieres que se recorra a mano aunque haya guion | "Ejecuta AB-04 a mano, sin guion." |
| No quieres automatizar un escenario | Cambia su vía en GATE_PLAN o GATE_CODE: "AB-04 ejecútalo a mano". El tag queda como estaba |
| Quieres automatizar algo que se venía ejecutando a mano | "Automatiza AB-04." Los selectores que anotó el Tester sirven de punto de partida |
| El agente no usa el navegador o el emulador | Revisa `.qa/integrations/device.md`. Si está `sin conectar`: "Conecta el emulador." |
| La ejecución manual quedó `bloqueado` | No es una falla del producto: resuelve el motivo (driver, dato, entorno u OK) y pide repetir solo ese ID |
| Una falla manual es `intermitente` | Pide repetirla las veces que haga falta antes de abrir un bug. El agente no la cuenta como `pasa` |
| El equipo cambió de test manager | "Conecta el test manager": se rehace el perfil. Las claves viejas de la columna "Caso" hay que revisarlas |
| Quieres documentar en el tracker o test manager | "Documenta <artefacto> en <destino>". Verás el payload antes de que se escriba |

### Frases que reconoce el coordinador

| Para | Dile |
|---|---|
| Configurar | "Configura el proyecto para testing agéntico." |
| Arrancar un issue | "Analiza PROJ-123 y sigue el flujo de testing agéntico." |
| Plan | "Arma el plan" · "agrégalo al plan de <capacidad>" |
| Código | "Implementa los escenarios" (si no quieres el gate de enfoque, apruébalo explícitamente: el coordinador despacha con `DIRECTO: sí`) |
| Review | "Revisa lo que se generó." |
| Ejecución manual | "Ejecuta AB-01 a mano" · "corre la regresión manual de <plan>" · "AB-07 pasó" · "guarda el guion de AB-01" |
| Conectar una herramienta | "Conecta el test manager" · "conecta el emulador" |
| Mantenimiento | "Se rompió este test" · "diagnostica el rojo" · "agrupa las fallas de esta corrida" |
| Plan de ataque | "Arma un plan de ataque de la épica X." |
| Documentar | "Documenta esto en <destino>." |
| Cambiar una decisión | "Cambiemos la decisión de <tema>." |
| Cortar | "Paramos acá." |

---

## 9. Glosario

| Término | Significado |
|---|---|
| Coordinador | La sesión principal con la skill `qa-orchestrate`. El único que te habla |
| Subagente | `qa-explorer`, `qa-implementor`, `qa-reviewer`, `qa-tester`, `qa-diagnostic`, `qa-documenter`. Trabajan en su propio contexto y devuelven un handoff |
| Gate | Punto donde el flujo se detiene hasta que apruebas, corriges o respondes |
| Handoff | Archivo `.qa/.tmp/<ID>/handoff-<fase>.md` con lo hecho, lo inferido y las preguntas abiertas |
| Despacho | El mensaje del coordinador a un subagente: TAREA, ID, CARGAR, APROBADO, PREGUNTAS, RESTRICCIONES |
| Dominio | Área de negocio (`checkout`, no `api-orders`). Carpeta `.qa/<dominio>/` |
| Capacidad / plan | Grupo de historias que comparten pantalla, actor y datos. Archivo `.qa/<dominio>/<capacidad>.md`, sin Gherkin |
| Historia | Lo que cubre un `.feature`: carpeta = dominio, archivo = historia |
| ID de escenario | `@<PREFIJO>-<NN>`, estable. Un ID subido a un tracker o test manager queda retirado |
| Vía | Cómo se cubre un escenario: `automatizar`, `manual-agente` o `manual-persona`. La decides tú; no cambia el tag |
| Driver | La herramienta con la que el agente abre y usa la app: un MCP de navegador o de dispositivos, una CLI o un cliente HTTP |
| Evidencia | Captura o respuesta guardada en un archivo que muestra lo que se observó en un `Then` |
| Informe de ejecución | Registro versionado de una corrida manual. `borrador` hasta que lo apruebas |
| Guion | Archivo que repite una ejecución manual con un comando, sin el agente. `.qa/<dominio>/replays/<ID-escenario>` |
| Recorte | El subconjunto mínimo de tests que se corre (los IDs del despacho), nunca la suite entera por defecto |
| Enfoque | Lo que el implementor propone antes de escribir código |
| Heal | Parche mínimo de un `defecto-test` aprobado. Nunca cambia el escenario |
| Modo liviano | Análisis de un issue cuya capa se prueba fuera del repo: solo contexto de dominio, sin plan |
| Gap crítico | Falta que bloquea el análisis y produce `gaps.md` |
| Inferido | Dato que no está en el issue, marcado con su origen hasta que lo confirmes |
| Convención de la casa | Regla de `.qa/conventions/` que gana sobre el adapter del framework |
| Adapter | Guía corta por framework que usa `test-codegen` |
| Re-sync | Modo de `project-setup` para cuando cambió el repo |
