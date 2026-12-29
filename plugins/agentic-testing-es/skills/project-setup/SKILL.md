---
name: project-setup
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
description: >
  Instala y configura el flujo de testing agéntico en un repo, o lo re-sincroniza
  cuando el proyecto cambió. Activar con "configura el proyecto", "inicializa el
  framework de testing", "corre el setup", "actualiza la config", "re-sync",
  "el proyecto cambió de estructura", "cambiemos la decisión de X", "conecta el test manager", "conecta el emulador",
  "actualiza el paquete de testing", "pasa a plugin",
  o cuando otra skill avisa que falta `.qa/CONFIG.md` o un perfil de
  `.qa/integrations/`. Detecta el repo, entrevista al equipo
  sobre las decisiones que son suyas (tracker, fuentes, layout, convenciones,
  datos, dispositivos, test manager, documentación externa), genera `.qa/` y ajusta los agentes. No genera
  tests.
---

# project-setup

Deja el repo listo para el flujo: `.qa/` con su índice, la configuración vigente, el log de decisiones y las convenciones de la casa, más los agentes ajustados a las herramientas que el equipo declaró.

**Principio:** el agente detecta, propone y pregunta; el equipo decide. Cada decisión queda en `.qa/DECISIONS.md` con el nombre de quien la tomó. Nada de lo que es una preferencia del equipo (nombres, comentarios, política de datos, qué se documenta y dónde) se completa con un default sin preguntar.

## Modos

| Modo | Cuándo | Qué hace |
|---|---|---|
| Setup inicial | No existe `.qa/CONFIG.md` | Pasos 1 a 4 completos |
| Re-sync | Existe CONFIG y cambió el repo (carpetas, frameworks, tracker) | Detecta diferencias, propone solo los cambios, pide OK por cambio |
| Cambio de decisión | La persona quiere cambiar una decisión ("cambiemos la política de comentarios") | Solo el bloque afectado del Paso 2 + Paso 3 para ese archivo |
| Actualizar el paquete | El repo ya usa el flujo y cambió la versión, o se quiere pasar de copia a plugin | Solo `references/update.md`: conserva `.qa/` y lo propio del proyecto |
| Conectar una herramienta | Una fase necesita un driver de dispositivos o un test manager que falta o está `sin conectar`, o la persona lo pide | Solo `references/connect-tools.md` para esa herramienta: perfil, verificación y decisión |

Avisa el modo detectado antes de seguir.

## Herramienta de IA

Detecta una vez, en el Paso 1, qué carpeta usa el repo:

- `.claude/` → Claude Code (agentes con `tools:` en el frontmatter, `CLAUDE.md`).
- `.cursor/` → Cursor (agentes en `.cursor/agents/`, reglas en `.cursor/rules/`).
- Las dos → pregunta cuál se mantiene o si se mantienen ambas.
- Ninguna → la de la herramienta en la que corre esta sesión.

Llamamos `<ai-dir>` a esa carpeta en los pasos.

## Cómo está instalado el paquete

Mira dónde está esta skill (su carpeta base) y si el repo tiene `<ai-dir>/skills/qa-orchestrate/`:

| Instalación | Señal | Qué queda en el repo |
|---|---|---|
| `plugin` | La carpeta base está fuera del repo y el repo no tiene copia | `.qa/`, las reglas, y solo los agentes que necesitan tools de este proyecto |
| `copia` | La carpeta base es `<ai-dir>/skills/project-setup/` del repo | Todo: agentes, skills, reglas y `.qa/` |
| `ambas` | Plugin activo y además copia en el repo | Conviven dos versiones: antes de seguir, ofrece quedarse con una (`references/update.md`) |

Las dos traen lo mismo. Un plugin no puede cargar reglas en cada sesión ni ajustar sus agentes por proyecto: por eso el setup escribe esas dos cosas en el repo. Los archivos del plugin no se editan: se pierden al actualizar.

## Pasos

Ejecútalos en orden. No te saltes pasos. Cada paso dice qué archivo cargar.

1. **Detectar** — `steps/1-detect.md`. Escanea el repo y las herramientas disponibles. No escribe nada.
2. **Decidir** — `steps/2-decide.md`. Entrevista por bloques. Cada respuesta es una decisión con responsable.
3. **Generar** — `steps/3-generate.md`. Crea `.qa/` desde `assets/qa-skeleton/`, ajusta los agentes y las reglas del repo.
4. **Validar** — `steps/4-validate.md`. Verifica consistencia y entrega el resumen.

Si el proceso se corta, retoma con "continúa el setup desde el paso N". Lo decidido ya está en `DECISIONS.md`: no vuelvas a preguntarlo.

## Assets

| Asset | Para qué |
|---|---|
| `assets/qa-skeleton/` | Plantillas de `.qa/`: `INDEX.md`, `CONFIG.md`, `DECISIONS.md`, `domain/INDEX.md`, `domain/CONTEXT.md`, `conventions/`, `integrations/`, `gitignore.snippet` |
| `references/connect-tools.md` | Cómo conectar cualquier driver de dispositivos o test manager, por capacidades |
| `assets/rules.md` | Las reglas que van al `CLAUDE.md` o a la regla de Cursor del repo, entre marcadores con la versión |
| `references/update.md` | Cómo actualizar un repo que ya usa el flujo, o pasarlo de copia a plugin, sin perder lo suyo |
| `assets/agent-tools.md` | Qué tools de MCP necesita cada agente según el tracker y las fuentes declaradas |
| `.qa/SETUP-PROPOSAL.md` (en el repo, opcional) | Pre-estudio que dejó el instalador. Se lee en el Paso 1; sus propuestas son opciones, nunca decisiones |

## Reglas

- No inventes valores. Lo que no se detecta ni se decide queda en `TODO` y se convierte en pregunta la primera vez que una skill lo necesite.
- Una CONFIG chica y cierta es mejor que una completa e inventada.
- Nunca sobrescribas un archivo existente de `.qa/` sin mostrar el diff y recibir OK.
- No copies a CONFIG la historia de una decisión: CONFIG es estado vigente; la historia va a DECISIONS.md.
- El setup no depende de una marca: cualquier tracker, test manager o driver sirve si cubre las capacidades que el pipeline pide.
- El setup no genera tests ni planes.
