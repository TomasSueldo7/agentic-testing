# Adoption guide

How to bring this package into a repo.

## 1. Copy

**Claude Code:** copy `claude/.claude/` to the repo root. If the repo already has a `CLAUDE.md`, `project-setup` adds the "Agentic testing" section instead of replacing it.

**Cursor:** copy `cursor/.cursor/` to the repo root.

Do not copy anything into `.qa/`: the setup generates it.

## 2. Run the setup

```
Set up the project for agentic testing.
```

`project-setup` runs four steps:

1. **Detect** — frameworks, folders, runner, environments, tracker, connected MCPs, whether an old `.qa/` already exists.
2. **Decide** — interview in blocks: identity, tracker and sources (design included), test layout, initial domains, house conventions, environments, IDs, external documentation. Every answer is recorded in `DECISIONS.md` with your name.
3. **Generate** — `.qa/` (indexes, CONFIG, DECISIONS, conventions), `.gitignore`, MCP tools for each agent (Claude Code), repo rules.
4. **Validate** — consistency and summary.

Anything you do not know yet, answer with "later": it stays as `TODO` and is asked when needed. A small, accurate CONFIG is better than a complete, invented one.

## 3. First run

Pick a small issue, a single surface, with clear AC:

```
Analyze <ID>. Follow qa-orchestrate. Do not skip gates.
```

Wait for the analysis handoff, correct it, and only then move to the plan.

## 4. Where each thing gets fixed

| Symptom | Where it gets fixed |
|---|---|
| Resolves the ID or the project wrong | CONFIG → Identity / Tracker |
| Searches docs by the issue instead of the epic | CONFIG → Sources + `navigate-reqs/references/sources.md` |
| The explorer cannot read the tracker | `tools:` of `qa-explorer` (setup re-sync) |
| Splits FE/BE wrong | CONFIG → "Issues split by layer" |
| Creates a new plan when it should have expanded one | You at the gate; afterwards, the domain index |
| Puts Look & Feel in Gherkin | Reject at the gate. Do not touch the skill |
| Codegen invents a layout | CONFIG → Test layout + `conventions/folders.md` |
| Codegen ignores the repo naming | `conventions/naming.md`, marked mandatory |
| The reviewer is soft | Do not lower severities in the skill: send the report back |
| The agent answers the ambiguities itself | Reject the handoff |
| A red test "was fixed" by changing the Then | Reject the handoff: it is a `system-defect` or a `scenario-defect` |
| It wants to re-analyze a ticket because a selector broke | Diagnosis flow, not the pipeline |
| An agent loads too much context | Review index budgets and compact CONTEXT |
| CONFIG grows with history | Move the history to DECISIONS.md |

Do not add single-product cases inside the skills. Those live in CONFIG, in `conventions/` or in a `references/` folder of your own fork.

## 5. Change a decision

```
Let's change the decision on <topic>.
```

`project-setup` in "decision change" mode: adds a new entry to DECISIONS.md (with `Replaces: D-NNN`) and updates CONFIG or the convention. An old entry is never edited.

## 6. Migrate from the previous version

If the repo already uses the previous version (`.qa/domains/<d>.md`, `.qa/PLANS-INDEX.md`, CONFIG with dated notes), run the setup: it detects the old layout and proposes the migration domain by domain (see `project-setup/steps/3-generate.md`, "Migration"). The `.qa/<domain>/<capability>.md` plans and the `.feature` files do not change.

## 7. Runtime reminders

**Claude Code**

- Subagents only preload the skills in their frontmatter (`skills:`).
- A subagent with `tools:` only sees those tools: MCP tools are added by name during the setup. The explorer gets read-only; the documenter, only the active destinations.
- Subagents cannot ask the human: questions come back in the handoff.
- `qa-reviewer` and `qa-diagnostic` have no write access: the coordinator saves their handoffs.
- Do not use the generic agents (Explore, Plan) for this flow: they do not preload these skills.

**Cursor**

- Agents in `.cursor/agents/` read their skill at startup (their first instruction says so).
- There is no per-agent tool list: restrictions live in the instructions, and reviewer and diagnostic are `readonly`.
- The `agentic-testing.mdc` rule is always active.

## 8. Maintaining the package

The source of truth is `claude/.claude/`. The Cursor variant is regenerated with:

```
bash build-cursor.sh en
```
