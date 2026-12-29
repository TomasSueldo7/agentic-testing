# Actualizar el paquete, o pasar de copia a plugin

Para un repo que **ya usa** el flujo. Se cambian las piezas genéricas; lo del proyecto se conserva. No es un setup nuevo: no repitas la entrevista ni regeneres `.qa/`.

Avisa el cambio en una línea antes de empezar: versión del repo → `{{VERSION}}`, y la instalación (`copia` → `copia`, `copia` → `plugin`, `plugin` → `plugin`).

## 1. Inventario

No escribe nada. Termina en una tabla que la persona aprueba.

1. **Git:** rama actual y cambios sin commitear. Si los hay en `<ai-dir>`, `.qa/` o `CLAUDE.md`, detente y avisa. Propón una rama nueva.
2. **Versión del repo:** CONFIG → "Versión del paquete". Si no está, es anterior a 3.0.0.
3. **Clasifica cada archivo** de `<ai-dir>/agents/` y `<ai-dir>/skills/`:

| Clase | Cómo se reconoce | Qué se hace |
|---|---|---|
| Genérico intacto | Es del paquete y `git log` muestra solo el commit que lo instaló o actualizó | Se reemplaza (copia) o se quita del repo (plugin) |
| Genérico con cosas del proyecto | Es del paquete y tiene commits propios, o nombra el producto, sus tickets, rutas o personas | Primero se rescata lo del proyecto (paso 2) |
| Propio | No es del paquete | Se conserva. Solo se corrigen referencias a archivos que cambiaron, mostrándolas |

Son del paquete los agentes `qa-explorer`, `qa-implementor`, `qa-reviewer`, `qa-tester`, `qa-diagnostic`, `qa-documenter` y las skills `qa-orchestrate`, `project-setup`, `navigate-reqs`, `test-planning`, `test-codegen`, `test-review`, `manual-execution`, `test-diagnose`, `qa-document`, con todo lo que tengan adentro.

Que un archivo genérico difiera de la versión nueva no prueba que el equipo lo tocó: puede ser solo una versión anterior. Decide con `git log` y con el contenido. Si no alcanza, pregunta.

4. **Si pasa a `plugin`, mira cómo lo recibe el equipo:** al quitar las copias, quien no tenga el plugin se queda sin el flujo. Tiene que estar declarado en `.claude/settings.json` con un origen al que todos lleguen, no una carpeta de una máquina. Si no lo está, dilo antes de pedir el OK.

## 2. Rescatar lo del proyecto

Lo que el equipo escribió dentro de un archivo genérico se muda a su lugar. Muestra de dónde sale y a dónde va cada cosa.

| Qué es | A dónde va |
|---|---|
| Campos, subtareas, consultas y reglas del tracker o la wiki | `.qa/integrations/tracker.md` |
| Rutas, comandos, ambientes, prefijos, ruteo de `.feature` | `.qa/CONFIG.md` |
| Naming, selectores, esperas, datos, comentarios | `.qa/conventions/` |
| Cómo se maneja la app o el emulador | `.qa/integrations/device.md` |
| Reglas de comportamiento en `CLAUDE.md` o en la regla de Cursor | Quedan ahí, fuera de los marcadores |
| Tools agregadas a un agente | La línea `tools:` del agente nuevo |
| Un flujo entero propio | Una skill propia, con otro nombre |

Si algo del proyecto contradice al paquete nuevo, no elijas: muestra las dos versiones y pregunta.

## 3. Aplicar

Con el inventario aprobado:

1. **Agentes y skills**
   - A `copia`: reemplaza las carpetas genéricas enteras (así se van los archivos que ya no existen) y vuelve a poner las tools de cada agente según el Paso 3b.
   - A `plugin`: quita del repo las skills y agentes genéricos, y crea solo los "Agentes propios del repo" del Paso 3b. Antes de borrar, comprueba que estén versionados en git. Lo que no lo esté va a `.qa/.tmp/setup/backup/`.
2. **Reglas:** reemplaza lo que está entre los marcadores `agentic-testing:start` y `agentic-testing:end` por `assets/rules.md`. Si no hay marcadores, separa lo propio del equipo de lo que era del paquete y deja lo propio afuera.
3. **`.qa/`:** agrega lo que pide la tabla "Qué cambia por versión". No toques planes, `.feature`, código, `CONTEXT.md` ni entradas viejas de `DECISIONS.md`.
4. **CONFIG:** actualiza "Versión del paquete". Una sección nueva entra con lo que ya se sabe del repo y el resto en `TODO`. Respeta las 250 líneas.
5. **DECISIONS:** una entrada con quien decidió, qué se reemplazó y a dónde se mudó lo rescatado.

No hagas commit ni push: es decisión de la persona.

## 4. Validar

- Los chequeos del Paso 4a.
- Ninguna referencia a archivos que ya no existen: `grep` de los nombres quitados en `<ai-dir>`, `.qa/`, `CLAUDE.md` y scripts.
- `git status`: no cambió nada fuera de `<ai-dir>`, `.qa/`, las reglas y la configuración de MCP.
- Las skills propias siguen en su lugar.

Resumen para la persona:

```
Paquete actualizado: <versión anterior> → {{VERSION}} (<instalación>)
Reemplazado o quitado: …
Rescatado: <qué> → <dónde>
Conservado sin cambios: <skills propias, planes, .feature, código>
Nuevo para el equipo: …
Queda en TODO o sin verificar: …
Reinicia la sesión para cargar agentes, skills y servers MCP.
```

## Qué cambia por versión

| Desde | Qué agregar al proyecto |
|---|---|
| Anterior a 3.0.0 | CONFIG: "Versión del paquete", "Ejecución manual y dispositivos" y "Test manager" (secciones del esqueleto). `.qa/integrations/device.md` si el equipo quiere ejecución manual por el agente (`connect-tools.md`). INDEX: las tareas de ejecución manual y documentación del esqueleto |
| CONFIG con "Ejecución manual y dispositivos" pero sin "Guiones de repetición" | Esa fila en CONFIG y "Repetir un recorrido sin el agente" en cada superficie de `device.md` (`connect-tools.md`). INDEX: la consulta de `replays/` |
| Anterior a 3.0.0, planes | Nada a mano: las columnas "Vía" y "Caso" se agregan la próxima vez que se expanda cada plan |
| Layout viejo (`.qa/domains/`, `PLANS-INDEX.md`) | La migración del Paso 3d, dominio por dominio |
