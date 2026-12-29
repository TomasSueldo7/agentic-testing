# Agentic Testing v2 — generic agentic testing pipeline

Agentic testing flow with **a human in the loop**. The human talks only to the **coordinator**. The coordinator dispatches subagents. Subagents do not decide: they return questions.

```
Human  ←→  Coordinator (main session, skill qa-orchestrate)
                  │
   ┌──────────────┼──────────────┬──────────────┬──────────────┐
   ▼              ▼              ▼              ▼              ▼
Explorer     Implementor     Reviewer      Diagnostic     Documenter (optional)
navigate-reqs  test-codegen   test-review   test-diagnose  qa-document
test-planning
                  ▲
                  └── heal ONLY after an approved diagnosis
```

- **Pipeline:** analysis → Gherkin plan → code → review, with a human gate between each phase.
- **Alternative flows** (never automatic): maintenance (diagnosis → heal), batch regression (group failures by cause), epic attack plan (on request only), external documentation (optional).
- **Setup:** `project-setup` detects the repo and interviews the team; every decision is recorded with its owner.

This version combines the best of the two previous generations (the codegen catalog and the setup from the July lineage, and the orchestrated architecture from September) with lessons learned on a real project (Maestro + Playwright, Jira, dozens of domains).

## What is in this package

```
en/
  claude/.claude/        → for Claude Code (copy to the repo root)
    CLAUDE.md
    agents/   qa-explorer, qa-implementor, qa-reviewer, qa-diagnostic, qa-documenter
    skills/   qa-orchestrate, project-setup, navigate-reqs, test-planning,
              test-codegen, test-review, test-diagnose, qa-document
  cursor/.cursor/        → for Cursor (generated from claude/ with build-cursor.sh)
    agents/  rules/agentic-testing.mdc  skills/
  README.md  ADOPTION.md  USAGE-GUIDE.md  interactive-guide.html
```

The `.qa/` template is not copied by hand: `project-setup` generates it from `skills/project-setup/assets/qa-skeleton/`.

## Contract with the human (non-negotiable)

1. No subagent talks to the human.
2. No decision is inferred. If something is missing, a question is returned and the flow stops.
3. Each phase produces an artifact and a **handoff**. The coordinator shows it and waits for explicit approval before the next phase.
4. Every decision has an owner (the human interacting with the agent) and is recorded in `.qa/DECISIONS.md`.
5. Writing to a shared system (tracker, test manager, wiki) is optional and always asks for OK at that moment.
6. The Reviewer runs in a separate context window. The agent that implemented never reviews.

## Phases and gates

| Phase | Who | Skill | Gate |
|---|---|---|---|
| 1. Analysis | Explorer | `navigate-reqs` | Approve the analysis or answer gaps |
| 2. Gherkin plan | Explorer | `test-planning` | Approve scenarios and automation tags |
| 3. Code | Implementor | `test-codegen` | Approve the approach and then the diff |
| 4. Review | Reviewer | `test-review` | Accept findings or request fixes |

| Alternative flow | Who | Skill | Gate |
|---|---|---|---|
| Diagnosis (one failure) | Diagnostic | `test-diagnose` | Class and action |
| Batch diagnosis | Diagnostic | `test-diagnose` (batch) | Class and action **per failure group** |
| Heal | Implementor | `test-codegen` (heal) | Approve the patch, never a silent scenario change |
| Attack plan | Explorer | `test-planning` (attack-plan) | Batches and order |
| Documentation | Documenter | `qa-document` | Exact payload, destination by destination |

## Design decisions

### 1. `.qa/` has indexes for agents, not for humans

The goal is for each agent to load **only** the files its task needs, and for the system to scale to dozens of domains.

```
.qa/
  INDEX.md               root: one row per domain, repo roots, search recipes, what to load per task
  CONFIG.md              current configuration (current state only)
  DECISIONS.md           decision log with owner (append-only)
  conventions/           house rules for codegen
  <domain>/
    INDEX.md             capabilities (plans), ID prefixes and next number, reference docs
    CONTEXT.md           current business context (loaded by analysis and plan, nobody else)
    HISTORY.md           what left CONTEXT when compacting
    <capability>.md      plan: traceability ID → issue → .feature
    <capability>-e2e.md  domain E2E
    attack-plan.md       only if requested
  .tmp/<ID>/             analysis, gaps, handoffs, exports (gitignored)
```

- **Hierarchical navigation:** `INDEX.md` → `<domain>/INDEX.md` → the plan → the `.feature` files. `.qa/` is never traversed in full.
- **What can be searched by tag is not indexed by hand.** "Which scenarios cover issue X?" is a `grep "@X"` over the `.feature` files; "where is AB-01 implemented?" is a `grep "AB-01"` over the code. Indexes do not keep issue lists: that way they do not go stale or grow out of control.
- **Budgets:** root index ≤ 100 lines, domain index ≤ 150, CONTEXT ≤ 300, plan ≤ 300, CONFIG ≤ 250. When exceeded, compact (what is no longer current goes to `HISTORY.md` or `DECISIONS.md` with a pointer).
- **One-line cells.** Dates without text. Prose goes to the plan or to DECISIONS.

### 2. CONFIG describes the present; DECISIONS, the history

`CONFIG.md` only holds current values and cites the decision that set them (`D-012`). `DECISIONS.md` is an append-only log with date, scope, owner and what it replaces. That keeps CONFIG from turning into a 40 KB changelog every agent has to read.

### 3. The analysis is temporary

`.qa/.tmp/<ID>/analysis.md` is a snapshot of the issue at analysis time. It is not versioned: the ticket changes. What accumulates across issues is the domain (`INDEX.md` + `CONTEXT.md`) and the plans.

### 4. Documenting externally is optional and decided by the team

Each team has its own way of documenting (comments, subtasks with their own naming, separate validation issues, Xray, Zephyr, TestRail, wiki) and will keep adjusting it. That is why there are no hardcoded subtasks: the team declares in CONFIG what it documents, where and when it is offered, and the optional `qa-documenter` agent executes it in two steps (preview + OK).

### 5. Codegen in three layers

1. Framework **adapter** — short, always loaded.
2. **House conventions** (`.qa/conventions/`) — always, and they win.
3. **Deep patterns** (`test-codegen/references/patterns/`) — only when something the repo does not have yet must be created (the first page object, the first auth fixture).

### 6. System defect ≠ scenario error ≠ test error

| Class | What it is | What is forbidden |
|---|---|---|
| `system-defect` | The product does not do what the approved scenario describes | Changing the Then, loosening the assertion, skip |
| `scenario-defect` | The Gherkin or the AC is wrong | Fixing it in the code "as if the product were right" |
| `test-defect` | Selector, wait, fixture, page object | Disguising it as a product bug or a scenario change |
| `infra` | The environment did not allow running | Diagnosing test by test |
| `undetermined` | Not enough evidence to tell system from test | Acting (heal, bug or scenario change) before the human decides with the evidence in view |

### 7. Team preferences are decided in the setup

Naming, folders, selectors, data policy, comments, environments, what gets documented: none has a hidden default. `project-setup` shows what was inferred and examples, and the team decides. They can be changed whenever the team wants ("let's change the decision on X"), and the change is recorded in DECISIONS.md.

### 8. The attack plan is on request

The pipeline works issue by issue. Grouping a whole epic into batches is useful, but only when the human asks for it.

## Getting started

In a repo with the package copied:

```
Set up the project for agentic testing.        → project-setup
Analyze PROJ-123 and follow the agentic testing flow.   → qa-orchestrate
AB-04 broke. Diagnose it; do not heal until I choose the class.
Group the failures of this run by cause: <path to the report>.
Build an attack plan for epic PROJ-10.
Document the scenarios of PROJ-123 in Xray.
```

See `ADOPTION.md` for step-by-step installation and [`USAGE-GUIDE.md`](USAGE-GUIDE.md) for day-to-day use: flow diagrams, what each step checks, reviewer rules, defect classes and what to do when something goes wrong. For a visual walkthrough, open [`interactive-guide.html`](interactive-guide.html) in a browser: a clickable pipeline map, one issue step by step and the tree for classifying a red test.
