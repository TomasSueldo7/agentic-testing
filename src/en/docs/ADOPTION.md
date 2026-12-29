# Adoption guide

How to bring this package into a repo.

## 1. Install

There are two ways. Both carry the same content; pick one per repo.

| | Plugin | Copy |
|---|---|---|
| What stays in your repo | `.qa/`, the rules and, if needed, one or two agents | Everything |
| Updating | One command, and "update the testing package" | Replace folders, and "update the testing package" |
| Best when | Several projects use it, or you want to get new versions | You can't install plugins, or want to see and version everything in the repo |

`{{ORIGIN}}` is the package repo on GitHub. If your team keeps it on another git server, use the full URL. There is one plugin per language: `agentic-testing-en` and `agentic-testing-es`. Install only one.

It is free, including at work. Configuring it for your project is up to you; modifying the package files needs the author's approval (`LICENSE` file).

### Plugin on Claude Code

At the root of the tests repo:

```
claude plugin marketplace add {{ORIGIN}} --scope project
claude plugin install agentic-testing-en@agentic-testing --scope project
```

`--scope project` declares it in `.claude/settings.json`: it is active only in this repo and the team can see what the project uses. Each person runs both commands once on their machine: pulling does not install it.

**From a zip**, without access to the package repo: unzip `agentic-testing-en-<version>-plugin.zip` into a folder you will not move and use it as the source, with `--scope local`. It stores your machine's path, so it can't be shared through the repo.

```
claude plugin marketplace add <folder> --scope local
claude plugin install agentic-testing-en@agentic-testing --scope local
```

**To try it once**, without installing anything: `claude --plugin-dir <folder>`, with the zip unpacked.

### Plugin on Cursor

Cursor is being renamed to Grok Build; the folders are still `.cursor/`.

- **One person:** copy the plugin folder (or the zip content) to `~/.cursor/plugins/local/agentic-testing-en/` and run "Developer: Reload Window". If you already have it installed in Claude Code, Cursor can load it from there: do not install it twice.
- **A team** (Teams and Enterprise plans): in the dashboard, Plugins → Team marketplaces → import from a repository, with the address of the package repo.

### Copy

From `agentic-testing-en-<version>-copy.zip`:

- **Claude Code:** copy `claude/.claude/` to the repo root. If the repo already has a `CLAUDE.md`, do not overwrite it: `project-setup` adds the rules block.
- **Cursor:** copy `cursor/.cursor/` to the repo root.

Do not copy anything into `.qa/`: the setup generates it.

## 2. Run the setup

```
Set up the project for agentic testing.
```

`project-setup` runs four steps:

1. **Detect** — frameworks, folders, runner, environments, tracker, connected MCPs, whether an old `.qa/` already exists.
2. **Decide** — interview in blocks: identity, tracker and sources (design included), test layout, initial domains, house conventions, environments and devices, IDs, external documentation and test manager. Every answer is recorded in `DECISIONS.md` with your name.
3. **Generate** — `.qa/` (indexes, CONFIG, DECISIONS, conventions), `.gitignore`, MCP tools for each agent (Claude Code), repo rules.
4. **Validate** — consistency and summary.

Anything you do not know yet, answer with "later": it stays as `TODO` and is asked when needed. A small, accurate CONFIG is better than a complete, invented one.

### Devices: so the agent can use the app

The agent runs by hand what is not automated, and takes selectors from the real app, only if there is a connected driver. The setup detects it or proposes one:

| Surface | Usual options |
|---|---|
| Web | Playwright MCP · Chrome DevTools MCP |
| Mobile | Maestro MCP · Appium MCP · Mobile MCP |
| Desktop | Playwright MCP over CDP (Electron) · a desktop control MCP |
| API | None: it uses the environment's HTTP client |

Any other works if it covers the capabilities in `.qa/integrations/device.md`. The setup does not consider it connected until it opens the app, reads a text and saves a capture.

If you don't connect any, the pipeline works the same: manual scenarios come out as a checklist for a human.

### Test manager: any, now or later

The setup asks which one the team uses and builds `.qa/integrations/test-manager.md` with whatever the tool allows: MCP, CLI, API or importing a file. You can leave it for later and ask for it when you need it: "Connect the test manager." Without a test manager, each execution stays as a report in `.qa/<domain>/executions/`.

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
| A subagent says it can't open the app | The agent's `tools:`: it must include the driver's `mcp__<server>__*` (setup re-sync) |
| The agent does not use the browser or the emulator | `.qa/integrations/device.md`: the surface is `not connected` or in `TODO` |
| Captures are not saved | `device.md` → "Capture the screen to a file" |
| Marks `pass` without evidence | Reject the handoff |
| Cases get duplicated in the test manager | The plan's "Case" column and "Find a case" in `test-manager.md` |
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

Do not add single-product cases inside the skills. Those live in CONFIG, in `conventions/` or in a skill of your own in your repo.

## 5. Change a decision

```
Let's change the decision on <topic>.
```

`project-setup` in "decision change" mode: adds a new entry to DECISIONS.md (with `Replaces: D-NNN`) and updates CONFIG or the convention. An old entry is never edited.

## 6. Update, or move from a copy to the plugin

1. Get the new version.
   - Plugin: `claude plugin marketplace update agentic-testing` and `claude plugin update agentic-testing-en@agentic-testing --scope project` (or the scope you installed it with). Restart the session.
   - Copy: download the new zip, but do not overwrite the folders: tell the agent where you unzipped it.
   - From copy to plugin: install the plugin without deleting anything.
2. In the repo, ask: "Update the testing package."

`project-setup` takes an inventory and shows it to you before writing: what belongs to the package, what your team added and where it moves to. Plans, `.feature` files, code, `DECISIONS.md` and your own skills are not touched. It does not commit.

When the package version and the one in CONFIG do not match, the coordinator tells you.

If the repo has an old layout (`.qa/domains/<d>.md`, `.qa/PLANS-INDEX.md`, CONFIG with dated notes), it also proposes the migration domain by domain.

## 7. Runtime reminders

**Claude Code**

- With the plugin, names carry a prefix: `agentic-testing-en:qa-orchestrate`. In the conversation you can use the short name.
- With the plugin, tracker tools go in a copy of the agent in the repo's `.claude/agents/`. That copy is the one used.
- Plugin files are not edited: changes are lost on update.
- Subagents only preload the skills in their frontmatter (`skills:`).
- A subagent with `tools:` only sees those tools: MCP tools are added by name during the setup. The explorer gets read-only; the documenter, only the active destinations.
- Device drivers are added as a whole server (`mcp__playwright__*`). Each action asks for permission: the setup offers to allow the read and interaction ones.
- An MCP server just added to the project shows up after restarting the session and approving it.
- Subagents cannot ask the human: questions come back in the handoff.
- `qa-reviewer` and `qa-diagnostic` have no write access: the coordinator saves their handoffs.
- Do not use the generic agents (Explore, Plan) for this flow: they do not preload these skills.

**Cursor**

- Agents read their skill at startup (their first instruction says so).
- There is no per-agent tool list: restrictions live in the instructions, and reviewer and diagnostic are `readonly`.
- The `agentic-testing.mdc` rule is always active.

## 8. Maintaining the package

The source of truth is `src/<language>/` in the package repo. The plugin, the copy variant and the zips come from there: see that repo's `README.md`.
