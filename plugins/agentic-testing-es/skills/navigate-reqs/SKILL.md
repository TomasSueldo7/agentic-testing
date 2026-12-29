---
name: navigate-reqs
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
description: >
  Activar siempre que el input sea un issue, ticket, historia de usuario, PRD,
  diseño o cualquier descripción de funcionalidad que requiera análisis antes
  de generar tests. Triggers: URLs de un tracker, texto de ticket pegado, "analiza
  este issue", "qué hay que testear en", "revisa este ticket", "hay que cubrir
  esta feature", un ID como "PROJ-123" o "GH-142". Produce
  `.qa/.tmp/<ID>/analysis.md` y actualiza el contexto del dominio. No genera
  Gherkin ni código. Correr antes de test-planning.
---

# navigate-reqs

Transforma un requerimiento en `.qa/.tmp/<ID>/analysis.md` para que `test-planning` lo consuma.

Lee `.qa/INDEX.md` y `.qa/CONFIG.md` primero. Si CONFIG no existe o tiene `TODO` en idioma o tracker, detente y pregunta.

Artefactos de una corrida exitosa:

1. `.qa/.tmp/<ID>/analysis.md` — snapshot del issue al momento del análisis. **Temporal y gitignored**: el ticket puede cambiar mañana.
2. `.qa/<dominio>/CONTEXT.md` y `.qa/<dominio>/INDEX.md` — contexto acumulado e índice del dominio (versionados).

Documentar el análisis fuera del repo **no es parte de esta skill**: si el equipo lo decidió, el coordinador lo ofrece al cerrar el gate y lo hace `qa-document`.

**Gate de calidad obligatorio:** si el issue tiene gaps críticos, solo se produce `gaps.md`. Nunca un análisis parcial que el planificador pueda consumir por error.

Plantillas de `analysis.md` y `gaps.md`: `references/templates.md` (cárgala recién al escribir).

---

## Paso 1 — Leer la fuente

| Input | Acción |
|---|---|
| ID o URL del tracker | Resolver el ID (`references/tracker-adapters.md`) y leerlo con el acceso de CONFIG → Tracker |
| Texto pegado | Procesar inline |
| PRD largo (> ~500 palabras) | Leer `references/prd-extraction.md` antes de seguir |
| Wiki (si CONFIG la declara) | Por épica o padre, nunca por el issue puntual. Paso 1b |
| Diseño (si CONFIG lo declara) | Paso 1c |
| Archivo local | Leerlo |

Si la fuente no es accesible, pide el contenido. No inventes el cuerpo del ticket.

### Paso 1b — Wiki del dominio

Solo si CONFIG → Fuentes declara una wiki en uso. Procedimiento en `references/sources.md`:

1. Resolver la épica / padre.
2. Reusar las páginas ya registradas en `.qa/<dominio>/INDEX.md` → "Documentación de referencia".
3. Si no hay, buscar por links del padre y después por key + título. Resultados ambiguos → listar y preguntar.
4. Marcar lo extraído como `[prd]` y registrar las páginas en el índice del dominio (Paso 9).

### Paso 1c — Diseño

Según CONFIG → Fuentes → Diseño (`references/sources.md`):

- **Con MCP activo:** leer los frames del link (captura + metadatos). Marcar `[diseño]`.
- **Con capturas:** pedir las capturas de los frames relevantes, leerlas, marcar `[diseño-captura]`.
- **No declarado:** no buscar diseño.

En todos los casos: si no hay diseño, anotarlo en Ambigüedades. No bloquear solo por esto, salvo que el alcance sea imposible de determinar sin él.

### Paso 1d — Issues partidos por capa

Solo si CONFIG define tags de capa en el título. Detalle: `references/split-issues.md`.

- Tag con alcance en este repo → scope literal en Metadata (no `[inferido]`).
- Tag con alcance fuera de este repo → detente y pregunta: análisis `completo` o `liviano`. Sin default.

### Paso 1e — App actual (opcional)

Solo si `.qa/integrations/device.md` tiene un driver verificado **y** el issue modifica una pantalla que ya existe. Abre esa pantalla y anota cómo se comporta hoy: estados, textos, validaciones. Marca `[app]`.

Lo que se ve es el comportamiento **actual**, no el requerido: sirve para la regresión y para detectar ambigüedades, nunca para inventar un criterio de aceptación. Si la app contradice el issue, es una pregunta para la persona. No recorras más pantallas que las del issue.

---

## Paso 2 — Nombre del artefacto

```
1. ID nativo del tracker       → tal cual (PROJ-123)
2. Número suelto + prefijo     → PROJ-123 (CONFIG → Prefijo por defecto)
3. Issue de GitHub             → GH-142
4. Sin tracker                 → slug kebab del título, máximo 5 palabras
```

Archivo: `.qa/.tmp/<ID>/analysis.md`. Re-analizar sobrescribe.

---

## Paso 3 — Extraer campos

Obligatorios (si falta alguno → gate):

- Título
- Tipo: `bug | feature | mejora | refactor | spike` (`references/issue-patterns.md`)
- Descripción funcional
- Scope: `UI | API | ambos | desconocido` (o el fijado por el tag de capa)
- Al menos un criterio de aceptación, explícito o inferible

Opcionales: padre / épica, rol, precondiciones, datos mencionados, edge cases, links a diseño o docs, prioridad, labels.

**Destino de trazabilidad.** Si CONFIG → Tracker → Destino de trazabilidad no es `issue`, resuélvelo como indica CONFIG (padre, tipo de link) y escribe su key y título en el encabezado del análisis. Si no se encuentra, es una pregunta para la persona en el handoff: nunca inventes una key ni vuelvas al issue mismo.

---

## Paso 4 — Gate de calidad

Excepción: `spike` no testeable o issue fuera del repo en modo liviano → no aplicar el gate. Documentar lo que se sabe y saltar a Metadata + Notas para test-planning.

| Gap que bloquea | Ejemplo |
|---|---|
| No se entiende qué hace el sistema | "Mejorar la experiencia" sin detalle |
| Scope completamente desconocido | ¿UI, API, ambos? |
| Ningún AC inferible | Solo contexto de negocio |
| Varias features sin separar | Imposible priorizar cobertura |
| Dependencia técnica inexistente | Un endpoint que todavía no existe |

- **Gap crítico** → crear `.qa/.tmp/<ID>/gaps.md`, notificar `⛔ Issue bloqueado — ver .qa/.tmp/<ID>/gaps.md` y detenerse.
- **Gaps menores** → seguir y marcar `[inferido]` o `[asumir — confirmar]`.

---

## Paso 5 — Expandir con inferidos

- **Fuente A — dominio.** Por flujo: límites y vacíos, concurrencia y estado (atrás, recarga, sesión vencida), permisos y roles, red (fallas a mitad de flujo, timeouts), caracteres y encoding. Marca `[inferido-dominio]`.
- **Fuente B — prompt de la persona.** Restricciones de negocio, contexto técnico, fallas previas. Marca `[inferido-prompt]`.

Un inferido nunca se convierte en hecho del issue.

---

## Paso 6 — Flujos

- Happy path: uno por flujo principal independiente.
- Unhappy: literales del issue + inferidos del Paso 5.
- Regresión: qué se puede romper si el issue modifica algo existente.

---

## Paso 7 — Datos de prueba

Específicos: no "un usuario válido", sí "usuario con rol `editor` y al menos un borrador". Si no están: `[pendiente — definir]`.

---

## Paso 8 — Dominio funcional

Área de negocio, no técnica (`checkout`, no `api-orders`).

1. Mira la tabla de Dominios de `.qa/INDEX.md`. Si hace falta, `grep -rln "<ID>\|<palabras del título>" .qa/*/CONTEXT.md`.
2. Si ningún dominio aplica, propone uno en kebab-case de 1–2 palabras. Si hay varios candidatos parecidos, pregunta: no crees un dominio nuevo en silencio.
3. Carga `.qa/<dominio>/INDEX.md` y `.qa/<dominio>/CONTEXT.md` antes de escribir el análisis. No cargues planes ni features: no los necesitas para analizar.

---

## Paso 9 — Actualizar el dominio

**Dominio nuevo:** crea `.qa/<dominio>/INDEX.md` y `.qa/<dominio>/CONTEXT.md` desde las plantillas `project-setup/assets/qa-skeleton/domain/` y agrega la fila del dominio en `.qa/INDEX.md` (una línea).

**Siempre:**

- `CONTEXT.md` → fila en "Issues analizados". Si el issue agrega un flujo E2E, un cruce con otro dominio, fixtures o cambia el flujo principal, actualiza esa sección.
- `INDEX.md` del dominio → "Documentación de referencia" con las páginas o frames nuevos, por épica, sin duplicar.
- Respeta los presupuestos (CONTEXT ≤ 300 líneas, índice de dominio ≤ 150). Si te pasas, compacta: lo que ya no es vigente va a `HISTORY.md` con fecha y motivo, y en CONTEXT queda una línea con el puntero. Nunca borres sin mover.

---

## Paso 10 — Cierre

1. Escribe `analysis.md` con la plantilla.
2. Si el equipo tiene un destino de documentación activo para el análisis, deja en el handoff la línea `Documentación ofrecible: <destino>`. No escribas nada fuera del repo.
3. Si corres como `qa-explorer`, tu salida es el handoff (`handoff-analysis.md`).

---

## Reglas de calidad

- **El dominio es el contexto principal.** Cárgalo antes de analizar; no cargues nada más de `.qa/`.
- **La wiki se busca por épica**, nunca por el issue puntual.
- **Literal sobre general:** "el botón de guardar no funciona en Safari" no se generaliza a "incompatibilidad de navegador".
- **Separar saber de asumir:** cada inferido lleva su marca de origen.
- **Análisis temporal, dominio persistente.**
- **Bloquear antes de generar basura.**
- **Nunca escribas en un tracker ni en una wiki** desde esta skill.

---

## Referencias

- Resolución de IDs y lectura por tracker → `references/tracker-adapters.md`
- Wiki y diseño → `references/sources.md`
- Issues partidos por capa → `references/split-issues.md`
- Tipos de issue → `references/issue-patterns.md`
- PRDs largos → `references/prd-extraction.md`
- Plantillas de `analysis.md` y `gaps.md` → `references/templates.md`
