# MCP tools per agent

Applies to Claude Code only. A subagent with `tools:` in the frontmatter sees only those tools; MCP tools are listed by full name (`mcp__<server>__<tool>`). Names change depending on the connected server: use the ones you listed in Step 1e, not the ones in this table blindly.

With the package as a plugin, changes go in a copy of the agent in the repo's `.claude/agents/` (Step 3b), never in the plugin files.

## Principle

| Agent | External tools |
|---|---|
| `qa-explorer` | Only **read** of the tracker and the active sources, and the device driver to see the current screen |
| `qa-implementor` | The device driver, to read real selectors |
| `qa-tester` | The device driver. Never write tools for a tracker or test manager |
| `qa-reviewer` | None (reads the repo artifacts) |
| `qa-diagnostic` | The device driver, to reproduce by hand; if CONFIG → Tracker allows it (setup Block 2), also tracker read access to look for open bugs |
| `qa-documenter` | Read and write **only** for the active "External documentation" destinations and the test manager. `Bash` only if the access is through a CLI or API |
| Coordinator (main session) | All tools in the environment; writes only with explicit OK |

## Operations each one needs

| Operation | Agent | Tool examples (vary by server) |
|---|---|---|
| Read an issue | explorer, documenter | `getJiraIssue`, `issue_read` (GitHub), `get_issue` (Linear) |
| Search issues | explorer, documenter | `searchJiraIssuesUsingJql`, `search_issues` |
| Parent's remote links | explorer | `getJiraIssueRemoteIssueLinks` |
| Read / search wiki pages | explorer | `getConfluencePage`, `searchConfluenceUsingCql`, `searchConfluence`, `getConfluenceContent` |
| Read design | explorer (if design is active) | `get_screenshot`, `get_metadata`, `get_design_context` |
| Resolve site / user | explorer, documenter | `getAccessibleAtlassianResources`, `atlassianUserInfo` |
| Comment / create / edit issue | documenter | `addCommentToJiraIssue`, `createJiraIssue`, `editJiraIssue` |
| Create / edit page | documenter | `createConfluencePage`, `updateConfluencePage` |
| Test manager | documenter | The ones in the capabilities table of `.qa/integrations/test-manager.md` |
| Drive the app | tester, explorer, implementor, diagnostic | Whole server: `mcp__<server>__*` |

## Example `tools:` line (Jira + Confluence with the Atlassian MCP)

```yaml
tools: Read, Write, Edit, Grep, Glob, Bash, WebFetch, mcp__<server>__getAccessibleAtlassianResources, mcp__<server>__getJiraIssue, mcp__<server>__searchJiraIssuesUsingJql, mcp__<server>__getJiraIssueRemoteIssueLinks, mcp__<server>__searchConfluenceUsingCql, mcp__<server>__getConfluencePage
```

## Device drivers

The whole server is added (`mcp__playwright__*`), not tool by tool. The agents come with the usual names (`playwright`, `maestro`, `appium-mcp`, `mobile-mcp`): an entry for a server that is not connected is ignored. If the team registered the server under another name, or uses another driver, change it in the four agents.

Check whether the server has tools that upload something (the app, the flows, captures) and add them to `disallowedTools` in the four agents. Maestro MCP has `run_on_cloud`: it already comes blocked.

If a subagent says it has no tools to drive the app, the cause is almost always this line, not the MCP.

If the team declared no tracker or sources, the explorer gets no MCP tools: it works with pasted text and local files.
