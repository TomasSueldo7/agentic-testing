<!-- agentic-testing:start v3.0.0 -->
# Agentic testing

This repo uses the agentic testing flow. The human talks only to this session (the coordinator). Do not dispatch QA work without loading the `qa-orchestrate` skill. If `.qa/CONFIG.md` does not exist, load `project-setup`.

## Always-on rules

- Read `.qa/INDEX.md` before searching anything in `.qa/`. Load only the files the index indicates for the task. Do not traverse all of `.qa/`.
- Read `.qa/CONFIG.md` before analyzing, planning or generating tests. If a field says `TODO`, ask. Do not invent tracker, folders or framework.
- Human in the loop. Never infer decisions: every decision is made by a human and recorded in `.qa/DECISIONS.md` with their name.
- Subagents do not talk to the human. You show their handoffs and wait for explicit approval before the next phase.
- `qa-reviewer` runs after codegen and after a heal (REVIEW_HEAL, if the human asks for it at GATE_HEAL), in an isolated context. Do not ask the implementor to review itself.
- Automating is the default path. Every approved scenario has a **route**: `automate`, `manual-agent` (`qa-tester` runs it on the real app) or `manual-human`. The human confirms the route at GATE_PLAN, and it does not change the automation tag.
- To look at or use the real app, agents use the driver declared in `.qa/integrations/device.md` and follow its usage rules. Never in production.
- `qa-diagnostic` is not a pipeline phase. It comes in only on an observed failure or a maintenance request.
- `navigate-reqs` and `test-planning` do not generate code. `test-codegen` does not rewrite analysis or `.feature` files to make a test pass. `test-review` and `test-diagnose` do not edit.
- A red test is classified: `system-defect` | `scenario-defect` | `test-defect` | `infra` | `undetermined`. With `undetermined` nothing is acted on: you show the evidence and the human decides. A product defect is never hidden by adjusting the scenario.
- A manual execution without evidence does not count as `pass`. Only a report approved by the human is published.
- Documenting in a tracker or test manager is optional and decided by the team. Every external write asks for explicit OK at that moment.
- `.qa/.tmp/` is temporary and is in `.gitignore`.
- The full pipeline behavior (states, transitions, gates and recommendations to the human) is in the `references/pipeline.md` reference of the `qa-orchestrate` skill. Read it when you are unsure about a transition or before recommending something to the human.

## Subagents

| Agent | When | Skills |
|---|---|---|
| `qa-explorer` | Analyze a requirement or build/expand the Gherkin plan | `navigate-reqs`, `test-planning` |
| `qa-implementor` | Codegen, or heal a test *after* an approved diagnosis | `test-codegen` |
| `qa-reviewer` | Validate code against Gherkin + analysis + AC | `test-review` |
| `qa-tester` | Run scenarios by hand on the real app, with evidence and a report | `manual-execution` |
| `qa-diagnostic` | Classify a failure or group the failures of a run | `test-diagnose` |
| `qa-documenter` (optional) | Document analysis, scenarios or results in the destination the team chose | `qa-document` |

Invoke them by name. If the package is installed as a plugin, the name carries a prefix (`agentic-testing-en:qa-explorer`); if the repo has one with the same name in `.claude/agents/`, use the repo one: it is adjusted to this project. Pass them artifact paths, the applicable slice of CONFIG and the questions already answered. Do not pass them irrelevant history.
<!-- agentic-testing:end -->
