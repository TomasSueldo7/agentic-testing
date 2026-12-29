---
name: qa-document
description: Documenta artefactos de QA fuera del repo (análisis, escenarios, resultados de corrida, bugs) en el destino que el equipo eligió — tracker, test manager como Xray, Zephyr o TestRail, wiki, o archivo exportable. Activar con "documenta esto en Jira", "sube los escenarios a Xray", "publica el resultado de la regresión", "crea el bug", o cuando qa-documenter recibe un despacho. Siempre en dos tiempos — preview del payload y, con OK explícito, escritura. Es opcional en el flujo.
---

# qa-document

Documentar fuera del repo es **opcional** y lo decide el equipo. Esta skill no decide qué se documenta: ejecuta lo que CONFIG → "Documentación externa" declara o lo que la persona pide en el momento, siempre con su OK.

Lee `.qa/CONFIG.md` → "Documentación externa" y → "Tracker". Carga solo el artefacto a documentar.

## Dos tiempos, siempre

| Tiempo | Despacho | Qué hace | Escribe afuera |
|---|---|---|---|
| Preview | `document-preview` | Arma el payload exacto por destino y lo deja en el handoff | No |
| Ejecución | `document-run` | Escribe **solo** lo aprobado, igual al preview | Sí |

Nunca ejecutes con un payload distinto del aprobado. Si algo cambió entre el preview y la ejecución (el issue ya tiene esa subtarea, el caso ya existe), detente y vuelve a preview.

## Paso 1 — Resolver qué y dónde

1. **Qué:** análisis (`analysis.md`), escenarios (filas de Trazabilidad con `@<ID>` + rutas de `.feature`), resultado de corrida (sección `## Grupos` de `handoff-diagnose.md` + totales), bug (un grupo `defecto-sistema`).
2. **Dónde y cómo:** la fila de CONFIG que corresponde, o lo que la persona pidió. Si no hay fila y la persona no dijo destino, pregunta. No propongas un destino por tu cuenta.
3. **Acceso:** el que CONFIG declare (MCP, CLI, API). Si no hay acceso de escritura, el destino pasa a `archivo` (export para carga manual) y se avisa.

Procedimiento por destino: `references/destinations.md`.

## Paso 2 — Preview

Lectura, sin pedir permiso: busca si ya existe lo que vas a crear (comentario previo, subtarea con ese nombre, caso de prueba con ese ID, página con ese título). Si existe, la acción es **actualizar**, no crear.

Arma el handoff `handoff-document.md`:

```markdown
# Handoff — Documenter — document — <ID>

**Estado:** preview
**Fuente:** <artefacto(s)>

| # | Destino | Acción | Dónde | Crear / actualizar | Asignado a |
|---|---|---|---|---|---|
| 1 | jira | comentario | PROJ-123 | crear | — |

## Payload 1
<contenido exacto, o resumen + ruta del archivo completo en .qa/.tmp/<ID>/export/>

## Riesgos
- <ej. el issue ya tiene una subtarea "QA - Validar" creada por el equipo; ¿se usa esa?>

## Preguntas para la persona
- [ ] ¿Escribo los payloads 1..N? (puede aprobar por número)
```

## Paso 3 — Ejecución (solo con OK)

1. Ejecuta cada payload aprobado, en orden.
2. Si uno falla, detente: no sigas con los demás sin informar.
3. Identidad: si el destino asigna o firma, usa a la persona de la sesión (resuelta con el tracker o confirmada por el coordinador), nunca un usuario fijo.
4. Devuelve keys y links de lo creado o actualizado.

## Paso 4 — Registro

- En `.qa/<dominio>/CONTEXT.md` → "Issues analizados", columna "Documentado en": destino + key.
- Si se subieron escenarios a un test manager y CONFIG → "IDs de escenario" define que eso cuenta como "subido", anota en `.qa/<dominio>/INDEX.md` que esos IDs ya no se reutilizan.

## Reglas

- Opcional siempre. Si la persona dice que no, no se insiste.
- Un OK vale para el payload que se mostró, no para "documentar en general".
- Nunca documentes un análisis bloqueado (`gaps.md`) ni un plan sin escenarios del issue.
- Nunca borres ni sobrescribas contenido escrito por personas en el destino: agrega o actualiza solo lo que esta skill creó antes.
- Nada de secretos, credenciales ni datos personales en el payload.
