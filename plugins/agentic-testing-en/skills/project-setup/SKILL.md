---
name: project-setup
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
description: >
  Installs and configures the agentic testing flow in a repo, or re-syncs it
  when the project changed. Activate with "set up the project", "initialize the
  testing framework", "run the setup", "update the config", "re-sync",
  "the project changed its structure", "let's change the decision on X", "connect the test manager",
  "connect the emulator", "update the testing package", "switch to the plugin", or when another skill reports that `.qa/CONFIG.md` or a
  `.qa/integrations/` profile is missing. Detects the repo, interviews the team
  about the decisions that belong to it (tracker, sources, layout, conventions,
  data, devices, test manager, external documentation), generates `.qa/` and adjusts the agents. Does not generate
  tests.
---

# project-setup

Leaves the repo ready for the flow: `.qa/` with its index, the current configuration, the decision log and the house conventions, plus the agents adjusted to the tools the team declared.

**Principle:** the agent detects, proposes and asks; the team decides. Every decision is recorded in `.qa/DECISIONS.md` with the name of whoever made it. Nothing that is a team preference (names, comments, data policy, what is documented and where) is filled with a default without asking.

## Modes

| Mode | When | What it does |
|---|---|---|
| Initial setup | `.qa/CONFIG.md` does not exist | Steps 1 to 4 in full |
| Re-sync | CONFIG exists and the repo changed (folders, frameworks, tracker) | Detects differences, proposes only the changes, asks for OK per change |
| Decision change | The human wants to change a decision ("let's change the comments policy") | Only the affected block of Step 2 + Step 3 for that file |
| Update the package | The repo already uses the flow and the version changed, or it is moving from a copy to the plugin | Only `references/update.md`: keeps `.qa/` and what belongs to the project |
| Connect a tool | A phase needs a device driver or a test manager that is missing or `not connected`, or the human asks for it | Only `references/connect-tools.md` for that tool: profile, verification and decision |

Announce the detected mode before continuing.

## AI tool

Detect once, in Step 1, which folder the repo uses:

- `.claude/` → Claude Code (agents with `tools:` in the frontmatter, `CLAUDE.md`).
- `.cursor/` → Cursor (agents in `.cursor/agents/`, rules in `.cursor/rules/`).
- Both → ask which one is kept or whether both are kept.
- None → the one of the tool this session runs in.

We call that folder `<ai-dir>` in the steps.

## How the package is installed

Check where this skill lives (its base folder) and whether the repo has `<ai-dir>/skills/qa-orchestrate/`:

| Installation | Signal | What stays in the repo |
|---|---|---|
| `plugin` | The base folder is outside the repo and the repo has no copy | `.qa/`, the rules, and only the agents that need this project's tools |
| `copy` | The base folder is the repo's `<ai-dir>/skills/project-setup/` | Everything: agents, skills, rules and `.qa/` |
| `both` | Active plugin plus a copy in the repo | Two versions coexist: before going on, offer to keep one (`references/update.md`) |

Both carry the same content. A plugin can't load rules in every session or adjust its agents per project: that is why the setup writes those two things in the repo. Plugin files are not edited: changes are lost on update.

## Steps

Run them in order. Do not skip steps. Each step says which file to load.

1. **Detect** — `steps/1-detect.md`. Scans the repo and the available tools. Writes nothing.
2. **Decide** — `steps/2-decide.md`. Interview in blocks. Each answer is a decision with an owner.
3. **Generate** — `steps/3-generate.md`. Creates `.qa/` from `assets/qa-skeleton/`, adjusts the agents and the repo rules.
4. **Validate** — `steps/4-validate.md`. Checks consistency and delivers the summary.

If the process is interrupted, resume with "continue the setup from step N". What was decided is already in `DECISIONS.md`: do not ask it again.

## Assets

| Asset | What for |
|---|---|
| `assets/qa-skeleton/` | `.qa/` templates: `INDEX.md`, `CONFIG.md`, `DECISIONS.md`, `domain/INDEX.md`, `domain/CONTEXT.md`, `conventions/`, `integrations/`, `gitignore.snippet` |
| `references/connect-tools.md` | How to connect any device driver or test manager, by capabilities |
| `assets/rules.md` | The rules that go into the repo's `CLAUDE.md` or Cursor rule, between markers with the version |
| `references/update.md` | How to update a repo that already uses the flow, or move it from a copy to the plugin, without losing what is its own |
| `assets/agent-tools.md` | Which MCP tools each agent needs according to the declared tracker and sources |
| `.qa/SETUP-PROPOSAL.md` (in the repo, optional) | Pre-study left by the installer. Read in Step 1; its proposals are options, never decisions |

## Rules

- Do not invent values. What is neither detected nor decided stays as `TODO` and becomes a question the first time a skill needs it.
- A small, accurate CONFIG is better than a complete, invented one.
- Never overwrite an existing `.qa/` file without showing the diff and getting OK.
- Do not copy a decision's history into CONFIG: CONFIG is current state; history goes to DECISIONS.md.
- The setup does not depend on a brand: any tracker, test manager or driver works if it covers the capabilities the pipeline asks for.
- The setup does not generate tests or plans.
