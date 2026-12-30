# Usage guide — agentic testing

For the human (QA lead or QA) who brings this package into their project and uses it day to day. It explains what happens at each step, who does it, what gets checked, what gets produced and what the agent will ask you.

- **Installation and first run:** `ADOPTION.md`. This guide does not repeat it.
- **Principles and design decisions:** `README.md`.
- **Pipeline behavior for the agent** (states, transitions, gates, recommendations it can make to you): `skills/qa-orchestrate/references/pipeline.md`.

The diagrams are Mermaid: they render on GitHub and in the VS Code preview. To practice how to use it, with example conversations: `interactive-guide.html` (open it in a browser).

---

## 1. Overview

You talk only to the **coordinator** (the main session, skill `qa-orchestrate`). The coordinator dispatches subagents, shows you their handoffs and waits for your approval at each gate. No subagent decides or talks to you.

```mermaid
flowchart TD
    SETUP["project-setup: detect, decide, generate, validate"] --> IDLE["IDLE"]
    IDLE -->|"issue, ticket or PRD"| AN["Analysis: qa-explorer + navigate-reqs"]
    AN --> GA{"GATE_ANALYSIS"}
    GA -->|"gaps.md or corrections"| AN
    GA -->|"approved"| PL["Gherkin plan: qa-explorer + test-planning"]
    PL --> GP{"GATE_PLAN"}
    GP -->|"changes"| PL
    GP -->|"route automate"| CG["Codegen: qa-implementor + test-codegen"]
    GP -->|"manual routes only"| EX["Manual execution: qa-tester + manual-execution"]
    CG --> GC{"GATE_CODE: approach and diff"}
    GC -->|"corrections"| CG
    GC -->|"approved"| RV["Review: qa-reviewer + test-review"]
    RV --> GR{"GATE_REVIEW"}
    GR -->|"re-implement findings"| CG
    GR -->|"accepted, manual ones left"| EX
    GR -->|"accepted"| DONE["DONE"]
    EX --> GE{"GATE_EXECUTION"}
    GE -->|"repeat IDs"| EX
    GE -->|"wrong scenario"| PL
    GE -->|"approved"| DONE
    DONE -.->|"observed failure: CI, regression, old test"| RUN["Run with failures"]
    RUN --> DG["Diagnosis: qa-diagnostic + test-diagnose"]
    DG --> GD{"GATE_DIAGNOSE"}
    GD -->|"test-defect"| HL["Heal: qa-implementor + test-codegen heal mode"]
    HL --> GH{"GATE_HEAL"}
    GH -.->|"optional"| RH["REVIEW_HEAL"]
    GD -->|"scenario-defect"| PL
    GD -.->|"if the AC is wrong"| AN
    GD -->|"system-defect"| BUG["Bug: you decide. The test stays red"]
    GD -->|"infra"| ENV["Fix the environment and rerun"]
    GD -->|"undetermined"| HUM["You decide. Nobody touches code"]
```

Side flows: they are not pipeline phases and never start on their own.

```mermaid
flowchart LR
    subgraph BATCHDX["Batch diagnosis"]
        L1["Report of a run with N failures"] --> L2["diagnose-batch: groups by cause"]
        L2 --> L3{"GATE_DIAGNOSE per group"}
        L3 --> L4["One action per group"]
    end
    subgraph ATTACK["Attack plan: on request only"]
        A1["You ask for an epic attack plan"] --> A2["EXPLORE_ATTACK"]
        A2 --> A3{"GATE_ATTACK"}
        A3 --> A4["Each batch enters the normal pipeline"]
    end
    subgraph MANU["Manual execution on request"]
        E1["You ask to run scenarios or a plan's manual regression"] --> E2["qa-tester on the real app"]
        E2 --> E3{"GATE_EXECUTION"}
        E3 --> E4["Approved report; optional: publish it"]
    end
    subgraph DOCS["External documentation: optional"]
        D1["Offer at a gate or your request"] --> D2["document-preview"]
        D2 --> D3{"GATE_DOCUMENT"}
        D3 --> D4["document-run: only what was approved"]
    end
    subgraph MAINT["Configuration maintenance"]
        M1["The repo changed: folders, framework, tracker"] --> M2["project-setup in re-sync mode"]
        M3["You want to change a decision"] --> M4["project-setup in decision change mode"]
    end
```

| Flow | How it starts | Who | Gate |
|---|---|---|---|
| Pipeline | You give it an issue, ticket, PRD or text | Explorer → Implementor → Reviewer, and Tester for the manual part | One between each phase |
| Manual execution on request | "Run AB-01 by hand", "run the manual regression of X" | Tester | Results with evidence |
| Maintenance | A red test, a flake, a broken selector | Diagnostic → Implementor (heal) | Class and action; then the patch |
| Batch diagnosis | A run with several failures | Diagnostic | Class and action **per group** |
| Attack plan | Only if you ask for one for an epic | Explorer | Batches and order |
| Documentation | Offer at a gate (if CONFIG has it active) or your request | Documenter | Exact payload, destination by destination |
| Setup / re-sync / decision change | First time, repo change or decision change | Coordinator with `project-setup` | You confirm each block and each change |

---

### How each scenario is covered: the route

Automating is the default path. At GATE_PLAN you confirm the route of each scenario:

| Route | When it is proposed | Who |
|---|---|---|
| `automate` | `@auto-candidate`, and `@possible-auto` with what is missing noted | Implementor → Reviewer |
| `manual-agent` | `@manual` that the device driver reaches, or you decided not to automate it | Tester, on the real app |
| `manual-human` | The driver can't reach it (hardware, canvas, biometrics) or there is no connected driver | You, with the checklist the Tester prepares |

The route does not change the tag: an `@auto-candidate` you run by hand can be automated whenever you want. If a scenario turns out not to be viable during codegen, you are offered to move it to manual right there.

---

## 2. One issue end to end

```mermaid
sequenceDiagram
    actor P as Human
    participant C as Coordinator
    participant E as qa-explorer
    participant I as qa-implementor
    participant R as qa-reviewer
    participant T as qa-tester
    participant Q as Repo and .qa

    P->>C: Analyze PROJ-123
    C->>Q: Reads .qa/INDEX.md and .qa/CONFIG.md
    C->>E: TASK analysis
    E->>Q: analysis.md, CONTEXT.md and the domain INDEX.md
    E-->>C: handoff-analysis.md
    C->>P: GATE_ANALYSIS with summary, inferences and questions
    P->>C: Answers and approval
    Note over C: Writes Approved in the handoff. If the answer applies beyond this ID, records it in DECISIONS.md
    C->>E: TASK plan
    E->>Q: Plan, .feature files and indexes
    E-->>C: handoff-plan.md
    C->>P: GATE_PLAN with scenarios and automation tags
    P->>C: Approval
    C->>I: TASK codegen
    I-->>C: handoff-codegen.md with the Approach
    C->>P: GATE_CODE with the approach
    P->>C: Approval
    C->>I: TASK codegen with the approved approach
    I->>Q: Tests and the Code column of the domain index
    I-->>C: handoff-codegen-2.md with scenario to test map and run
    C->>P: GATE_CODE with the diff
    P->>C: Approval
    C->>R: TASK review in an isolated context
    R-->>C: Review markdown
    C->>Q: Saves handoff-review.md
    C->>P: GATE_REVIEW with status, findings and coverage
    P->>C: Accepts the report
    opt There are scenarios with a manual route
        C->>T: TASK execute
        T->>Q: Report, captures and checklist for the human
        T-->>C: handoff-execution.md
        C->>P: GATE_EXECUTION with results and evidence
        P->>C: Approves, asks to repeat or decides on each failure
    end
    opt CONFIG has an active destination for that moment
        C->>P: Offers to document. It is optional
    end
```

Notes:

- If the codegen dispatch carries `DIRECT: yes` (only if you approved it explicitly), the implementor does not stop at the approach and there is a single `handoff-codegen.md`.
- Each new round of the same phase uses the suffix `-2`, `-3`. An approved handoff is never overwritten.
- All handoffs live in `.qa/.tmp/<ID>/`, which is temporary and in `.gitignore`. They are only needed within a run in progress: to enter a phase later on, a versioned artifact (in `.qa/<domain>/` or in the feature and code roots) counts as approved.
- If you say "let's stop here", the coordinator stays in IDLE and dispatches nothing else.

---

## 3. Step by step

### 3.0 Setup — `project-setup`

| | |
|---|---|
| **Who** | The coordinator with the `project-setup` skill (no subagent) |
| **When** | `.qa/CONFIG.md` does not exist (initial setup), the repo changed (re-sync) or you want to change a decision |
| **Steps** | 1 Detect (writes nothing) → 2 Decide (interview by blocks) → 3 Generate → 4 Validate |
| **Checks (step 4)** | Each surface has an adapter (or uses the generic one); repo roots exist; the `.feature` routing covers every combination in use; mandatory conventions are not `TODO`; every CONFIG row cites an existing `D-NNN`; every decision has "Decided by"; the explorer has read tools, the documenter only those of active destinations and the diagnostic tracker read access only if decided; each surface with a driver opened the app and saved a capture; the test manager, if any, answered a read; `.qa/.tmp/` is in `.gitignore`; `INDEX.md` ≤ 100 lines and `CONFIG.md` ≤ 250 |
| **Produces** | `.qa/INDEX.md`, `.qa/CONFIG.md`, `.qa/DECISIONS.md`, `.qa/conventions/`, `.qa/integrations/` (devices and test manager, if declared), `.qa/<domain>/` (initial domains only), a `.gitignore` line, the `tools:` line of each agent (Claude Code), a section in `CLAUDE.md` or the rule `.cursor/rules/agentic-testing.mdc` |
| **Asks you** | To confirm the detection report; one decision block per message; OK to generate; diff and OK before touching an existing file |
| **Your options** | Adopt what was inferred, define it now, or "later" (stays `TODO` and is asked when a skill needs it) |

If the setup gets interrupted: "continue the setup from step N". What was decided is already in `DECISIONS.md` and is not asked again.

### 3.1 Analysis — `qa-explorer` + `navigate-reqs`

| | |
|---|---|
| **Receives** | Tracker ID or URL, pasted text, PRD, local file. With CONFIG: wiki (by epic) and design (MCP or screenshots), if declared |
| **Checks** | Quality gate: that it is clear what the system does, that scope is not unknown, that there is at least one inferable AC, that it is not several features not separated, that it does not depend on something technical that does not exist. Layer tag in the title if CONFIG defines one |
| **Marks** | Each inferred fact with its origin: `[inferred-domain]`, `[inferred-prompt]`, `[prd]`, `[design]`, `[design-screenshot]`, `[assume — confirm]`, `[pending — define]` |
| **Produces** | `.qa/.tmp/<ID>/analysis.md` (or only `gaps.md` if blocked), `.qa/<domain>/CONTEXT.md` ("Analyzed issues"), `.qa/<domain>/INDEX.md` ("Reference documentation"); new domain → its folder and a row in `.qa/INDEX.md`. Handoff: `handoff-analysis.md` |
| **Does not** | Write Gherkin or code, write to the tracker or wiki, silently create a new domain when there are similar candidates |
| **GATE_ANALYSIS** | "Do you approve the analysis so we move on to test-planning? Or do you answer the questions first?" |
| **Your options** | Approve · answer questions or correct (it gets re-dispatched) · if there is a `gaps.md`, moving on to planning is not offered: the answers are needed · accept or decline the documentation offer (if active) |

Special cases it will ask you about:

- **Layer tag scoped outside this repo:** `full` or `light` analysis (domain context only, no plan). No default.
- **Unclear domain:** if there are several candidates, it asks which one.
- **Wiki with several results:** it shows title, space and link, and asks which one applies.

### 3.2 Gherkin plan — `qa-explorer` + `test-planning`

| | |
|---|---|
| **Receives** | Approved, non-blocked analysis; the domain index; `CONTEXT.md`; when expanding, the chosen plan and its `.feature` files |
| **Checks first** | That the analysis exists; that it is not blocked (`gaps.md`); that it is not in light mode. If any fails, it stops. Exception: when correcting an already implemented test (e.g. a `scenario-defect`) without `analysis.md`, the source is the plan + the `.feature` files and it notes that in the handoff. Only a new issue requires analysis |
| **Decides with you** | Whether the issue expands an existing plan (same screen, actor and data) or is a new capability. It always proposes before creating |
| **Writing rules** | One Feature per main flow · Outline only for the same flow with 2–4 variants · scenarios as journeys, not loose test cases · Look & Feel does not generate a scenario · `Given` state, `When` action, `Then` observable result · CONFIG language |
| **Minimum coverage** | Happy path, literal unhappy paths, inferred unhappy paths with reasonable certainty, regression if the analysis flags it |
| **Tags** | `@<issue-ID> @<PREFIX>-<NN> @<domain>-<capability> @<type> @<scope> @<automation>` by default; CONFIG → "Gherkin tags" can map each role to the tags the repo already uses |
| **Produces** | `.feature` in `<root-folder>/<domain>/<story>.feature`; plan `.qa/<domain>/<capability>.md` (index and traceability, no Gherkin); `.qa/<domain>/INDEX.md` (capability, prefix and next NN); `CONTEXT.md` (Plan column). Handoff: `handoff-plan.md` |
| **GATE_PLAN** | "Do you approve the plan and the routes? Does any tag, scenario or route change?" |
| **Your options** | Approve · change automation tags · change a scenario's route · request scenario changes (it gets re-dispatched) · accept or decline documenting the scenarios |

Automation tag:

| Tag | When | What happens in codegen |
|---|---|---|
| `@auto-candidate` | Deterministic with the current data and environment | Implemented |
| `@possible-auto` | Deterministic if the data or mock is prepared | Implemented only with your OK; the plan says what is missing |
| `@manual` | Hardware, native permissions, non-simulable preconditions, or no framework for its scope | Not implemented: the Tester or a human runs it (3.10) |
| (none) | Look & Feel | No scenario is generated |

The **domain E2E** is only built if you ask for it ("generate the E2E for checkout"). If any issue of the flow is missing, it stays `⏳ Blocked` in `<capability>-e2e.md`.

### 3.3 Codegen — `qa-implementor` + `test-codegen`

| | |
|---|---|
| **Receives** | Approved plan, `.feature` files of the IDs, analysis, conventions listed in CONFIG, existing code found by grep |
| **First: Approach** | Resolved framework, files to create or edit, page objects and helpers to reuse, data strategy, IDs to implement and those left out. It stops there unless the dispatch carries `DIRECT: yes` |
| **Layers** | Framework adapter (always) → `.qa/conventions/` (always) → deep patterns (only to create something the repo does not have yet) |
| **Precedence** | What you approved in this run > `.qa/conventions/` > CONFIG > adapter > patterns |
| **Rules** | One scenario = one test · `Then` as an observable assertion · selectors in the page / screen object · independent tests · zero fixed waits · no secrets or real data · scenario ID in the test title or tag · does not implement `@manual` or manual routes · does not add cases |
| **Selectors** | If there is a verified driver, it reads them from the real app. If not, it notes which ones it could not confirm |
| **Checks afterwards** | Runs only the slice it wrote. If there is red, it classifies it (see section 5); it does not touch the `.feature` or loosen the `Then` |
| **Produces** | Test code; "Code" column in `.qa/<domain>/INDEX.md`. Handoff: `handoff-codegen.md` with scenario → test map, command and result |
| **GATE_CODE (approach)** | "Do we proceed with this implementation?" |
| **GATE_CODE (diff)** | "Do you approve the diff so I pass it to the reviewer?" |
| **Your options** | Approve · correct the approach · authorize `@possible-auto` · request diff changes · on a red with an unclear class, the coordinator dispatches a diagnosis instead of a heal |

If CONFIG says `gherkin-only`, there is no code to generate: the scenarios go to manual execution.

### 3.4 Review — `qa-reviewer` + `test-review`

Runs in a different context window. The agent that implemented never reviews. Read-only: the coordinator saves its handoff. The full rules are in section 4.

| | |
|---|---|
| **Receives** | Analysis, plan, `.feature` files of the IDs, codegen handoff (as an index, not as proof), real code, conventions, run output. Without a plan it stops; without the analysis of an already implemented test (REVIEW_HEAL, maintenance) it uses plan + `.feature` and notes it |
| **Checks** | Scenario-by-scenario coverage, fidelity to the story, practices, that the slice runs |
| **Produces** | `handoff-review.md` with status, findings, coverage and run |
| **GATE_REVIEW** | "Do you accept the report? Do we re-implement findings X, Y?" |
| **Your options** | Accept · ask to re-implement findings (back to codegen) · on reds, decide according to the class |

### 3.5 Diagnosis — `qa-diagnostic` + `test-diagnose`

Not a pipeline phase. It comes in only on an observed failure or a maintenance request. Read-only, does not heal.

| | |
|---|---|
| **Receives** | Scenario ID, test path, failing command, log |
| **Checks** | Finds `.feature` and test by grep · reproduces with the smallest slice · applies the three questions (section 5) · if in doubt between system and test and there is a driver, walks the scenario by hand · if it could be data missing from the environment, verifies that before blaming the product |
| **Produces** | `handoff-diagnose.md` (saved by the coordinator) with status (`ready` / `blocked`), result (`reproduced` / `not-reproduced` / `could-not-run`), class, suggested action, command, real excerpt, evidence and, only for `test-defect`, the minimal proposed patch |
| **GATE_DIAGNOSE** | "Do you confirm the class and the action? Without this, no code or Gherkin is touched." |
| **Your options** | Confirm · change the class or the action · `system-defect`: decide whether a bug is opened · `scenario-defect`: back to the plan (or the analysis) · `infra`: fix the environment |

If the test passes when reproduced, the result is `not-reproduced`: **it is not a class**. It is reported (suspected flake if the log said otherwise) and closed, unless you ask to repeat. A flake that wasn't observed doesn't get healed.

### 3.6 Batch diagnosis — `qa-diagnostic` + `test-diagnose/references/batch.md`

| | |
|---|---|
| **Receives** | Result of a run (JUnit XML, runner JSON, CI log or console). Optional: the groups of the previous run to compare |
| **Checks** | Inventory (passed / failed / skipped with reason) → did almost everything fail the same way at the same point? then it is an `infra` group and it does not go test by test → groups by failure signature → reproduces one representative per group |
| **Rules** | One group = one cause · the grouping is preliminary until your OK · without evidence, the group is `undetermined` · compare with the previous run only if requested |
| **Produces** | `## Groups` section inside `.qa/.tmp/<run-ID>/handoff-diagnose.md` (no separate file), with groups `G1`, `G2`… and their class, one-line cause, tests, representative reproduced and action; per group, one explanation for the business and one technical. If the team decided so in the setup, it also notes matching open bugs from the tracker. A per-group slice uses `handoff-diagnose-G1.md` |
| **GATE_DIAGNOSE (batch)** | "Do you confirm the groups, classes and actions? You can approve per group." |
| **Afterwards** | One action per group: `test-defect` → one heal per group · `scenario-defect` → plan of the group's IDs · `system-defect` → bug (optionally documented) · `infra` → rerun when the environment is fine |

### 3.7 Heal — `qa-implementor` + `test-codegen` (heal mode)

| | |
|---|---|
| **Requires** | Approved diagnosis with class `test-defect` and action `heal-test`. Without it there is no heal |
| **Scope** | Only the approved patch: selector, wait, fixture. Minimal and reversible. "Rewrite the flow" is not heal: it is new codegen |
| **Produces** | `handoff-heal.md` and the patch |
| **GATE_HEAL** | "Was the .feature touched?: no" · "Do you approve the heal? Do you want a review of the patch?" |
| **Your options** | Approve · request REVIEW_HEAL (review of the patch, handoff `handoff-review-N.md` with the next free suffix) · reject if the `.feature` was touched without a `scenario-defect` approved separately |

### 3.8 Attack plan — `qa-explorer` + `test-planning/references/attack-plan.md`

Only if you ask for it explicitly ("build an attack plan for epic X"). The agent never proposes it.

| | |
|---|---|
| **Receives** | List of the epic's stories, domain index and `CONTEXT.md`, the epic's design or wiki if CONFIG declares them |
| **Produces** | `.qa/<domain>/attack-plan.md`: story map, batches (one batch = one capability), order, dependencies, doubts and tracking table. **No scenarios**. Handoff: `handoff-attack-plan.md` |
| **GATE_ATTACK** | "Do you approve the batches and the order? Do we start with batch 1?" |
| **Afterwards** | Each batch goes through the normal pipeline, issue by issue. The coordinator updates the tracking table when each gate of each batch closes |

### 3.9 External documentation — `qa-documenter` + `qa-document`

Optional. Only offered if CONFIG → "External documentation" has an active destination for that moment, or if you ask.

```mermaid
flowchart LR
    O["Offer at a gate or your request"] --> PV["document-preview: builds the payload, writes nothing"]
    PV --> G{"GATE_DOCUMENT"}
    G -->|"yes, by number"| RN["document-run: writes only what was approved"]
    G -->|"change X"| PV
    G -->|"no"| STOP["Not documented"]
    RN --> REG["Keys and links in CONTEXT.md, Documented in column"]
```

| | |
|---|---|
| **What gets documented** | Analysis, scenarios, manual execution (only an approved report), automated run, bug (a confirmed `system-defect`) |
| **Where** | Tracker (comment, subtask with the name the team uses, linked issue, field), test manager (test case, execution with one result per case), wiki (page), export file |
| **Test manager** | Any: `.qa/integrations/test-manager.md` says how each operation is done in yours. The first publication is a single case, so you can see how it looks. Each case's key is stored in the plan's "Case" column and prevents duplicates |
| **Checks in the preview** | Whether what it will create already exists; if so, the action is update |
| **GATE_DOCUMENT** | "Shall I write it? (yes / no / change X)" |
| **Rules** | An OK is valid for the payload you saw. It does not document a blocked analysis or a plan without scenarios for the issue. It does not delete or overwrite what humans wrote. Without write access, the destination becomes an export file |

### 3.10 Manual execution — `qa-tester` + `manual-execution`

The agent walks through the real app the way a human would. It comes in after the review (or straight from the plan, if there is nothing to automate), or when you ask for it.

| | |
|---|---|
| **Receives** | Approved IDs with a manual route, or the ones you asked for; plan; `.feature`; `.qa/integrations/device.md` |
| **Checks first** | That the environment is allowed (production never), which version is being tested, and that a trial capture ends up on disk |
| **How it runs** | Prepares the `Given` and checks it · does the `When` through the interface, without shortcuts · waits for and observes each `Then`, with a capture · repeats every failure once from a clean state |
| **Result** | `pass` (every `Then` observed, with evidence) · `fail` (the product showed something else) · `blocked` (it could not get there: driver, data, environment or action without OK) · `not-run` |
| **If it fails** | Proposes `system-defect`, `scenario-defect` or `undetermined`. If it passed on the repetition, it stays as an intermittent failure: it is not rounded up to `pass` |
| **Produces** | Versioned report in `.qa/<domain>/executions/`, captures in the evidence folder, checklist for what a human runs, selectors seen, to automate later, and the replay scripts you approve. Handoff: `handoff-execution.md` |
| **Does not** | Automated tests, changes to the `.feature` or the plan, publishing results, "need prior OK" actions without your OK |
| **GATE_EXECUTION** | "Do you approve the results? Do we repeat any? What do we do with each failure?" |
| **Your options** | Approve · repeat IDs · decide on a bug, fix the scenario or dismiss · report what you ran yourself ("AB-07 passed") · save a replay script to repeat it without the agent · accept or decline reporting it in the test manager |

Approve by looking at the captures, not just the summary: it is the only check on what the agent says it saw.

**Repeating without spending another agent run.** When it finishes, the agent tells you which scenarios can be repeated with a script and offers to save it. Before saving it, the agent runs it, checks that its captures show the same thing and that it goes red if the result changes.

- Next time you ask for those scenarios, the coordinator runs the script with one command, without dispatching the Tester. Green, with captures, is a `pass`. Red is not a result: the agent walks only that scenario by hand and tells you whether the product or the script failed.
- You can also run them yourself and spend nothing: the command is in `.qa/integrations/device.md`. There is no report that way.
- If the scenario changed in the `.feature`, the script is outdated and the scenario is walked by hand again.
- It can't be saved if something has to be judged by eye, if there are no stable selectors, if it spends single-use data or if it performs an action that needs an OK.
- A replay script is not an automated test: it does not go through review or join the suite. If you want it there, ask "Automate AB-04".

---

## 4. Reviewer rules

`qa-reviewer` with the `test-review` skill. It reads the real files: the implementor's handoff is an index, not proof.

### 4.1 Coverage, scenario by scenario

For each `@auto-candidate` (or authorized `@possible-auto`) scenario:

| # | Question | Result |
|---|---|---|
| 1 | Is there a test with that ID? | `covers` / `partial` / `not-covered` |
| 2 | Is the Given materialized (fixture, seed, API setup) and not assumed? | |
| 3 | Does the When execute the actor's action and not a similar one? | |
| 4 | Does the Then observe the Gherkin result and not a proxy? | |
| 5 | Is the related AC exercised? | |

`@manual` and manual routes are not penalized for having no code. It is penalized if someone implemented it wrong, or if an `@auto-candidate` was left unimplemented without a note.

### 4.2 Fidelity to the story

| Situation | How it is treated |
|---|---|
| The analysis happy path is missing | Finding |
| Literal unhappy paths are missing | Finding |
| Inferences are missing | Mentioned; not critical unless you approved them as mandatory |
| Regression listed and not covered | major |
| Requirements not in the analysis, plan or AC | Not invented |

### 4.3 Practices (failing is major unless CONFIG allows it)

| Check |
|---|
| Selectors outside the page / screen object or the locators module |
| Fixed waits |
| Order dependency between tests |
| Production data or secrets |
| Duplication of a helper that already existed |
| Test that does not run with the documented command |
| Forgotten `.only` / `skip` / `xit` |
| Empty assertion or `expect(true)` |
| Scenario silently rewritten to fit the code |
| Skip / xfail on a Then that documents an AC |
| Violation of a mandatory convention from `.qa/conventions/` |
| Scenario ID missing from the test title or tag |

### 4.4 Severity and status

| Severity | When |
|---|---|
| critical | Approved scenario without a test, assertion that doesn't observe the Then, test that doesn't run, or `.feature`/Then altered to hide a `system-defect` |
| major | Convention or data violation, evident flakiness, scenario half covered |
| minor | Naming, minor duplication, comments |

| Status | Criterion |
|---|---|
| `approved` | Zero critical, zero major |
| `approved-with-minors` | Only minors |
| `changes-required` | Any critical or major |

Each finding comes with a concrete request (file and line), not "improve the assertions".

### 4.5 Run and reds

It runs the slice if the environment allows it. If it did not run, it says so (`not-run`): it does not assume green.

| Red | Class | Reviewer's request |
|---|---|---|
| The product does not meet the approved Then | `system-defect` | That you decide bug or rethink. Forbidden to ask for the scenario to change |
| The Then does not match the AC or the analysis | `scenario-defect` | Back to the Explorer |
| Locator, wait, fixture, page object | `test-defect` | Diagnostic + heal, without rewriting the Feature |
| Could not execute | `infra` | — |

### 4.6 What the reviewer never does

- Edit code or Gherkin.
- Give credit for "good structure" if a Then is missing.
- Ask for Look & Feel changes the plan omitted on purpose.
- Suggest loosening an assertion on a `system-defect`.

---

## 5. Defect classes

Every red is classified. A product defect is never hidden by adjusting the scenario.

```mermaid
flowchart TD
    START["Red test"] --> REP{"Does it reproduce with the smallest slice?"}
    REP -->|"passes now"| NR["Result not-reproduced: no class, reported and closed"]
    REP -->|"cannot run"| INF["infra"]
    REP -->|"fails"| Q1{"Question 1: Does the Then describe what the AC or approved scenario asks for?"}
    Q1 -->|"no"| DE["scenario-defect"]
    Q1 -->|"yes"| Q2{"Question 2: Does the test really exercise that Then?"}
    Q2 -->|"no"| DT["test-defect"]
    Q2 -->|"yes"| Q3{"Question 3: Does the product do what the Then asks?"}
    Q3 -->|"no"| DS["system-defect"]
    Q3 -->|"yes and it still fails"| DT2["test-defect: wait, timing, dirty state"]
    Q3 -->|"doubt"| MAN{"Is there a driver? Walk it by hand"}
    MAN -->|"works by hand"| DT
    MAN -->|"also fails by hand"| DS
    MAN -->|"can't be separated"| IND["undetermined"]
```

| Class | The test | The scenario | The product | Suggested action | Who follows | Forbidden |
|---|---|---|---|---|---|---|
| `system-defect` | right | right | wrong | `open-bug` | You decide (and optionally it gets documented). The test stays red | Changing the Then, relaxing the assertion, skip / xfail |
| `scenario-defect` | right or irrelevant | wrong | ? | `fix-scenario` | Explorer: plan (or analysis if the AC is wrong) | Fixing it in the code "as if the product were right" |
| `test-defect` | wrong | right | right | `heal-test` | Implementor in heal mode, after your OK | Disguising it as a bug or a scenario change |
| `infra` | could not run | — | — | `do-nothing` | You fix the environment | Diagnosing test by test |
| `undetermined` | — | — | not enough evidence | `human-decides` | Nothing is acted on: the coordinator shows the evidence and you decide | Choosing heal "just in case" |

Exception in codegen: if the `test-defect` is an obvious error in code the implementor just wrote, it fixes it itself. If it is code that already existed, it escalates to diagnosis.

---

## 6. How agents load context

`.qa/` has indexes **for agents**: each agent loads only what its task needs, so the system scales to dozens of domains.

```mermaid
flowchart TD
    ROOT[".qa/INDEX.md: one row per domain, roots, grep recipes, what to load per task"] --> DOM[".qa/domain/INDEX.md: capabilities, prefixes and next NN, reference docs"]
    ROOT --> CFG[".qa/CONFIG.md: current configuration"]
    CFG -.->|"cites D-NNN"| DEC[".qa/DECISIONS.md: log with owner"]
    DOM --> CTX[".qa/domain/CONTEXT.md: analysis and plan only"]
    DOM --> PLAN[".qa/domain/capability.md: plan and traceability"]
    ROOT --> INT[".qa/integrations/: devices and test manager"]
    DOM --> EXE[".qa/domain/executions/: manual execution reports"]
    PLAN --> FEAT[".feature files: source of truth for Gherkin"]
    FEAT -.->|"grep the scenario ID"| CODE["Test code"]
    CTX -.->|"when compacting"| HIST[".qa/domain/HISTORY.md"]
```

What can be searched by tag is not indexed by hand:

| Question | How the agent answers it |
|---|---|
| Which scenarios cover issue X? | `grep` for `@X` in the `.feature` files |
| Where is AB-01 implemented? | `grep` for `AB-01` in the test code |
| Which plan does AB-01 belong to? | Prefix `AB` → `.qa/INDEX.md` → domain index → plan |
| Everything in a plan? | `grep` for `@<domain>-<capability>` in the `.feature` files |
| Is there a decision about Y? | `grep` in `.qa/DECISIONS.md` |

What to load per task:

| Task | Load | Do not load |
|---|---|---|
| Analysis | `INDEX.md` → domain index → `CONTEXT.md` | plans, features, code |
| Plan | domain index → the chosen plan → its `.feature` files | other plans, other domains (except "Relationships") |
| Attack plan | domain index → `CONTEXT.md` | features, code |
| Codegen / heal | the plan → `.feature` files of the IDs → conventions → existing code by grep | CONTEXT, other plans |
| Review | analysis → plan → `.feature` files of the IDs → code by grep | other domains |
| Manual execution | the plan → `.feature` files of the IDs → `integrations/device.md` | CONTEXT, code, other plans |
| Diagnosis | grep the ID → `.feature` + test → plan if needed | CONTEXT |
| Documentation | only the artifact to document, and `integrations/test-manager.md` if it is the destination | everything else |

Budgets (when exceeded, compact: what is no longer current goes to `HISTORY.md` or `DECISIONS.md` and a pointer stays; never delete without moving):

| File | Maximum |
|---|---|
| `.qa/INDEX.md` | 100 lines |
| `.qa/<domain>/INDEX.md` | 150 lines |
| `.qa/<domain>/CONTEXT.md` | 300 lines |
| Plan `.qa/<domain>/<capability>.md` | 300 lines |
| `.qa/CONFIG.md` | 250 lines |

The coordinator does not forward the whole thread either: each dispatch says what to load (`LOAD`), what you approved and which questions you already answered.

---

## 7. Decisions

No team preference has a hidden default. The agent detects, proposes and asks; the team decides.

### 7.1 What the team decides in the setup

| Block | What is decided |
|---|---|
| 1. Identity | Scenario language, product name, default ticket prefix |
| 2. Tracker and sources | Tracker and access; whether the diagnosis can read the tracker to cross-check open bugs (proposal: no); wiki, design, product repo, API contracts; issues split by layer |
| 3. Test layout | Per surface: framework, `.feature` and code paths, command; routing of automatable and manual files |
| 4. Initial domains | Optional: business areas in kebab-case |
| 5. House conventions | `naming`, `folders`, `selectors`, `data`, `waits`, `comments`: adopt what was inferred, define, or leave for later; whether they are mandatory |
| 6. Environments and execution | Environments, whether the agent's environment can run tests, preconditions, whether the slice runs in codegen and review. Manual execution: driver and device per surface, allowed environments, test accounts, actions that need OK, default route, where the evidence goes |
| 7. Automation and IDs | Automation tags, Look & Feel rule, ID rule and what counts as "uploaded" |
| 8. External documentation | What, where, how and when it is offered. Empty = the agent offers nothing. Test manager: which one and how it is accessed, or leave it for later |

### 7.2 How it gets recorded

```mermaid
flowchart LR
    ANS["Your answer in the setup or at a gate"] --> Q{"Does it apply beyond this ID?"}
    Q -->|"no"| H["Stays in the handoff of the ID"]
    Q -->|"yes"| D["New entry in DECISIONS.md with your name"]
    D --> C["CONFIG or the convention is updated and cites the D-NNN"]
```

- `DECISIONS.md` only grows. Each entry: date, title, **Decided by**, scope, decision, why, replaces, impacts, origin.
- The owner is the human interacting with the agent (resolved with `git config user.name` or asked, once per session). An agent is never the owner: without a human, it is an open question.
- `CONFIG.md` and `conventions/` describe only the current state and cite the `D-NNN`.

### 7.3 How to change a decision

Tell the coordinator: "Let's change the decision on <topic>". `project-setup` enters decision change mode: it repeats only the affected block, adds a new entry with `Replaces: D-NNN` and updates CONFIG or the convention. Old entries are not edited.

If what changed is the repo (folders, frameworks, tracker), ask for a re-sync: it detects differences and proposes only the changes, with an OK per change.

---

## 8. What to do if…

For "where each symptom gets fixed" in the configuration, see `ADOPTION.md` §4. This table says what to ask the coordinator.

| Situation | What to do |
|---|---|
| The analysis came back blocked (`gaps.md`) | Get answers to the questions in `gaps.md` and ask for the analysis again. Planning is not possible |
| The issue has several features not separated | It is a critical gap: clarify or separate the scope before continuing |
| The issue touches two domains | It can be split into two plans; confirm the split at the gate |
| The handoff has inferences or `[assume — confirm]` | Confirm or correct them at the gate. An inference never becomes a fact |
| A scenario ended up `@possible-auto` | Check in the plan which data or mock would make it `@auto-candidate`; authorize its implementation or leave it out |
| The issue asks for "same as the design" | Look & Feel does not generate a scenario. If it was put in Gherkin, reject it at the gate |
| An old test fails and its `analysis.md` no longer exists | That is normal: `.qa/.tmp/` is temporary. For maintenance the source is the plan + the `.feature` files; only a new issue requires analysis |
| A test went red in CI | "<ID> broke. Diagnose it; do not heal until I choose the class." |
| Half the suite failed | "Group the failures of this run by cause: <report>." Decide per group |
| Almost everything failed at the first step | It is `infra`: fix the environment and rerun |
| The agent proposes healing something that looks like a bug | Reject: with doubt between system and test, the class is `undetermined` |
| A red "was fixed" by changing the Then | Reject the handoff: it is a `system-defect` or a `scenario-defect` |
| The review says `not-run` | It is not green. Check CONFIG → "Environments and execution" (can the agent's environment run tests?) or run it yourself |
| The same kind of `test-defect` keeps repeating (selectors, waits) | "Let's change the decision on selectors / waits": define the convention and mark it mandatory |
| Codegen warns that a mandatory convention is `TODO` | Define it (decision change) or unmark it as mandatory |
| A CONFIG field says `TODO` and the agent asks | Answer it; if it applies in general, it becomes a decision and CONFIG is updated |
| A design or wiki MCP returns a permissions error | The configuration does not match the real access: review the decision (for example, design via screenshots) |
| Folders, framework or tracker changed | `project-setup` re-sync |
| `CONTEXT.md` or another index went over its budget | Ask to compact: what is no longer current goes to `HISTORY.md` with a pointer |
| `CONFIG.md` grows with history | Move the history to `DECISIONS.md` |
| The repo has a `.qa/` from the previous version | Run the setup: it proposes the migration domain by domain |
| A whole epic needs to be tackled | Ask for an attack plan. The agent does not propose it on its own |
| You want the full E2E flow of a domain | "Generate the E2E for <domain>" |
| You will repeat a manual execution often | "Save the replay of AB-04." The next run uses it without walking the app step by step |
| You want it walked by hand even though there is a script | "Run AB-04 by hand, without the script." |
| You don't want to automate a scenario | Change its route at GATE_PLAN or GATE_CODE: "run AB-04 by hand". The tag stays as it was |
| You want to automate something that was being run by hand | "Automate AB-04." The selectors the Tester noted are a starting point |
| The agent does not use the browser or the emulator | Check `.qa/integrations/device.md`. If it is `not connected`: "Connect the emulator." |
| The manual execution ended up `blocked` | It is not a product failure: resolve the reason (driver, data, environment or OK) and ask to repeat only that ID |
| A manual failure is `intermittent` | Ask to repeat it as many times as needed before opening a bug. The agent does not count it as `pass` |
| The team switched test managers | "Connect the test manager": the profile is rebuilt. The old keys in the "Case" column need a review |
| You want to document in the tracker or test manager | "Document <artifact> in <destination>". You will see the payload before anything is written |

### Phrases the coordinator recognizes

| To | Say |
|---|---|
| Set up | "Set up the project for agentic testing." |
| Start an issue | "Analyze PROJ-123 and follow the agentic testing flow." |
| Plan | "Build the plan" · "add it to the <capability> plan" |
| Code | "Implement the scenarios" (if you do not want the approach gate, approve that explicitly: the coordinator dispatches with `DIRECT: yes`) |
| Review | "Review what was generated." |
| Manual execution | "Run AB-01 by hand" · "run the manual regression of <plan>" · "AB-07 passed" · "save the replay of AB-01" |
| Connect a tool | "Connect the test manager" · "connect the emulator" |
| Maintenance | "This test broke" · "diagnose the red" · "group the failures of this run" |
| Attack plan | "Build an attack plan for epic X." |
| Document | "Document this in <destination>." |
| Change a decision | "Let's change the decision on <topic>." |
| Stop | "Let's stop here." |

---

## 9. Glossary

| Term | Meaning |
|---|---|
| Coordinator | The main session with the `qa-orchestrate` skill. The only one that talks to you |
| Subagent | `qa-explorer`, `qa-implementor`, `qa-reviewer`, `qa-tester`, `qa-diagnostic`, `qa-documenter`. They work in their own context and return a handoff |
| Gate | Point where the flow stops until you approve, correct or answer |
| Handoff | File `.qa/.tmp/<ID>/handoff-<phase>.md` with what was done, what was inferred and the open questions |
| Dispatch | The coordinator's message to a subagent: TASK, ID, LOAD, APPROVED, QUESTIONS, CONSTRAINTS |
| Domain | Business area (`checkout`, not `api-orders`). Folder `.qa/<domain>/` |
| Capability / plan | Group of stories that share screen, actor and data. File `.qa/<domain>/<capability>.md`, no Gherkin |
| Story | What a `.feature` covers: folder = domain, file = story |
| Scenario ID | `@<PREFIX>-<NN>`, stable. An ID uploaded to a tracker or test manager is retired |
| Route | How a scenario is covered: `automate`, `manual-agent` or `manual-human`. You decide it; it does not change the tag |
| Driver | The tool the agent uses to open and use the app: a browser or device MCP, a CLI or an HTTP client |
| Evidence | Capture or response saved to a file that shows what was observed in a `Then` |
| Execution report | Versioned record of a manual run. `draft` until you approve it |
| Replay script | File that repeats a manual execution with one command, without the agent. `.qa/<domain>/replays/<scenario-ID>` |
| Slice | The minimal subset of tests that is run (the dispatch IDs), never the whole suite by default |
| Approach | What the implementor proposes before writing code |
| Heal | Minimal patch for an approved `test-defect`. It never changes the scenario |
| Light mode | Analysis of an issue whose layer is tested outside the repo: domain context only, no plan |
| Critical gap | A gap that blocks the analysis and produces `gaps.md` |
| Inference | A fact not in the issue, marked with its origin until you confirm it |
| House convention | A `.qa/conventions/` rule that wins over the framework adapter |
| Adapter | Short per-framework guide used by `test-codegen` |
| Re-sync | `project-setup` mode for when the repo changed |
