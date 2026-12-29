# Update the package, or move from a copy to the plugin

For a repo that **already uses** the flow. The generic pieces change; what belongs to the project is kept. This is not a new setup: do not repeat the interview or regenerate `.qa/`.

Announce the change in one line before starting: repo version → `{{VERSION}}`, and the installation (`copy` → `copy`, `copy` → `plugin`, `plugin` → `plugin`).

## 1. Inventory

Writes nothing. Ends in a table the human approves.

1. **Git:** current branch and uncommitted changes. If there are any in `<ai-dir>`, `.qa/` or `CLAUDE.md`, stop and say so. Propose a new branch.
2. **Repo version:** CONFIG → "Package version". If it is missing, it is older than 3.0.0.
3. **Classify each file** in `<ai-dir>/agents/` and `<ai-dir>/skills/`:

| Class | How to recognize it | What to do |
|---|---|---|
| Generic, untouched | It belongs to the package and `git log` shows only the commit that installed or updated it | Replaced (copy) or removed from the repo (plugin) |
| Generic with project content | It belongs to the package and has commits of its own, or names the product, its tickets, paths or people | First rescue the project content (step 2) |
| Project-owned | It does not belong to the package | Kept. Only references to files that changed get fixed, showing them |

The package owns the agents `qa-explorer`, `qa-implementor`, `qa-reviewer`, `qa-tester`, `qa-diagnostic`, `qa-documenter` and the skills `qa-orchestrate`, `project-setup`, `navigate-reqs`, `test-planning`, `test-codegen`, `test-review`, `manual-execution`, `test-diagnose`, `qa-document`, with everything inside them.

A generic file that differs from the new version does not prove the team touched it: it may just be an older version. Decide with `git log` and the content. If that is not enough, ask.

4. **If it moves to `plugin`, check how the team gets it:** once the copies are removed, whoever does not have the plugin is left without the flow. It has to be declared in `.claude/settings.json` with a source everyone can reach, not a folder on one machine. If it is not, say so before asking for the OK.

## 2. Rescue the project content

Whatever the team wrote inside a generic file moves to its place. Show where each thing comes from and where it goes.

| What it is | Where it goes |
|---|---|
| Tracker or wiki fields, subtasks, queries and rules | `.qa/integrations/tracker.md` |
| Paths, commands, environments, prefixes, `.feature` routing | `.qa/CONFIG.md` |
| Naming, selectors, waits, data, comments | `.qa/conventions/` |
| How the app or the emulator is driven | `.qa/integrations/device.md` |
| Behavior rules in `CLAUDE.md` or in the Cursor rule | They stay there, outside the markers |
| Tools added to an agent | The `tools:` line of the new agent |
| A whole flow of their own | A project-owned skill, under another name |

If something from the project contradicts the new package, do not choose: show both versions and ask.

## 3. Apply

With the inventory approved:

1. **Agents and skills**
   - To `copy`: replace the generic folders whole (so files that no longer exist go away) and set each agent's tools again following Step 3b.
   - To `plugin`: remove the generic skills and agents from the repo, and create only the "Repo-owned agents" of Step 3b. Before deleting, check they are versioned in git. Whatever is not goes to `.qa/.tmp/setup/backup/`.
2. **Rules:** replace what is between the `agentic-testing:start` and `agentic-testing:end` markers with `assets/rules.md`. If there are no markers, separate the team's own rules from the package's and leave their own outside.
3. **`.qa/`:** add what the "What changes per version" table asks for. Do not touch plans, `.feature` files, code, `CONTEXT.md` or old `DECISIONS.md` entries.
4. **CONFIG:** update "Package version". A new section goes in with what is already known about the repo and the rest as `TODO`. Respect the 250 lines.
5. **DECISIONS:** one entry with who decided, what was replaced and where the rescued content went.

Do not commit or push: that is the human's decision.

## 4. Validate

- The Step 4a checks.
- No references to files that no longer exist: `grep` the removed names in `<ai-dir>`, `.qa/`, `CLAUDE.md` and scripts.
- `git status`: nothing changed outside `<ai-dir>`, `.qa/`, the rules and the MCP configuration.
- Project-owned skills are still in place.

Summary for the human:

```
Package updated: <previous version> → {{VERSION}} (<installation>)
Replaced or removed: …
Rescued: <what> → <where>
Kept unchanged: <own skills, plans, .feature files, code>
New for the team: …
Still TODO or unverified: …
Restart the session to load agents, skills and MCP servers.
```

## What changes per version

| From | What to add to the project |
|---|---|
| Older than 3.0.0 | CONFIG: "Package version", "Manual execution and devices" and "Test manager" (skeleton sections). `.qa/integrations/device.md` if the team wants manual execution by the agent (`connect-tools.md`). INDEX: the skeleton's manual execution and documentation tasks |
| CONFIG with "Manual execution and devices" but without "Replay scripts" | That row in CONFIG and "Repeat a walkthrough without the agent" in each surface of `device.md` (`connect-tools.md`). INDEX: the `replays/` query |
| Older than 3.0.0, plans | Nothing by hand: the "Route" and "Case" columns are added the next time each plan is expanded |
| Old layout (`.qa/domains/`, `PLANS-INDEX.md`) | The Step 3d migration, domain by domain |
