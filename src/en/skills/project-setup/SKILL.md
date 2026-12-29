---
name: project-setup
description: >
  Installs and configures the agentic testing flow in a repo, or re-syncs it
  when the project changed. Activate with "set up the project", "initialize the
  testing framework", "run the setup", "update the config", "re-sync",
  "the project changed its structure", "let's change the decision on X", "connect the test manager",
  "connect the emulator", or when another skill reports that `.qa/CONFIG.md` or a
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
| Connect a tool | A phase needs a device driver or a test manager that is missing or `not connected`, or the human asks for it | Only `references/connect-tools.md` for that tool: profile, verification and decision |

Announce the detected mode before continuing.

## AI tool

Detect once, in Step 1, which folder the repo uses:

- `.claude/` → Claude Code (agents with `tools:` in the frontmatter, `CLAUDE.md`).
- `.cursor/` → Cursor (agents in `.cursor/agents/`, rules in `.cursor/rules/`).
- Both → ask which one is kept or whether both are kept.

We call that folder `<ai-dir>` in the steps.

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
| `assets/agent-tools.md` | Which MCP tools each agent needs according to the declared tracker and sources |
| `.qa/SETUP-PROPOSAL.md` (in the repo, optional) | Pre-study left by the installer. Read in Step 1; its proposals are options, never decisions |

## Rules

- Do not invent values. What is neither detected nor decided stays as `TODO` and becomes a question the first time a skill needs it.
- A small, accurate CONFIG is better than a complete, invented one.
- Never overwrite an existing `.qa/` file without showing the diff and getting OK.
- Do not copy a decision's history into CONFIG: CONFIG is current state; history goes to DECISIONS.md.
- The setup does not depend on a brand: any tracker, test manager or driver works if it covers the capabilities the pipeline asks for.
- The setup does not generate tests or plans.
