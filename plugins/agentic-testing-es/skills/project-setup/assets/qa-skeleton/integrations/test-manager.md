# Integración — test manager

> Cómo se publican casos y ejecuciones en la herramienta de **este** equipo, sea cual sea. Lo lee `qa-documenter`.
> Si falta o dice `ninguno`, las ejecuciones quedan en `.qa/<dominio>/executions/`.

| Campo | Valor | Decisión |
|---|---|---|
| Herramienta | none | |
| Proyecto / espacio | — | |
| Acceso | — (`mcp:<server>` / `cli:<comando>` / `api:<URL base>` / `archivo`) | |
| Credenciales | — (nombre de la variable o archivo local; nunca el valor) | |
| Nivel | ninguno (`completo` / `solo-casos` / `solo-lectura` / `importación` / `ninguno`) | |
| Verificado | — (fecha y operación de lectura usada) | |
| ¿Se cargan también los escenarios automatizados? | TODO | |

## Capacidades

| Capacidad | Cómo se hace acá (tool, comando, endpoint o archivo) | Campos obligatorios | Si no está disponible |
|---|---|---|---|
| Buscar un caso por ID de escenario | TODO | | Usar la columna "Caso" del plan; si está vacía, preguntar |
| Crear un caso | TODO | | Exportar a archivo |
| Actualizar un caso | TODO | | Exportar y avisar qué cambió |
| Vincular el caso con el issue o requerimiento | TODO | | Poner la key en la descripción del caso |
| Abrir una ejecución (ciclo, run, plan) | TODO | | Exportar a archivo |
| Reportar el resultado de un caso | TODO | | Exportar a archivo |
| Adjuntar evidencia a un resultado | TODO | | Citar la ruta o el link en el comentario |

## Cómo se arma un caso

| Dato del escenario | Campo en la herramienta |
|---|---|
| ID de escenario (`AB-01`) | TODO (tiene que poder buscarse) |
| Título | TODO |
| Given / When / Then | TODO |
| Issue o requerimiento | TODO |
| Carpeta o suite | TODO |
| Vía (automatizado / manual) | TODO |

## Estados

| Pipeline | Herramienta |
|---|---|
| `pasa` | TODO |
| `falla` | TODO |
| `bloqueado` | TODO |
| `no-ejecutado` | TODO |

## Formato de importación (solo si el acceso es `archivo`)

TODO: columnas exactas, tomadas de una exportación o plantilla real de la herramienta.
