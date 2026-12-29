# Tools de MCP por agente

Solo aplica a Claude Code. Un subagente con `tools:` en el frontmatter ve solo esas tools; las de MCP se listan por nombre completo (`mcp__<server>__<tool>`). Los nombres cambian según el server conectado: usa los que listaste en el Paso 1e, no los de esta tabla a ciegas.

## Principio

| Agente | Tools externas |
|---|---|
| `qa-explorer` | Solo **lectura** del tracker y de las fuentes activas |
| `qa-implementor` | Ninguna |
| `qa-reviewer` | Ninguna (lee los artefactos del repo) |
| `qa-diagnostic` | Ninguna; si CONFIG → Tracker lo permite (Bloque 2 del setup), lectura del tracker para buscar bugs abiertos |
| `qa-documenter` | Lectura y escritura **solo** de los destinos activos de "Documentación externa" |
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
| Test manager | documenter | Lo que exponga el MCP o la CLI del equipo (Xray, Zephyr, TestRail) |

## Ejemplo de línea `tools:` (Jira + Confluence con MCP de Atlassian)

```yaml
tools: Read, Write, Edit, Grep, Glob, Bash, WebFetch, mcp__<server>__getAccessibleAtlassianResources, mcp__<server>__getJiraIssue, mcp__<server>__searchJiraIssuesUsingJql, mcp__<server>__getJiraIssueRemoteIssueLinks, mcp__<server>__searchConfluenceUsingCql, mcp__<server>__getConfluencePage
```

Si el equipo no declaró tracker ni fuentes, el explorer no recibe tools de MCP: trabaja con texto pegado y archivos locales.
