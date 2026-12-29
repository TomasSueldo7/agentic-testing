# Destinos de documentación

Los nombres de tool cambian según el MCP, CLI o API conectados. Usa las operaciones, no nombres fijos. Si no hay acceso de escritura, el destino se convierte en `archivo`.

## Tracker (Jira, GitHub, Linear, Azure DevOps)

Si existe `.qa/integrations/tracker.md`, sigue su procedimiento: tools exactas, tipo de subtarea y nombres que usa el equipo.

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

## Test manager (cualquiera)

El cómo está en `.qa/integrations/test-manager.md`: tool, comando, endpoint o formato de archivo por capacidad, campos y estados. Acá, el qué. Si una capacidad figura como `no disponible`, usa su alternativa y dilo en el preview.

| Acción | Contenido |
|---|---|
| `caso de prueba` | Un caso por escenario (no por Example). Clave estable: el ID del escenario (`AB-01`). Vínculo al issue o requerimiento por el tag de trazabilidad (`@<ID-issue>` o la forma de CONFIG → Tags Gherkin). Pasos = Given/When/Then del `.feature` |
| `ejecución de prueba` | Una ejecución por corrida, con ambiente, versión, dispositivo y quién la hizo. Dentro, un resultado por caso: estado según la tabla "Estados", evidencia, y en las fallas esperado, observado y bug si hay |

Orden para reportar una ejecución:

1. Resolver el caso de cada ID: columna "Caso" del plan → búsqueda por ID de escenario → no existe.
2. Si faltan casos, el preview incluye crearlos como payloads aparte. La persona puede aprobar la ejecución sin ellos: esos IDs quedan solo en el informe.
3. Abrir la ejecución nueva, o usar la que indicó el equipo (ciclo, run, plan, versión).
4. Reportar un resultado por caso y adjuntar la evidencia.

- **La primera publicación en una herramienta recién conectada es de un solo caso.** Lo es si ningún plan tiene un valor en la columna "Caso". El preview trae todo, pero pide OK solo para el payload 1: se escribe, la persona mira cómo quedó en la herramienta y recién ahí se ofrece el resto. Si la persona prefiere publicar todo junto, lo decide ella.
- **Muchos casos:** el preview muestra la tabla completa de IDs y estados, y un payload entero de ejemplo.
- **Si algo falla a mitad de camino:** detente y devuelve qué quedó escrito y qué no. No reintentes a ciegas: puede duplicar.
- **Sin escritura o nivel `importación`:** genera el archivo con las columnas del perfil. Sin perfil, CSV con ID, título, precondición, pasos, resultado esperado, issue y, si es una ejecución, resultado, ambiente, versión, fecha y evidencia. Muchas herramientas también importan `.feature` o JUnit XML: úsalo si el perfil lo dice.
- Al subir escenarios, avisa que esos IDs pasan a "subidos" (no se reutilizan).

## Wiki (Confluence, Notion)

| Acción | Contenido |
|---|---|
| `página` | Resultado de regresión, resumen de cobertura de un dominio |

Una página por corrida o por dominio, con título estable para poder actualizarla. Lo técnico en una sección separada de lo de negocio.

## Archivo (`archivo:<ruta>`)

Export local para carga manual o para adjuntar: `.qa/.tmp/<ID>/export/` (gitignored) salvo que el equipo declare otra ruta. Formatos: markdown, CSV, `.feature`, HTML.
