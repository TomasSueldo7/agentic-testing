# QA Project Config

> Lee este archivo al inicio de cualquier skill del flujo. Si un valor dice `TODO`, detente y pregunta: no inventes.
> Describe **solo el estado vigente**. La historia y el porqué de cada valor viven en `DECISIONS.md` (columna o nota `D-NNN`).
> Presupuesto: 250 líneas. Si una celda necesita más de una línea, el detalle va a una convención o a DECISIONS.md.

## Identidad

| Campo | Valor | Decisión |
|---|---|---|
| Versión del paquete | {{VERSION}} (`plugin` / `copia`) | |
| Idioma de escenarios | TODO (es / en / …) | |
| Nombre del producto | TODO | |
| Prefijo por defecto de tickets | TODO (vacío = no expandir IDs sueltos) | |

## Tracker (lectura)

| Campo | Valor | Decisión |
|---|---|---|
| Tipo | none (`jira` / `github` / `linear` / `azure-devops` / `none`) | |
| Proyecto / espacio | — | |
| Acceso | — (MCP y nombre del server, CLI o "texto pegado") | |
| ¿El diagnóstico lee el tracker? | no (sí = `qa-diagnostic` cruza bugs abiertos, solo lectura) | |
| Destino de trazabilidad | issue (`issue` = el issue analizado; `requerimiento-padre` = el requerimiento que cubre el issue, y cómo se encuentra: padre, tipo de link) | |

Si `Tipo` es `none`, el input es texto pegado, PRD o archivo local. Nunca intentes crear issues.

## Fuentes

El equipo declara qué fuentes usa. Una fuente declarada y con acceso se usa; una no declarada no se busca.

| Fuente | ¿Se usa? | Acceso | Notas |
|---|---|---|---|
| Wiki (Confluence, Notion, …) | no | — | Se busca por épica / padre, nunca por el issue puntual |
| Diseño (Figma, …) | no | — (MCP / capturas) | Con MCP: lo leen el coordinador y qa-explorer. Sin MCP: capturas. No bloquear solo por falta de diseño |
| Repo de producto | no | — | Para contexto de código fuera de este repo |
| Contratos de API (OpenAPI/Swagger) | no | — | Ruta o URL |

## Layout de artefactos QA

| Artefacto | Ruta |
|---|---|
| Índice raíz | `.qa/INDEX.md` |
| Decisiones | `.qa/DECISIONS.md` |
| Índice de dominio | `.qa/<dominio>/INDEX.md` |
| Contexto de dominio | `.qa/<dominio>/CONTEXT.md` |
| Plan | `.qa/<dominio>/<capacidad>.md` |
| Plan de ataque (solo a pedido) | `.qa/<dominio>/attack-plan.md` |
| Análisis, gaps, handoffs (temporal, gitignored) | `.qa/.tmp/<ID>/` |

## Layout de tests

Una fila por superficie que este repo automatiza.

| Scope | Framework | Features (.feature) | Código | Comando | Señales de detección |
|---|---|---|---|---|---|
| UI | TODO | TODO (ej. `features/ui/<epica>/<historia>.feature`) | TODO | TODO | TODO |
| API | TODO | TODO | TODO | TODO | TODO |

Frameworks con adapter en `test-codegen`: `playwright-ts`, `playwright-js`, `cypress`, `cypress-cucumber`, `maestro`, `behave`, `pytest-bdd`, `cucumber-js`, `cucumber-jvm`, `webdriverio`, `detox`, `gherkin-only`.

### Ruteo de `.feature` (automatización × scope × nivel)

Nivel: `—` si el equipo no separa carpetas por nivel de prueba (ej. componente vs E2E). Si separa, una fila por nivel.

| Automatización | Scope | Nivel | Carpeta raíz |
|---|---|---|---|
| `@auto-candidate` / `@possible-auto` | UI | — | TODO |
| `@auto-candidate` / `@possible-auto` | API | — | TODO |
| `@manual` | UI | — | TODO |
| `@manual` | API | — | TODO |

## Superficies que el framework no puede manejar (opcional)

Partes del producto con las que el framework no puede interactuar ni verificar (un canvas de motor de juego o WebGL, diálogos nativos del sistema operativo, hardware). Un escenario cuyo When o Then depende de una de ellas es `@manual`.

| Superficie | Cómo se reconoce en un requerimiento | Decisión |
|---|---|---|

## Issues partidos por capa (opcional)

Vacío si el equipo no parte una feature en varios tickets por capa.

| Tag en el título | Significa | Scope | Dónde se prueba | ¿Este repo? |
|---|---|---|---|---|

## Ambientes y ejecución

| Campo | Valor | Decisión |
|---|---|---|
| Ambientes | TODO (ej. `local`, `test`) | |
| ¿El entorno del agente puede correr tests? | TODO (sí / no / con precondiciones) | |
| Precondiciones para correr | TODO (VPN, dispositivo, seed, …) | |
| Correr el recorte en codegen | sí | |
| Correr el recorte en review | sí | |

## Ejecución manual y dispositivos

Lo que no se automatiza lo ejecuta `qa-tester` en la app real, o una persona con checklist. Herramienta, ambientes, cuentas y reglas: `.qa/integrations/device.md`.

| Campo | Valor | Decisión |
|---|---|---|
| ¿El agente puede ejecutar escenarios en la app? | TODO (sí / no) | |
| Superficies con driver | TODO (ej. `web: playwright`, `mobile: maestro`) | |
| Vía por defecto de lo automatizable | automatizar (`automatizar` / `manual-agente` / `manual-persona`) | |
| Evidencia | `.qa/.tmp/<ID>/evidence/` | |
| Informe de ejecución | `.qa/<dominio>/executions/<AAAA-MM-DD>-<slug>.md` | |
| Guiones de repetición | ofrecer (`ofrecer` / `siempre` / `no`), en `.qa/<dominio>/replays/` | |

## Convenciones de código (codegen)

| Campo | Valor | Decisión |
|---|---|---|
| Patrón de páginas / pantallas | TODO (page-object / screen-object / módulos de locators / —) | |
| Patrón de datos | TODO (`fixtures` / `factories` / `api-setup` / `db-seed` / `mix`) | |
| Idioma del código | TODO | |
| Lint / format | TODO | |
| Selectores preferidos | TODO | |
| Prohibido en tests | sleeps fijos, secretos hardcodeados, usuarios de producción | |

## Convenciones de la casa

Archivos en `.qa/conventions/` que leen `test-codegen`, `test-review` y `test-diagnose`. En conflicto, ganan sobre el adapter genérico. Los decide el equipo en el setup y se pueden cambiar cuando quiera (con su entrada en DECISIONS.md).

| Archivo | ¿Mandatorio? | Decisión |
|---|---|---|
| `naming.md` | no | |
| `folders.md` | no | |
| `selectors.md` | no | |
| `data.md` | no | |
| `waits.md` | no | |
| `comments.md` | no | |

## Tags Gherkin

Esquema por defecto: `@<ID-issue> @<PREFIJO>-<NN> @<dominio>-<capacidad> @<tipo> @<scope> @<automatizacion>`.
Si el repo ya usa otras formas de tag, mapea cada rol acá: esta tabla gana sobre el esquema por defecto de `test-planning`. Un rol marcado "no" no se escribe.

| Rol | Forma del tag en este repo | Nivel (feature / escenario) | ¿Obligatorio? | Decisión |
|---|---|---|---|---|
| Trazabilidad | `@<ID-issue>` (o el destino de Tracker → Destino de trazabilidad) | escenario | sí | |
| ID de escenario | `@<PREFIJO>-<NN>` | escenario | sí | |
| Plan | `@<dominio>-<capacidad>` | escenario | sí | |
| Tipo | `@smoke` / `@regression` / `@e2e` / `@api` / `@ui` | escenario | sí | |
| Scope | `@happy-path` / `@edge-case` / `@unhappy-path` | escenario | sí | |
| Automatización | `@auto-candidate` / `@possible-auto` / `@manual` | escenario | sí | |
<!-- | Otro (del equipo) | ej. `@priority:P1` | escenario | sí | D-0NN | -->

| Tag de automatización | Significa |
|---|---|
| `@auto-candidate` | Determinístico con los datos y el entorno actuales |
| `@possible-auto` | Determinístico si se prepara el dato o el mock. No asumir manual |
| `@manual` | No automatizable: hardware, permisos nativos o precondiciones no simulables. Puede ejecutarlo el agente si el driver llega |

El tag dice si **se puede** automatizar. Cómo se cubre en la práctica es la **vía**, columna del plan: `automatizar` / `manual-agente` / `manual-persona`.

Look & Feel ("se ve como el diseño") **no genera escenario**.

## IDs de escenario

| Campo | Valor | Decisión |
|---|---|---|
| Prefijo | 2–3 letras por historia | |
| Numeración | correlativa; un número no subido se reutiliza; un ID subido queda retirado | |
| ¿Qué cuenta como "subido"? | TODO (ej. importado a Xray, publicado en el tracker) | |

## Defectos y mantenimiento

| Campo | Valor |
|---|---|
| Clases | `defecto-sistema` / `defecto-escenario` / `defecto-test` / `infra` / `indefinido` (no se actúa: la persona decide con la evidencia) |
| Self-heal automático | no |
| Flujo de mantenimiento | `qa-diagnostic` → gate humano → heal solo si `defecto-test` |

Nunca cambiar un `.feature` para poner verde un `defecto-sistema`.

## Test manager (opcional)

| Campo | Valor | Decisión |
|---|---|---|
| Herramienta | none | |
| Perfil | `.qa/integrations/test-manager.md` (existe solo si está conectado) | |

## Documentación externa (opcional)

Qué documenta el equipo, dónde y cuándo se ofrece. Vacío = el agente no ofrece nada salvo que la persona lo pida. Cada escritura pide OK explícito en el momento.

| Qué | Destino | Acción | Cuándo ofrecerlo | Activo | Decisión |
|---|---|---|---|---|---|
<!-- | Análisis | jira | comentario en el issue | al cerrar GATE_ANALYSIS | sí | D-005 | -->
<!-- | Escenarios | test manager | caso de prueba | al cerrar GATE_PLAN | no | | -->
<!-- | Ejecución manual | test manager | ejecución de prueba | al cerrar GATE_EXECUTION | sí | | -->
<!-- | Corrida automatizada | test manager | ejecución de prueba | al cerrar GATE_REVIEW | no | | -->
<!-- | Resultado de corrida | confluence | página por regresión | a pedido | sí | | -->

Acciones posibles: `comentario`, `subtarea:<nombre>`, `issue vinculado`, `campo:<nombre>`, `caso de prueba`, `ejecución de prueba`, `página`, `archivo:<ruta>`.

## Herramientas locales

| Herramienta | ¿Obligatoria? | Para qué |
|---|---|---|
