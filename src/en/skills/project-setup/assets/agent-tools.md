# MCP tools per agent

Applies to Claude Code only. A subagent with `tools:` in the frontmatter sees only those tools; MCP tools are listed by full name (`mcp__<server>__<tool>`). Names change depending on the connected server: use the ones you listed in Step 1e, not the ones in this table blindly.

## Principle

| Agent | External tools |
|---|---|
| `qa-explorer` | Only **read** of the tracker and the active sources |
| `qa-implementor` | None |
| `qa-reviewer` | None (reads the repo artifacts) |
| `qa-diagnostic` | None; if CONFIG → Tracker allows it (setup Block 2), tracker read access to look for open bugs |
| `qa-documenter` | Read and write **only** for the active "External documentation" destinations |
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
| Test manager | documenter | Whatever the team's MCP or CLI exposes (Xray, Zephyr, TestRail) |

## Example `tools:` line (Jira + Confluence with the Atlassian MCP)

```yaml
tools: Read, Write, Edit, Grep, Glob, Bash, WebFetch, mcp__<server>__getAccessibleAtlassianResources, mcp__<server>__getJiraIssue, mcp__<server>__searchJiraIssuesUsingJql, mcp__<server>__getJiraIssueRemoteIssueLinks, mcp__<server>__searchConfluenceUsingCql, mcp__<server>__getConfluencePage
```

If the team declared no tracker or sources, the explorer gets no MCP tools: it works with pasted text and local files.
