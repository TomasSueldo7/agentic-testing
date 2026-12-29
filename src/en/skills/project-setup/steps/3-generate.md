# Step 3 — Generate

Requires the OK from the close of Step 2. If a file already exists, show the diff and ask for OK before touching it.

## 3a — `.qa/` from the skeleton

Copy `assets/qa-skeleton/` to `.qa/`:

| Source | Destination | How |
|---|---|---|
| `INDEX.md` | `.qa/INDEX.md` | Fill in "Repo roots" from Block 3. One row per domain from Block 4 (if any) |
| `CONFIG.md` | `.qa/CONFIG.md` | Fill in with the decisions. What was not decided stays `TODO`. In the "Decision" column, the corresponding `D-NNN` |
| `DECISIONS.md` | `.qa/DECISIONS.md` | One entry per Step 2 decision, from `D-001`, `Origin: setup` |
| `conventions/*` | `.qa/conventions/` | Fill in what the team defined; the rest stays `TODO` |
| `integrations/device.md` | `.qa/integrations/device.md` | Only if Block 6 declared at least one surface. Keep only the ones in use. Fill it in with `references/connect-tools.md` |
| `integrations/test-manager.md` | `.qa/integrations/test-manager.md` | Only if Block 8 declared a test manager. If it was left for later, do not create it |
| `domain/INDEX.md`, `domain/CONTEXT.md` | `.qa/<domain>/` | Only for the Block 4 domains. If there were none, do not create folders: `navigate-reqs` creates them |
| `gitignore.snippet` | `.gitignore` | Add the line if missing |

Do not copy the reasons behind decisions into CONFIG: they go in DECISIONS.md.

If `.qa/SETUP-PROPOSAL.md` exists, move it to `.qa/.tmp/setup/SETUP-PROPOSAL.md` once `.qa/` is generated: what was confirmed now lives in CONFIG and DECISIONS. Do not copy unconfirmed proposals into CONFIG.

## 3b — Agents and skills

**With the package copied:** check that the agents and skills are in `<ai-dir>` and adjust the `tools:` line there.

**With the plugin:** do not copy skills or agents into the repo, except the ones that need tools the plugin does not carry (see "Repo-owned agents").

- Agents: `qa-explorer`, `qa-implementor`, `qa-reviewer`, `qa-tester`, `qa-diagnostic`, `qa-documenter`.
- Skills: `qa-orchestrate`, `navigate-reqs`, `test-planning`, `test-codegen`, `test-review`, `manual-execution`, `test-diagnose`, `qa-document`, `project-setup`.

### MCP tools per agent (Claude Code only)

In Claude Code, a subagent with `tools:` in the frontmatter only sees those tools. Use `assets/agent-tools.md` and the exact names you listed in Step 1e:

- `qa-explorer`: add the **read** tools of the tracker and of the declared sources (wiki, design if active).
- `qa-documenter`: add the **read and write** tools of the "External documentation" destinations and of the test manager. If the access is through a CLI or API, add `Bash`.
- `qa-tester`, `qa-explorer`, `qa-implementor` and `qa-diagnostic`: add `mcp__<server>__*` for each driver in `device.md`. They come with the usual names; replace them with the real ones and remove the ones not in use.
- `qa-diagnostic`: if Block 2 decided it can read the tracker, add the tracker **read** tools; otherwise, none.
- No other agent gets external write tools.

Show the resulting `tools:` line of each agent before writing it.

### Repo-owned agents (plugin on Claude Code)

The plugin's agents already see the drivers with the usual names. An agent goes into the repo only if its `tools:` line has to change: usually `qa-explorer` (tracker, wiki) and `qa-documenter` (destinations, test manager). If nothing changes, do not create any.

1. Copy the file with a command, without rewriting it: from `../../agents/<agent>.md` (relative to this skill's base folder) to `.claude/agents/<agent>.md`.
2. Change only `tools:` and `disallowedTools:`. Leave `skills:` as it is: the plugin prefix is needed.
3. Below the frontmatter add `<!-- agentic-testing v{{VERSION}}: copy of the plugin's agent; only "tools:" changes. Regenerated on update. -->`.

Both stay on the list: `qa-explorer` (the repo one, which is used) and `<plugin>:qa-explorer`. New agents show up after restarting the session.

Claude Code asks for permission to write in `.claude/agents/`: tell the human first what you are going to create and why. If the copy command is not allowed, read the file, write it as is and compare both with `diff`: only `tools:`, `disallowedTools:` and the comment may differ.

### Project MCP servers

For each driver or test manager that uses an MCP and is not registered, add it to the project following `references/connect-tools.md` (`.mcp.json` in Claude Code, `.cursor/mcp.json` in Cursor), showing the diff. Do not register servers for surfaces the team does not use: each one takes up context in every session.

In Claude Code, each driver action asks for permission. Offer to add to `.claude/settings.json` → `permissions.allow` only the driver's read and interaction tools; leave out the ones that run arbitrary code (e.g. `browser_run_code_unsafe`, `browser_evaluate`). It is the human's decision.

With the plugin, also offer `Read(~/.claude/plugins/cache/agentic-testing/**)`: without it, when a session is resumed Claude Code asks for permission again for each plugin file it reads.

In Cursor there is no per-agent tool list: subagents inherit the environment's tools. Restrictions live in each agent's instructions (and `readonly: true` on reviewer and diagnostic).

## 3c — Repo rules

They go in the repo with any installation: the plugin does not load them by itself. The text is `assets/rules.md`, whole and with its `agentic-testing:start` and `agentic-testing:end` markers.

- Claude Code: if the repo already has a `CLAUDE.md` (root or `.claude/`), add the block at the end; do not replace the file. If it does not have one, create it with that block.
- Cursor: `.cursor/rules/agentic-testing.mdc`, with `alwaysApply: true` and the block (or merge it with an existing rule that already covers QA).

The team's own rules go outside the markers: what is inside gets replaced on every update.

## 3d — Migration from an old layout (if Step 1f detected it)

Propose the migration; do not run it without OK. Mapping:

| Old layout | New layout |
|---|---|
| `.qa/domains/<d>.md` (narrative) | `.qa/<d>/CONTEXT.md` (only what is current) + `.qa/<d>/HISTORY.md` (the historical part, with date) |
| `.qa/domains/<d>.md` → "Test plans", "Scenario identifiers", "Reference documentation" | `.qa/<d>/INDEX.md` |
| `.qa/PLANS-INDEX.md` | One row per domain in `.qa/INDEX.md` + one row per plan in `.qa/<d>/INDEX.md`. Per-plan issue lists are not migrated: they are searched by tag |
| Dated notes inside `CONFIG.md` ("Update 2026-…", "Adoption notes") | One entry per decision in `DECISIONS.md` (owner: the human named there; if none is named, "no record" and confirmation is requested) + CONFIG with only the current value |
| `.qa/<d>/<capability>.md` (index plans) | No changes |

Do it domain by domain, showing the diff of each. Artifacts in `.qa/.tmp/` are not migrated.

## 3e — Step report

```
Generated:
  .qa/INDEX.md, CONFIG.md (N TODO), DECISIONS.md (D-001…D-0NN)
  .qa/conventions/ (mandatory: …)
  .qa/<domain>/ × N
  .qa/integrations/ device.md (surfaces: …) · test-manager.md (level: …) | not connected
  .gitignore: .qa/.tmp/ added | already present
Package: {{VERSION}} as plugin | copy
Agents adjusted: [with the plugin: only the ones created in .claude/agents/, or "none"]
  qa-explorer — read tools: …
  qa-documenter — destinations: … | no active destinations
  qa-tester, qa-explorer, qa-implementor, qa-diagnostic — drivers: …
MCP servers registered in the project: … (restart the session to use them)
Repo rules: CLAUDE.md (section added) | .cursor/rules/agentic-testing.mdc
```
