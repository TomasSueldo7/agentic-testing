# Guía de adopción

Cómo llevar este paquete a un repo.

## 1. Instalar

Hay dos formas. Traen lo mismo; elige una por repo.

| | Plugin | Copia |
|---|---|---|
| Qué queda en tu repo | `.qa/`, las reglas y, si hace falta, uno o dos agentes | Todo |
| Actualizar | Un comando, y "actualiza el paquete de testing" | Descargar el zip y pegarle un pedido al agente |
| Conviene si | Lo usan varios proyectos, o quieres recibir versiones nuevas | No pueden instalar plugins, o quieren ver y versionar todo en el repo |

`{{ORIGIN}}` es el repo del paquete en GitHub. Si tu equipo lo tiene en otro servidor de git, usa la URL completa. Hay un plugin por idioma: `agentic-testing-es` y `agentic-testing-en`. Instala solo uno.

Es gratis, también para el trabajo. Configurarlo para tu proyecto es libre; modificar los archivos del paquete necesita la aprobación del autor (archivo `LICENSE`).

### Plugin en Claude Code

En la raíz del repo de tests:

```
claude plugin marketplace add {{ORIGIN}} --scope project
claude plugin install agentic-testing-es@agentic-testing --scope project
```

`--scope project` lo deja declarado en `.claude/settings.json`: así queda activo solo en este repo y el equipo ve que el proyecto lo usa. Cada persona corre los dos comandos una vez en su máquina: hacer pull no lo instala.

**Desde un zip**, sin acceso al repo del paquete: descomprime `agentic-testing-es-<versión>-plugin.zip` en una carpeta que no vayas a mover y úsala como origen, con `--scope local`. Se guarda la ruta de tu máquina, así que no sirve para compartir por el repo.

```
claude plugin marketplace add <carpeta> --scope local
claude plugin install agentic-testing-es@agentic-testing --scope local
```

**Para probarlo una vez**, sin instalar nada: `claude --plugin-dir <carpeta>`, con el zip descomprimido.

### Plugin en Cursor

Cursor se está renombrando a Grok Build; las carpetas siguen siendo `.cursor/`.

- **Una persona:** copia la carpeta del plugin (o el contenido del zip) a `~/.cursor/plugins/local/agentic-testing-es/` y ejecuta "Developer: Reload Window". Si ya lo tienes instalado en Claude Code, Cursor puede cargarlo desde ahí: no lo instales dos veces.
- **Un equipo** (planes Teams y Enterprise): en el panel, Plugins → Team marketplaces → importar desde un repositorio, con la dirección del repo del paquete.

### Copia

De `agentic-testing-es-<versión>-copy.zip`:

- **Claude Code:** copia `claude/.claude/` a la raíz del repo. Si el repo ya tiene `CLAUDE.md`, no lo pises: `project-setup` agrega el bloque de reglas.
- **Cursor:** copia `cursor/.cursor/` a la raíz del repo.

No copies nada a `.qa/`: lo genera el setup.

## 2. Correr el setup

```
Configura el proyecto para testing agéntico.
```

`project-setup` hace cuatro pasos:

1. **Detectar** — frameworks, carpetas, runner, ambientes, tracker, MCPs conectados, si ya hay un `.qa/` viejo.
2. **Decidir** — entrevista por bloques: identidad, tracker y fuentes (incluido diseño), layout de tests, dominios iniciales, convenciones de la casa, ambientes y dispositivos, IDs, documentación externa y test manager. Cada respuesta queda en `DECISIONS.md` con tu nombre.
3. **Generar** — `.qa/` (índices, CONFIG, DECISIONS, convenciones), `.gitignore`, tools de MCP de cada agente (Claude Code), reglas del repo.
4. **Validar** — consistencia y resumen.

Lo que no sepas todavía, respóndelo con "después": queda en `TODO` y se pregunta cuando haga falta. Una CONFIG chica y cierta es mejor que una completa e inventada.

### Dispositivos: para que el agente pueda usar la app

El agente ejecuta a mano lo que no se automatiza, y toma selectores de la app real, solo si hay un driver conectado. El setup lo detecta o te propone uno:

| Superficie | Opciones habituales |
|---|---|
| Web | Playwright MCP · Chrome DevTools MCP |
| Mobile | Maestro MCP · Appium MCP · Mobile MCP |
| Escritorio | Playwright MCP por CDP (Electron) · un MCP de control de escritorio |
| API | Ninguna: usa el cliente HTTP del entorno |

Sirve cualquier otro que cubra las capacidades de `.qa/integrations/device.md`. El setup no lo da por conectado hasta abrir la app, leer un texto y guardar una captura.

Si no conectas ninguno, el pipeline funciona igual: los escenarios manuales salen como checklist para una persona.

### Test manager: cualquiera, ahora o después

El setup pregunta cuál usa el equipo y arma `.qa/integrations/test-manager.md` con lo que la herramienta permita: MCP, CLI, API o importar un archivo. Se puede dejar para después y pedirlo cuando haga falta: "Conecta el test manager." Sin test manager, cada ejecución queda como informe en `.qa/<dominio>/executions/`.

## 3. Primera corrida

Elige un issue chico, una sola superficie, con AC claros:

```
Analiza <ID>. Sigue qa-orchestrate. No te saltes gates.
```

Espera el handoff del análisis, corrige, y recién después el plan.

## 4. Dónde se arregla cada cosa

| Síntoma | Dónde se arregla |
|---|---|
| Resuelve mal el ID o el proyecto | CONFIG → Identidad / Tracker |
| Busca docs por el issue en vez de la épica | CONFIG → Fuentes + `navigate-reqs/references/sources.md` |
| No puede leer el tracker desde el explorer | `tools:` de `qa-explorer` (re-sync del setup) |
| Un subagente dice que no puede abrir la app | `tools:` del agente: tiene que incluir `mcp__<server>__*` del driver (re-sync del setup) |
| El agente no usa el navegador o el emulador | `.qa/integrations/device.md`: la superficie está `sin conectar` o en `TODO` |
| Las capturas no quedan guardadas | `device.md` → "Capturar la pantalla a un archivo" |
| Marca `pasa` sin evidencia | Rechaza el handoff |
| Se duplican casos en el test manager | Columna "Caso" del plan y "Buscar un caso" en `test-manager.md` |
| Parte mal FE/BE | CONFIG → "Issues partidos por capa" |
| Crea un plan nuevo cuando debía expandir | Tú en el gate; después, el índice del dominio |
| Mete Look & Feel en Gherkin | Rechaza en el gate. No toques la skill |
| Codegen inventa un layout | CONFIG → Layout de tests + `conventions/folders.md` |
| Codegen ignora el naming del repo | `conventions/naming.md`, marcada mandatoria |
| El reviewer es blando | No bajes severidades en la skill: devuelve el informe |
| El agente responde él las ambigüedades | Rechaza el handoff |
| Un test rojo "se arregló" cambiando el Then | Rechaza el handoff: es `defecto-sistema` o `defecto-escenario` |
| Quiere re-analizar un ticket porque se rompió un selector | Flujo de diagnóstico, no pipeline |
| Un agente carga demasiado contexto | Revisa presupuestos de índices y compacta CONTEXT |
| CONFIG crece con historia | Mueve la historia a DECISIONS.md |

No agregues casos de un solo producto dentro de las skills. Eso vive en CONFIG, en `conventions/` o en una skill propia de tu repo.

## 5. Cambiar una decisión

```
Cambiemos la decisión de <tema>.
```

`project-setup` en modo "cambio de decisión": agrega una entrada nueva en DECISIONS.md (con `Reemplaza: D-NNN`) y actualiza CONFIG o la convención. Nunca se edita una entrada vieja.

## 6. Actualizar, o pasar de copia a plugin

Para un repo que ya usa el flujo, desde cualquier versión. No es un setup nuevo: tus planes, los `.feature`, el código, las decisiones y tus skills propias no se tocan.

### Si tienes la copia

1. Descarga `agentic-testing-es-<versión>-copy.zip` y descomprímelo **fuera del repo**. No pises las carpetas.
2. Abre el repo en un chat nuevo y pega el pedido completo, con la ruta de tu carpeta.

   En Cursor:

   ```text
   Actualiza el paquete de testing. La versión nueva está descomprimida en <carpeta>. Sigue cursor/.cursor/skills/project-setup/references/update.md de esa carpeta.
   ```

   En Claude Code:

   ```text
   Actualiza el paquete de testing. La versión nueva está descomprimida en <carpeta>. Sigue claude/.claude/skills/project-setup/references/update.md de esa carpeta.
   ```

3. Si hay cambios sin commitear en la configuración del flujo, el agente se detiene y te avisa. Haz el commit, o pídele que lo haga.
4. Te muestra una tabla con lo que va a reemplazar y lo que conserva. Si está bien, responde "sí" y tu nombre, que queda en el registro de decisiones.
5. Revisa los cambios, haz el commit y reinicia la herramienta para que cargue los agentes nuevos.

Pega la frase entera, no solo "Actualiza el paquete de testing": un setup anterior a 3.0.0 no sabe actualizar, y así el agente usa las instrucciones nuevas.

### Si tienes el plugin

1. Trae la versión nueva y reinicia la sesión.
   - **Claude Code:** `claude plugin marketplace update agentic-testing` y `claude plugin update agentic-testing-es@agentic-testing --scope project` (o el alcance con que lo instalaste).
   - **Cursor:** reemplaza la carpeta del plugin en `~/.cursor/plugins/local/` por la nueva.
2. En el repo, pide: "Actualiza el paquete de testing."
3. Sigue como en la copia, desde el paso 3.

### Para pasar de copia a plugin

1. Instala el plugin sin borrar nada del repo.
2. Pide: "Actualiza el paquete de testing con la skill project-setup del plugin agentic-testing-es."
3. Sigue como en la copia, desde el paso 3. El agente quita del repo las piezas que ahora trae el plugin.

### Qué más conviene saber

- Lo que tu equipo haya escrito dentro de un agente o una skill del paquete se muda a `.qa/` antes de reemplazarlo.
- Puedes actualizar con un caso a medias. Después, en un chat nuevo, pide: "Sigamos con <caso>. ¿Dónde quedamos?"
- Cuando la versión del paquete y la de CONFIG no coinciden, el coordinador te lo avisa.
- Si el repo tiene un layout viejo (`.qa/domains/<d>.md`, `.qa/PLANS-INDEX.md`, CONFIG con notas fechadas), el agente propone además la migración dominio por dominio.

## 7. Recordatorios de runtime

**Claude Code**

- Con el plugin, los nombres llevan prefijo: `agentic-testing-es:qa-orchestrate`. En la conversación puedes usar el nombre corto.
- Con el plugin, las tools del tracker van en una copia del agente en `.claude/agents/` del repo. Esa copia es la que se usa.
- Los archivos del plugin no se editan: se pierden al actualizar.
- Los subagentes solo precargan las skills de su frontmatter (`skills:`).
- Un subagente con `tools:` solo ve esas tools: las de MCP se agregan por nombre en el setup. El explorer recibe solo lectura; el documenter, solo los destinos activos.
- Los drivers de dispositivos se agregan como server completo (`mcp__playwright__*`). Cada acción pide permiso: el setup ofrece permitir las de lectura e interacción.
- Un server MCP recién agregado al proyecto aparece al reiniciar la sesión y aprobarlo.
- Los subagentes no pueden preguntarle a la persona: las preguntas vuelven en el handoff.
- `qa-reviewer` y `qa-diagnostic` no tienen escritura: el coordinador guarda sus handoffs.
- No uses los agentes genéricos (Explore, Plan) para este flujo: no precargan estas skills.

**Cursor**

- Los agentes leen su skill al empezar (lo indica su primera instrucción).
- No hay lista de tools por agente: las restricciones están en las instrucciones, y reviewer y diagnostic son `readonly`.
- La regla `agentic-testing.mdc` está siempre activa.

## 8. Mantener el paquete

La fuente de verdad es `src/<idioma>/` del repo del paquete. De ahí salen el plugin, la variante para copiar y los zips: ver el `README.md` de ese repo.
