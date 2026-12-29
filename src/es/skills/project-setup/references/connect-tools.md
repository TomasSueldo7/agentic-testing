# Conectar herramientas: dispositivos y test manager

Cómo dejar conectada la herramienta que use el equipo, **sea cual sea**. El pipeline no conoce marcas: pide capacidades, y el perfil de `.qa/integrations/` dice cómo se hace cada una acá.

| Perfil | Lo usa | Se genera |
|---|---|---|
| `.qa/integrations/device.md` | qa-tester; explorer, implementor y diagnostic si miran la app | Bloque 6 del setup |
| `.qa/integrations/test-manager.md` | qa-documenter | Bloque 8 del setup |

**Cuándo:** en el setup, o la primera vez que una fase lo necesita y el perfil falta o dice `sin conectar`. En ese caso el coordinador lo ofrece en el gate; si la persona dice que no, se sigue sin esa herramienta.

---

## Procedimiento común

1. **Preguntar qué usa el equipo.** Lo detectado en el Paso 1e es una propuesta, no la respuesta.
2. **Encontrar la vía de acceso**, en este orden. Quédate con la primera que cubra lo obligatorio; se pueden combinar.
   1. Un server MCP ya conectado en la sesión.
   2. Un server MCP oficial de la herramienta, si el equipo quiere instalarlo.
   3. Una CLI instalada.
   4. Una API HTTP con su documentación (la pasa la persona o se lee del sitio oficial).
   5. Importar un archivo a mano.
3. **Leer lo que ofrece de verdad:** la lista de tools y su esquema, el `--help` o la documentación. No completes una capacidad de memoria ni por la marca: los nombres y campos cambian entre versiones y planes.
4. **Completar la tabla de capacidades** con el nombre exacto de la tool, el comando o el endpoint. Lo que no exista va como `no disponible` y se aplica su alternativa.
5. **Verificar** (abajo). Sin verificación el perfil queda `sin conectar`.
6. **Registrar la decisión** en DECISIONS.md, con responsable, y citarla en CONFIG.

Reglas:

- Instalar un server, una CLI o tocar la configuración de MCP pide OK: muestra el comando o el diff antes.
- Registra el server en el **proyecto** (`.mcp.json` en Claude Code, `.cursor/mcp.json` en Cursor), así lo recibe todo el equipo. Solo los de las superficies que se usan.
- Un server recién agregado no aparece hasta reiniciar la sesión y aprobarlo. Dilo, y retoma con "continúa el setup desde el paso N".
- Credenciales: en el perfil va el **nombre** de la variable de entorno o la ruta de un archivo ignorado por git. Nunca el valor. No pidas que la peguen en el chat.

---

## Dispositivos

Una superficie necesita: abrir la app, leer la pantalla, actuar, esperar una condición, **capturar a un archivo** y volver a un estado limpio.

Puntos de partida conocidos. Son ejemplos: cualquier otro sirve si cubre las capacidades.

| Superficie | Opciones habituales | A tener en cuenta |
|---|---|---|
| Web | Playwright MCP (`npx @playwright/mcp@latest`), Chrome DevTools MCP | Playwright MCP guarda la captura si se le pasa `filename`. `--isolated` arranca sin sesión previa |
| Mobile | Maestro MCP (`maestro mcp`), Appium MCP (`npx appium-mcp@latest`), Mobile MCP (`npx @mobilenext/mobile-mcp@latest`) | La captura de Maestro MCP vuelve en el chat y **no queda en disco**: usa `takeScreenshot` en un flow o el comando del sistema (`adb exec-out screencap -p > archivo.png`, `xcrun simctl io booted screenshot archivo.png`). Si dos sesiones arrancan en el mismo instante, una puede quedar sin Maestro (choque de puerto): se reconecta con `/mcp` o reiniciando la sesión |
| Escritorio | Playwright MCP por CDP si la app es Electron o WebView2; un MCP de control de escritorio | Lo que se dibuja en un canvas no aparece en el árbol: anótalo en "Qué no alcanza el driver" |
| API | Cliente HTTP del entorno (`curl`) | No hace falta un MCP. La evidencia es request y response sin tokens |

Con más de un dispositivo conectado, pregunta cuál se usa y anota su identificador. No elijas un equipo físico por tu cuenta: puede ser el teléfono de alguien.

**Verificación:** abrir la app en un ambiente permitido, leer un texto de la primera pantalla, guardar una captura y comprobar que el archivo existe y no está vacío. Solo entonces `verificado <fecha>`.

### Repetir un recorrido sin el agente

Opcional. Completa esa fila de `device.md` con el formato del archivo y el comando que corre un guion o la carpeta entera y deja las capturas donde se le diga.

| Superficie | Puntos de partida | A tener en cuenta |
|---|---|---|
| Web | Un spec de Playwright, con `npx playwright test` | Necesita `@playwright/test` en el repo: el MCP solo no alcanza. Playwright MCP devuelve el código de cada acción que hace, y sirve de borrador. Si la configuración del repo no mira `.qa/`, usa una propia para los guiones |
| Mobile | Un flow de Maestro, con `maestro test` | Mismo binario que el MCP. Con Appium hace falta un cliente en el repo |
| API | Un script con `curl` o el cliente HTTP que ya use el repo | Que corte si el status o el cuerpo no son los esperados |

Usa primero el framework que el repo ya tiene. Instalar algo solo para esto pide OK. Si no hay forma, la fila va como `no disponible` y no se ofrecen guiones.

**Verificación:** correr un guion mínimo (abrir la app, comprobar un texto, capturar) y ver el verde, la captura en disco y un rojo al cambiar el texto esperado. El comando pide permiso la primera vez: ofrece permitirlo.

---

## Test manager

Nivel de integración, según lo que se pueda hacer. El pipeline funciona en todos:

| Nivel | Qué cubre | Qué hace `qa-document` |
|---|---|---|
| `completo` | Crear casos y reportar ejecuciones | Publica las dos cosas |
| `solo-casos` | Crear casos | Publica casos; la ejecución se exporta |
| `solo-lectura` | Buscar | Vincula con casos existentes; el resto se exporta |
| `importación` | Aceptar un archivo | Genera el archivo en el formato de la herramienta y la persona lo sube |
| `ninguno` | — | Queda el informe versionado en `.qa/<dominio>/executions/` |

Qué preguntar al equipo, además de la vía de acceso:

- ¿Dónde se guarda el ID del escenario (`AB-01`) para poder **buscarlo** después? Sin eso, cada publicación duplica casos.
- ¿Cómo agrupa las ejecuciones (ciclo, run, plan, versión)? ¿Se crea una nueva por corrida o se usa una abierta?
- ¿Qué estados tiene y a cuál va cada resultado del pipeline?
- ¿Los escenarios automatizados también se cargan como casos?
- ¿Se adjunta la evidencia o alcanza con el informe?

Para `importación`, consigue una exportación real o la plantilla de la herramienta y copia sus columnas. No inventes el formato.

**Verificación:** una operación de **lectura** (buscar un caso o listar el proyecto) con la vía elegida. No crees un caso de prueba para verificar: la primera escritura es la primera publicación que apruebe la persona, de un solo caso.

Con nivel `importación` no hay nada que leer: el perfil queda `sin conectar: falta la primera importación`. `qa-documenter` genera un archivo de prueba con un solo caso, la persona lo importa y dice cómo quedó. Con eso pasa a `verificado <fecha>`. Pregunta entonces si volver a importar un ID lo actualiza o lo duplica, y anótalo.
