---
name: test-planning
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
description: >
  Activar siempre que haya que generar, escribir o expandir un plan de pruebas o
  escenarios. Triggers: "genera el plan de tests", "arma los casos de prueba",
  "qué tests hay que escribir para", "expande la suite de", "necesito los
  escenarios Gherkin para", "genera los .feature de", "convierte el análisis en
  plan", "genera el E2E de [dominio]", "arma un plan de ataque de la épica X",
  un ID seguido de "plan" o "casos". También cuando se menciona Gherkin, BDD,
  Scenario, Feature, Given/When/Then, Xray, Zephyr o Cucumber en el contexto de
  un issue. Requiere un análisis de navigate-reqs. No genera código.
---

# test-planning

Incorpora uno o más análisis al plan de pruebas que corresponde, generando o expandiendo escenarios Gherkin.

Lee `.qa/INDEX.md` y `.qa/CONFIG.md` primero.

**Modelo de datos:**

- **Plan** `.qa/<dominio>/<capacidad>.md` — índice y trazabilidad de una capacidad (un grupo de historias que comparten pantalla, actor y datos). Tiene identidad propia, desacoplada de los issues. **Nunca contiene Gherkin embebido.** Nunca se nombra con el ID del primer ticket.
- **`.feature`** — los archivos reales, en las raíces de CONFIG → "Ruteo de `.feature`". **Única fuente de verdad** del Given/When/Then. Carpeta = dominio, archivo = historia.
- **Índice del dominio** `.qa/<dominio>/INDEX.md` — capacidades, prefijos de ID y próximo número libre.
- **Análisis** `.qa/.tmp/<ID>/` — temporal. No convive con el plan.

El output es **siempre Gherkin**. Esta skill nunca genera código de automatización.

Referencias (cárgalas solo cuando el paso lo pide):

- `references/framework-conventions.md` — Pasos 3 y 6
- `references/test-data-strategies.md` — Paso 5
- `references/plan-template.md` — Pasos 8, 9 y 10
- `references/attack-plan.md` — solo para un plan de ataque pedido explícitamente

---

## Paso 1 — Precondiciones

Busca `.qa/.tmp/<ID>/analysis.md`.

- **No existe, y el despacho es una corrección de un test ya implementado** (por ejemplo, un `defecto-escenario` de mantenimiento) → la fuente es el plan + los `.feature` (versionados, cuentan como aprobados). Sigue sin análisis y anota en el handoff `sin análisis: fuente plan + .feature`. Solo un issue **nuevo** exige análisis.
- **No existe, y es un issue nuevo** → si CONFIG declara que el análisis se documenta en el tracker, pide al coordinador que lo recupere (o léelo si tienes acceso de lectura). Si no está en ningún lado: `⚠️ No hay análisis para <ID> — correr navigate-reqs primero` y detente.
- **Bloqueado** (`gaps.md`) → `⛔ El análisis de <ID> está bloqueado por gaps — ver .qa/.tmp/<ID>/gaps.md` y detente.
- **Modo liviano** según "Notas para test-planning" → `ℹ️ <ID> está en modo liviano — solo contexto de dominio, no genera plan` y detente.

---

## Paso 2 — Resolver el plan

El paso más importante: decide si se crea un plan o se expande uno existente.

**2a — La persona lo indicó** ("agrégalo al plan de login") → usar ese. Ir al Paso 3.

**2b — Inferir por dominio.** Lee el campo Dominio del análisis y `.qa/<dominio>/INDEX.md` → "Capacidades". No cargues los planes todavía.

Con candidatos → propón y espera:

```
El issue PROJ-154 pertenece al dominio checkout.

Capacidad existente:
  `checkout-pago` — Pago con tarjeta (pago.md)

¿Lo agrego a ese plan (misma pantalla y datos) o es otra capacidad
(archivo nuevo en .qa/checkout/)?
```

Sin candidatos → propone carpeta, archivo y tag, y espera.

**2c — Nombre final:** `.qa/<dominio>/<capacidad>.md`, tag `@<dominio>-<capacidad>`. Nunca `.qa/<ID>/` ni `<ID>-<dominio>.md`. El tag del plan no es el nombre del `.feature`.

**2d — Expandir o archivo nuevo:**

- Mismo plan si la historia comparte pantalla, actor y Background/datos, y se prueba como continuación del mismo recorrido.
- Archivo nuevo si es otra superficie o no reutiliza el Background.
- No partas un plan por issue. No fusiones toda la épica en un plan.

---

## Paso 3 — Framework

1. Si el análisis trae un tag de capa (CONFIG → "Issues partidos por capa"), manda el tag.
2. Si no, CONFIG → "Layout de tests" según el scope del análisis.
3. Si CONFIG tiene varias filas para ese scope o ninguna, pregunta.

Estilo y tags por framework: `references/framework-conventions.md`.

---

## Paso 4 — Contexto

Carga solo esto:

1. El análisis completo.
2. `.qa/<dominio>/CONTEXT.md` (flujos E2E, relaciones, fixtures). Si "Relaciones" apunta a otro dominio que el flujo cruza, carga también el `CONTEXT.md` de ese dominio.
3. **Modo expansión:** el plan elegido (tabla de Trazabilidad) y sus `.feature`, para no duplicar y reutilizar el Background.
4. Wiki o diseño: no hace falta releerlos para un plan simple (el análisis ya extrajo lo relevante). Releerlos solo para un E2E o si el análisis no alcanza para un flujo que cruza issues.

---

## Paso 5 — Datos de prueba

Orden: (1) lo que diga la persona, (2) datos existentes del repo (fixtures, seeds, mocks, variables de entorno de test), (3) sintéticos con instrucciones concretas de creación. Si existe `.qa/conventions/data.md`, manda. Patrones por tipo de escenario: `references/test-data-strategies.md`.

---

## Paso 6 — Escribir los escenarios

### Reglas generales

- **Un Feature por flujo principal.**
- **Scenario Outline** solo para el **mismo** flujo con 2–4 variantes representativas. Nunca el producto cartesiano.
- **Escenarios, no casos de prueba.** El entregable es un recorrido que el actor haría:
  - Dos capacidades ejercidas en el mismo recorrido sin inflarlo (filtrar y después ordenar; ver la lista y los datos de una tarjeta) van en **un** Scenario. `When` puede repetirse para pasos sucesivos.
  - No dupliques un happy path en dos variantes (ej. con y sin conexión) si la operación no cambia: cúbrelo donde el AC lo pide.
- **Look & Feel no genera escenario** (layout, colores, "igual al diseño", truncado, espaciados), aunque el issue lo liste.
- **Idioma:** el de CONFIG. No mezclar dentro de un Feature.
- **Granularidad:** `Given` estado previo (nunca acciones), `When` acción del actor, `Then` resultado observable (nunca intención).

```gherkin
# ✅ Un recorrido (filtrar + ordenar)
When activa el filtro "Pendientes"
Then la lista muestra solo los pedidos pendientes
When ordena por fecha de entrega
Then los pedidos pendientes aparecen del más próximo al más lejano

# ❌ Dos casos de prueba para el mismo recorrido
Scenario: Filtrar pendientes
Scenario: Ordenar la lista ya filtrada
```

### Cobertura obligatoria por flujo

- [ ] Happy path principal
- [ ] Unhappy paths literales del análisis
- [ ] Unhappy `[inferido-dominio]` con razonable certeza
- [ ] Unhappy `[inferido-prompt]`
- [ ] Regresión si el análisis la marca

### Tags

El esquema sale de CONFIG → "Tags Gherkin". El de abajo aplica a todo rol que CONFIG no redefina. Si CONFIG le da a un rol otra forma (ej. trazabilidad a un requerimiento como `@req:<KEY>`, un tag de prioridad del equipo), escribe la forma de CONFIG; nunca omitas un rol que CONFIG marca obligatorio ni agregues uno que marca "no".

```gherkin
@<ID-issue> @<PREFIJO>-<NN> @<dominio>-<capacidad> @<tipo> @<scope> @<automatización>
```

- Tag de trazabilidad primero (`@<ID-issue>`, o la forma que le dé CONFIG; lo espera el import de Xray/Zephyr). Puede haber varios. Si CONFIG → Tracker → Destino de trazabilidad es un requerimiento, usa la key resuelta en el análisis; si el análisis la dejó como pregunta, detente.
- `@<PREFIJO>-<NN>`: ID estable del escenario. Un Outline comparte **un** ID.
  - Prefijo de 2–3 letras de la **historia** (no de la épica ni del plan), registrado en `.qa/<dominio>/INDEX.md` → "Identificadores de escenario". Si el prefijo es nuevo, agrégalo también a la fila del dominio en `.qa/INDEX.md`.
  - Número: el "Próximo NN" del índice. Regla de reutilización: CONFIG → "IDs de escenario".
- `@<dominio>-<capacidad>`: tag del plan.
- `@<tipo>`: `@smoke`, `@regression`, `@e2e`, `@api`, `@ui`.
- `@<scope>`: `@happy-path`, `@edge-case`, `@unhappy-path`.
- `@<automatización>`: **obligatorio**; define la carpeta raíz (Paso 7).

| Condición | Tag |
|---|---|
| Determinístico y los datos/entorno actuales alcanzan | `@auto-candidate` |
| Determinístico **si** se prepara el dato o el mock. Revisar viabilidad, no asumir manual | `@possible-auto` |
| Hardware, permisos nativos, cámara, GPS real, precondiciones no simulables | `@manual` |
| Un When o Then depende de una superficie de CONFIG → "Superficies que el framework no puede manejar" | `@manual` |
| Look & Feel | **no generar** |
| Sin framework resuelto para su scope | `@manual` |

### Vía

Además del tag, propone cómo se cubre cada escenario. El tag dice si **se puede** automatizar; la vía, qué se va a hacer. La confirma la persona en GATE_PLAN.

| Condición | Vía |
|---|---|
| `@auto-candidate` | `automatizar` |
| `@possible-auto` | `automatizar`, con el dato o mock que falta en "Notas para el implementador" |
| `@manual` y la superficie tiene driver verificado en `.qa/integrations/device.md` que lo alcanza | `manual-agente` |
| `@manual` sin driver, o en "Qué no alcanza el driver" | `manual-persona` |
| CONFIG → "Vía por defecto de lo automatizable" es otra, o la persona ya lo dijo | la que diga |

La vía va en la columna "Vía" del plan, nunca como tag. No cambies un tag porque cambió la vía: un `@auto-candidate` que hoy se ejecuta a mano sigue siendo automatizable.

Un escenario con vía manual se escribe con el mismo cuidado: `Then` observables en la pantalla y datos concretos, porque alguien lo va a seguir al pie de la letra.

### E2E dentro del mismo plan

Si flujos de varios issues ya cubiertos se encadenan dentro del plan, escribe un E2E explícito con `@e2e @cross-issue`, un `@<ID>` por issue y un comentario corto con la razón de la relación. Si depende de issues no analizados o no resueltos, no va acá: Paso 10.

---

## Paso 7 — Ruteo a `.feature`

Carpeta raíz: CONFIG → "Ruteo de `.feature`" (automatización × scope × nivel). Si CONFIG rutea por nivel, el nivel del escenario (su tag de tipo) también elige la raíz. Si falta la combinación, pregunta.

```
<carpeta-raíz>/<dominio>/<historia>.feature
```

- Dominio = el del análisis, no el ID ni el nombre del plan.
- Historia = nombre representativo de lo que cubre el archivo. Nunca `<dominio>.feature` si comprime toda el área.

Cómo elegir el archivo:

1. Lista los `.feature` de `<carpeta-raíz>/<dominio>/`.
2. Si el escenario **comparte issue** con los de un archivo (misma historia, o una que la amplía) → agrégalo ahí.
3. Si no → archivo nuevo con nombre de historia propio. No lo agregues al archivo de otra historia "porque es el mismo plan".
4. Un issue puede tener un `.feature` automatizable y otro manual (mismo nombre de historia en los dos árboles).
5. Si el framework **ejecuta** los `.feature` (Cucumber, Behave, pytest-bdd), un escenario con vía manual va a la raíz manual aunque su tag sea `@auto-candidate`: en la automatizable el runner lo daría por fallido. Se mueve cuando se automatiza.

Formato: Gherkin puro, sin markdown ni fences. Un escenario vive en un único archivo.

---

## Paso 8 — Plan (índice y trazabilidad)

Plan nuevo o expansión: `references/plan-template.md`. En una expansión, las filas nuevas van a las tablas del encabezado; al final solo se agrega la sección "Expansión" con el contexto.

---

## Paso 9 — Índices

1. **`.qa/<dominio>/INDEX.md`:**
   - "Capacidades": fila del plan (nueva o actualizada; columna "Actualizado" = solo la fecha).
   - "Identificadores de escenario": prefijo, historia, plan y **próximo NN** actualizado.
2. **`.qa/INDEX.md`:** solo si el dominio es nuevo o apareció un prefijo nuevo. Una línea por dominio.
3. **`.qa/<dominio>/CONTEXT.md`:** columna "Plan" de "Issues analizados" para los issues incorporados.

No agregues listas de issues ni notas a los índices: los issues se encuentran por tag (`grep`). Respeta los presupuestos de cada índice.

---

## Paso 10 — E2E de dominio

Solo cuando la persona lo pide ("genera el E2E de [dominio]", "¿ya se puede armar el flujo completo de X?"). Puede depender de issues todavía no resueltos.

1. Lee "Issues analizados" y "Relaciones" de `CONTEXT.md`.
2. Determina con la persona qué issues necesita el flujo y verifica su estado:
   - **Falta alguno** (no analizado, bloqueado, liviano sin alcance) → no generes el `.feature`. Crea o actualiza `.qa/<dominio>/<capacidad>-e2e.md` con estado `⏳ Bloqueado` y qué falta.
   - **Están todos** → genera.
3. Mismas reglas de tags (`@e2e @cross-issue`, un `@<ID>` por issue) y de ruteo, en un archivo separado `<carpeta-raíz>/<dominio>/<capacidad>-e2e.feature`. La carpeta raíz depende de cómo se ejercita el flujo (por UI o integración pura de API).
4. Si cruza dominios, evalúa extenderlo con `@integration`.
5. Actualiza `-e2e.md` y la sección "Escenarios E2E del dominio" de `CONTEXT.md`.

---

## Paso 11 — Cierre

- Si el equipo tiene un destino de documentación activo para los escenarios, deja en el handoff `Documentación ofrecible: <destino>` y la lista de IDs del issue. No escribas nada fuera del repo.
- Si corres como `qa-explorer`, tu salida es `handoff-plan.md`.

---

## Plan de ataque (solo a pedido)

Si la persona pide explícitamente un plan de ataque de una épica o un dominio, no sigas los pasos 2 a 11: sigue `references/attack-plan.md`. Nunca lo propongas por iniciativa propia como parte del pipeline.

---

## Reglas de calidad

- **Nunca genera código de automatización.** Solo `.feature` en Gherkin puro.
- **Un escenario vive en un único `.feature`.**
- **El plan es índice, no repositorio de Gherkin.**
- **El E2E de dominio nunca se fuerza.**
- **Gherkin describe comportamiento**, nunca selectores, endpoints internos ni funciones.
- **Escenarios, no casos de prueba.** Sin Look & Feel. Sin cartesianos.
- **IDs estables** según CONFIG; nunca renumerar un ID ya subido.
- **Escenarios independientes:** el Background resuelve precondiciones compartidas.
- **Un issue puede repartirse en dos planes** si toca dos dominios. Anótalo en el análisis.
- **El tag `@<dominio>-<capacidad>` corre la suite del plan** en cualquier runner.
- **Propón antes de crear** un plan cuando hay candidatos.
- **Carga solo lo que el paso pide.** Nunca leas todos los planes de un dominio para elegir uno: para eso está el índice.
