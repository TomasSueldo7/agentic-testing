# Agentic Testing — generic agentic testing pipeline

Agentic testing flow with **a human in the loop**. The human talks only to the **coordinator**. The coordinator dispatches subagents. Subagents do not decide: they return questions.

```
Human  ←→  Coordinator (main session, skill qa-orchestrate)
              │
              ├─ Explorer      navigate-reqs, test-planning
              ├─ Implementor   test-codegen
              ├─ Reviewer      test-review
              ├─ Tester        manual-execution
              ├─ Diagnostic    test-diagnose
              └─ Documenter    qa-document (optional)
```

The Implementor repairs a test (heal) only after an approved diagnosis.

- **Pipeline:** analysis → Gherkin plan → code → review, with a human gate between each phase. Automating is the default path.
- **Manual execution by the agent:** whatever can't be automated, or you'd rather not automate, `qa-tester` runs on the real app (browser, emulator, device or API), with evidence and a report.
- **Any tool:** the pipeline asks for capabilities, not brands. The setup connects the device driver and the test manager the team uses.
- **Alternative flows** (never automatic): maintenance (diagnosis → heal), batch regression (group failures by cause), epic attack plan (on request only), manual execution on request, external documentation (optional).
- **Setup:** `project-setup` detects the repo and interviews the team; every decision is recorded with its owner.

## What is in this package

Six agents and nine skills, for Claude Code and Cursor. They are installed as a plugin or copied into the repo (see `ADOPTION.md`).

| Piece | What it includes |
|---|---|
| Agents | `qa-explorer`, `qa-implementor`, `qa-reviewer`, `qa-tester`, `qa-diagnostic`, `qa-documenter` |
| Skills | `qa-orchestrate`, `project-setup`, `navigate-reqs`, `test-planning`, `test-codegen`, `test-review`, `manual-execution`, `test-diagnose`, `qa-document` |
| Rules | The block the setup adds to `CLAUDE.md` or to the Cursor rule |
| Documentation | `README.md`, `ADOPTION.md`, `USAGE-GUIDE.md`, `interactive-guide.html` |

The `.qa/` template is not copied by hand: `project-setup` generates it.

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
| 2. Gherkin plan | Explorer | `test-planning` | Approve scenarios, automation tags and the route of each one |
| 3. Code | Implementor | `test-codegen` | Approve the approach and then the diff |
| 4. Review | Reviewer | `test-review` | Accept findings or request fixes |
| 5. Manual execution (only scenarios with a manual route) | Tester | `manual-execution` | Approve results by looking at the evidence |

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
  integrations/          how devices and the test manager are used here
  <domain>/
    INDEX.md             capabilities (plans), ID prefixes and next number, reference docs
    CONTEXT.md           current business context (loaded by analysis and plan, nobody else)
    HISTORY.md           what left CONTEXT when compacting
    <capability>.md      plan: traceability ID → issue → .feature
    <capability>-e2e.md  domain E2E
    attack-plan.md       only if requested
    executions/          manual execution reports, one per run
    replays/             scripts to repeat a manual execution without the agent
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

Each team has its own way of documenting (comments, subtasks with their own naming, separate validation issues, a test manager, wiki) and will keep adjusting it. That is why there are no hardcoded subtasks: the team declares in CONFIG what it documents, where and when it is offered, and the optional `qa-documenter` agent executes it in two steps (preview + OK).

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

### 9. The tag says whether it can be automated; the route, what will be done

`@auto-candidate` / `@possible-auto` / `@manual` describe the scenario. The **route** (`automate`, `manual-agent`, `manual-human`) is a team decision made at GATE_PLAN, and it lives in the plan. They are separate so that running something by hand today doesn't erase that it can be automated tomorrow.

### 10. No evidence, no `pass`

`qa-tester` drives the app like a human and saves a capture of each `Then`. A failure is repeated from a clean state before it is reported. The human approves the results by looking at the evidence, and only an approved report is published.

If a manual scenario will be repeated, the agent offers to save a **replay script**: next time it runs with one command, without spending another agent run. A green script with captures counts as `pass`; a red one is not a result, and the agent walks only that scenario by hand. It does not replace an automated test: it does not go through review or join the suite.

### 11. Tools are connected by capabilities

No skill knows how a particular test manager or driver works. `.qa/integrations/` stores, for each capability (create a case, report a result, capture to a file), the tool, command, endpoint or file this team uses. Whatever the tool does not offer has a defined alternative, and the report always stays in the repo.

## Getting started

In a repo with the package installed:

```
Set up the project for agentic testing.        → project-setup
Analyze PROJ-123 and follow the agentic testing flow.   → qa-orchestrate
AB-04 broke. Diagnose it; do not heal until I choose the class.
Group the failures of this run by cause: <path to the report>.
Build an attack plan for epic PROJ-10.
Run AB-01 by hand on the emulator.                      → qa-tester
Run the manual regression of checkout and report the execution.
Connect the test manager.                               → project-setup
```

See `ADOPTION.md` for step-by-step installation and [`USAGE-GUIDE.md`](USAGE-GUIDE.md) for day-to-day use: flow diagrams, what each step checks, reviewer rules, defect classes and what to do when something goes wrong. For a visual walkthrough, open [`interactive-guide.html`](interactive-guide.html) in a browser: a clickable pipeline map, one issue step by step and the tree for classifying a red test.
