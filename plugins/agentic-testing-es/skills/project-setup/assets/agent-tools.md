# Tools de MCP por agente

Solo aplica a Claude Code. Un subagente con `tools:` en el frontmatter ve solo esas tools; las de MCP se listan por nombre completo (`mcp__<server>__<tool>`). Los nombres cambian según el server conectado: usa los que listaste en el Paso 1e, no los de esta tabla a ciegas.

Con el paquete como plugin, los cambios van en una copia del agente en `.claude/agents/` del repo (Paso 3b), nunca en los archivos del plugin.

## Principio

| Agente | Tools externas |
|---|---|
| `qa-explorer` | Solo **lectura** del tracker y de las fuentes activas, y el driver de dispositivos para ver la pantalla actual |
| `qa-implementor` | El driver de dispositivos, para leer selectores reales |
| `qa-tester` | El driver de dispositivos. Nunca tools de escritura en tracker o test manager |
| `qa-reviewer` | Ninguna (lee los artefactos del repo) |
| `qa-diagnostic` | El driver de dispositivos, para reproducir a mano; si CONFIG → Tracker lo permite (Bloque 2 del setup), también lectura del tracker para buscar bugs abiertos |
| `qa-documenter` | Lectura y escritura **solo** de los destinos activos de "Documentación externa" y del test manager. `Bash` solo si el acceso es por CLI o API |
| Coordinador (sesión principal) | Todas las del entorno; escribe solo con OK explícito |

## Operaciones que necesita cada uno

| Operación | Agente | Ejemplos de tool (varían por server) |
|---|---|---|
| Leer un issue | explorer, documenter | `getJiraIssue`, `issue_read` (GitHub), `get_issue` (Linear) |
| Buscar issues | explorer, documenter | `searchJiraIssuesUsingJql`, `search_issues` |
| Links remotos del padre | explorer | `getJiraIssueRemoteIssueLinks` |
| Leer / buscar páginas de wiki | explorer | `getConfluencePage`, `searchConfluenceUsingCql`, `searchConfluence`, `getConfluenceContent` |
| Leer diseño | explorer (si diseño está activo) | `get_screenshot`, `get_metadata`, `get_design_context` |
| Resolver sitio / usuario | explorer, documenter | `getAccessibleAtlassianResources`, `atlassianUserInfo` |
| Comentar / crear / editar issue | documenter | `addCommentToJiraIssue`, `createJiraIssue`, `editJiraIssue` |
| Crear / editar página | documenter | `createConfluencePage`, `updateConfluencePage` |
| Test manager | documenter | Las de la tabla de capacidades de `.qa/integrations/test-manager.md` |
| Manejar la app | tester, explorer, implementor, diagnostic | Server completo: `mcp__<server>__*` |

## Ejemplo de línea `tools:` (Jira + Confluence con MCP de Atlassian)

```yaml
tools: Read, Write, Edit, Grep, Glob, Bash, WebFetch, mcp__<server>__getAccessibleAtlassianResources, mcp__<server>__getJiraIssue, mcp__<server>__searchJiraIssuesUsingJql, mcp__<server>__getJiraIssueRemoteIssueLinks, mcp__<server>__searchConfluenceUsingCql, mcp__<server>__getConfluencePage
```

## Drivers de dispositivos

Se agrega el server entero (`mcp__playwright__*`), no tool por tool. Los agentes vienen con los nombres habituales (`playwright`, `maestro`, `appium-mcp`, `mobile-mcp`): una entrada de un server que no está conectado se ignora. Si el equipo registró el server con otro nombre, o usa otro driver, cámbialo en los cuatro agentes.

Revisa si el server trae tools que suben algo afuera (la app, los flows, capturas) y agrégalas a `disallowedTools` en los cuatro agentes. Maestro MCP tiene `run_on_cloud`: ya viene bloqueada.

Si un subagente dice que no tiene tools para manejar la app, la causa casi siempre es esta línea, no el MCP.

Si el equipo no declaró tracker ni fuentes, el explorer no recibe tools de MCP: trabaja con texto pegado y archivos locales.
