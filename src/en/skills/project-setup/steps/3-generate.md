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
| `domain/INDEX.md`, `domain/CONTEXT.md` | `.qa/<domain>/` | Only for the Block 4 domains. If there were none, do not create folders: `navigate-reqs` creates them |
| `gitignore.snippet` | `.gitignore` | Add the line if missing |

Do not copy the reasons behind decisions into CONFIG: they go in DECISIONS.md.

If `.qa/SETUP-PROPOSAL.md` exists, move it to `.qa/.tmp/setup/SETUP-PROPOSAL.md` once `.qa/` is generated: what was confirmed now lives in CONFIG and DECISIONS. Do not copy unconfirmed proposals into CONFIG.

## 3b — Agents and skills

Copy (or verify the presence of) the package's agents and skills in `<ai-dir>`:

- Agents: `qa-explorer`, `qa-implementor`, `qa-reviewer`, `qa-diagnostic`, `qa-documenter`.
- Skills: `qa-orchestrate`, `navigate-reqs`, `test-planning`, `test-codegen`, `test-review`, `test-diagnose`, `qa-document`, `project-setup`.

### MCP tools per agent (Claude Code only)

In Claude Code, a subagent with `tools:` in the frontmatter only sees those tools. Use `assets/agent-tools.md` and the exact names you listed in Step 1e:

- `qa-explorer`: add the **read** tools of the tracker and of the declared sources (wiki, design if active).
- `qa-documenter`: add the **read and write** tools of the "External documentation" destinations.
- `qa-diagnostic`: if Block 2 decided it can read the tracker, add the tracker **read** tools; otherwise, none.
- No other agent gets external write tools.

Show the resulting `tools:` line of each agent before writing it.

In Cursor there is no per-agent tool list: subagents inherit the environment's tools. Restrictions live in each agent's instructions (and `readonly: true` on reviewer and diagnostic).

## 3c — Repo rules

- Claude Code: if the repo already has a `CLAUDE.md` (root or `.claude/`), add the package's "Agentic testing" section; do not replace the file. If it does not have one, copy the package's.
- Cursor: copy `.cursor/rules/agentic-testing.mdc` (or merge it with an existing rule that already covers QA).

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
  .gitignore: .qa/.tmp/ added | already present
Agents adjusted:
  qa-explorer — read tools: …
  qa-documenter — destinations: … | no active destinations
Repo rules: CLAUDE.md (section added) | .cursor/rules/agentic-testing.mdc
```
