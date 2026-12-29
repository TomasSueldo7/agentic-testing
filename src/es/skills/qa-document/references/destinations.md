# Destinos de documentación

Los nombres de tool cambian según el MCP, CLI o API conectados. Usa las operaciones, no nombres fijos. Si no hay acceso de escritura, el destino se convierte en `archivo`.

## Tracker (Jira, GitHub, Linear, Azure DevOps)

| Acción | Cuándo conviene | Notas |
|---|---|---|
| `comentario` | Dejar constancia en el issue sin crear estructura | La opción menos invasiva. Encabezar con un título fijo para poder actualizarlo ("QA — Análisis", "QA — Escenarios") |
| `subtarea:<nombre>` | El equipo trabaja con subtareas de QA | Usar el **nombre que el equipo ya usa**. Antes de crear, buscar si ya existe una subtarea de QA (aunque tenga otro nombre, ej. "QA - Validar") y preguntar si se usa esa |
| `issue vinculado` | La validación vive en un issue separado del de desarrollo | Buscar el issue de validación por el tipo de link que use el equipo |
| `campo:<nombre>` | El equipo tiene un campo propio (ej. "Casos de prueba") | Actualizar solo ese campo |
| `bug` | Un grupo `defecto-sistema` confirmado | Uno por causa. Título con la capa y el síntoma; secciones: dónde (endpoint o pantalla), cómo reproducir, observado, esperado, impacto en la suite ("el test queda rojo, sin relajar la aserción"). Reproducir antes de escribir. Sin asignar, salvo que el equipo diga otra cosa |

Detalles por tracker:

- **Jira:** resolver el sitio / cloudId una vez por sesión. Tipo de subtarea: resolverlo con la metadata del proyecto (el nombre varía: `Subtask`, `Sub-task`, `Subtarea`). Contenido en markdown si el MCP lo soporta.
- **GitHub:** comentarios o sub-issues. No abras PRs.
- **Linear:** comentario o sub-issue.
- **Azure DevOps:** comentario o work item hijo.

## Test manager (Xray, Zephyr, TestRail)

| Acción | Contenido |
|---|---|
| `caso de prueba` | Un caso por escenario (no por Example). Clave estable: el ID del escenario (`AB-01`). Vínculo al issue o requerimiento por el tag de trazabilidad (`@<ID-issue>` o la forma de CONFIG → Tags Gherkin). Pasos = Given/When/Then del `.feature` |
| `ejecución de prueba` | Resultado de una corrida: un registro por caso con estado y evidencia (extracto del error, link al reporte) |

- **Xray:** suele importar `.feature` directamente (los tags de issue van primero por eso). Si hay API o CLI, importa; si no, genera el `.feature` o el zip para carga manual.
- **Zephyr / TestRail:** si no hay integración, exporta CSV con columnas ID, título, precondición, pasos, resultado esperado, issue.
- Al subir escenarios, avisa que esos IDs pasan a "subidos" (no se reutilizan).

## Wiki (Confluence, Notion)

| Acción | Contenido |
|---|---|
| `página` | Resultado de regresión, resumen de cobertura de un dominio |

Una página por corrida o por dominio, con título estable para poder actualizarla. Lo técnico en una sección separada de lo de negocio.

## Archivo (`archivo:<ruta>`)

Export local para carga manual o para adjuntar: `.qa/.tmp/<ID>/export/` (gitignored) salvo que el equipo declare otra ruta. Formatos: markdown, CSV, `.feature`, HTML.
