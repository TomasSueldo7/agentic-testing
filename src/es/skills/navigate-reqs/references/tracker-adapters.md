# Lectura por tracker

Lee `.qa/CONFIG.md` → Tracker. Si `Tipo` es `none`, no uses este archivo: el input es texto pegado o un archivo.

Esta skill **solo lee**. Escribir en un tracker (comentarios, subtareas, issues vinculados) es trabajo de `qa-document`, con OK de la persona.

Si existe `.qa/integrations/tracker.md`, léelo y gana sobre lo de abajo: tiene las tools exactas y los nombres de este equipo.

Los nombres de tool cambian según el MCP conectado. Usa las operaciones de abajo con las tools que tengas; si no tienes ninguna, pide el contenido.

## Resolución de ID

1. Si la persona pasa una URL, extrae el ID nativo.
2. Si pasa un número suelto y CONFIG tiene prefijo por defecto, antepónlo.
3. Si pasa un número suelto y no hay prefijo, pregunta.
4. Nunca asumas un proyecto vecino.

## Jira

- Sitio / cloudId: resolver una vez por sesión, no hardcodear. Si hay varios sitios, elegir el que tenga el proyecto de CONFIG.
- Issue: leer por key, con `summary`, `description`, `issuetype`, `parent`, `labels`, criterios de aceptación (pueden estar en un campo propio).
- Padre / épica: campo `parent` (jerarquía nueva) o un campo "Epic Link" (proyectos viejos: localizarlo una vez y no repetir la exploración).
- Links a la wiki: links remotos del padre.
- Si el campo de AC no aparece, pedir todos los campos una vez para encontrarlo.

## GitHub Issues

- Lectura: número + repo (de CONFIG o de la URL). Incluir comentarios si la descripción remite a ellos.
- Padre: "sub-issues" o checklist del issue padre, si el equipo los usa.

## Linear

- Lectura: identificador (`ENG-123`), con proyecto y ciclo si son relevantes.
- Padre: `parent` / proyecto.

## Azure DevOps

- Lectura: work item id, con `System.Description` y `Microsoft.VSTS.Common.AcceptanceCriteria`.
- Padre: link `Hierarchy-Reverse`.

## Si el acceso falla

No simules el ticket. Pide pegar título + descripción + AC. El análisis sigue con fuente `texto pegado` y se anota en el encabezado.
