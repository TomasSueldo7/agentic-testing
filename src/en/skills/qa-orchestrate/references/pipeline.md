# Pipeline — coordinator behavior

Reference for `qa-orchestrate`. When to read it: when starting a QA session, on a doubtful transition, before entering a phase midway, and before recommending something to the human. It does not replace `SKILL.md` (dispatch, handoffs, gate texts) or `flows.md` (alternative flows): it summarizes them as a state machine.

Conventions: `H` = human. `HO` = handoff `.qa/.tmp/<ID>/handoff-<phase>.md`. "Approved" = line `Approved: <date> by <human>` written by the coordinator in the HO.

---

## 1. States

| State | Type | Agent + skill | TASK | Entry condition | Output | HO |
|---|---|---|---|---|---|---|
| SETUP | work | coordinator + `project-setup` | — | `.qa/CONFIG.md` does not exist, or re-sync, or decision change | `.qa/` generated or updated, new D-NNN | — |
| IDLE | rest | — | — | CONFIG exists; human identified | — | — |
| EXPLORE_ANALYSIS | work | `qa-explorer` + `navigate-reqs` | `analysis` | Issue/ticket/PRD/text input | `analysis.md` or `gaps.md`; domain updated | `handoff-analysis.md` |
| GATE_ANALYSIS | gate | H | — | Analysis HO | Approved / answers / corrections | — |
| EXPLORE_PLAN | work | `qa-explorer` + `test-planning` | `plan` | `analysis.md` approved, no `gaps.md`, not light. Correction of an already implemented test without analysis: plan + `.feature` | `.feature`, plan, indexes | `handoff-plan.md` |
| GATE_PLAN | gate | H | — | Plan HO | Approved / tag, scenario or route changes | — |
| IMPLEMENT | work | `qa-implementor` + `test-codegen` | `codegen` | Plan approved with IDs on route `automate`; CONFIG ≠ `gherkin-only` | Approach; then code + "Code" column (direct if `DIRECT: yes`) | `handoff-codegen.md` |
| GATE_CODE | gate (2 steps) | H | — | HO with Status `approach` or `implemented` / `red-reported` | Approach approved → IMPLEMENT; diff approved → REVIEW | — |
| REVIEW | work | `qa-reviewer` + `test-review` | `review` | Diff approved; plan exists; analysis, or plan + `.feature` if the test was already implemented | Status `approved` / `approved-with-minors` / `changes-required` (coordinator saves the HO) | `handoff-review.md` |
| GATE_REVIEW | gate | H | — | Review HO | Accepted / re-implement findings | — |
| EXECUTE | work | `qa-tester` + `manual-execution` | `execute` / `save-replay` | Approved scenarios with route `manual-agent` or `manual-human`, or explicit request from H. First you run any replay scripts yourself (`flows.md` §5). Driver verified in `device.md` (no driver: checklist only) | Report in `draft`, evidence, checklist for H if any | `handoff-execution.md` |
| GATE_EXECUTION | gate | H | — | Execution HO | Results approved / repeat IDs / action per failure / replay scripts to save | — |
| DONE | terminal | — | — | Every route in the plan closed: review accepted and execution approved, whichever apply | — | — |
| DIAGNOSE | work | `qa-diagnostic` + `test-diagnose` | `diagnose` / `diagnose-batch` | Observed failure or maintenance request | Status, result, class + action (batch: `## Groups` section) | `handoff-diagnose.md` (coordinator); per-group slice `handoff-diagnose-G1.md` |
| GATE_DIAGNOSE | gate (per group in batch) | H | — | Diagnosis HO | Class and action confirmed | — |
| HEAL | work | `qa-implementor` + `test-codegen` heal mode | `heal` | Approved diagnosis: `test-defect` + `heal-test` | Minimal patch | `handoff-heal.md` |
| GATE_HEAL | gate | H | — | Heal HO | Approved / review of the patch | — |
| REVIEW_HEAL | work (optional) | `qa-reviewer` + `test-review` | `review` | H asked for a patch review at GATE_HEAL | Status | `handoff-review-N.md` (next free suffix) |
| EXPLORE_ATTACK | work | `qa-explorer` + `test-planning` (`attack-plan.md`) | `attack-plan` | Explicit request from H | `.qa/<domain>/attack-plan.md` | `handoff-attack-plan.md` |
| GATE_ATTACK | gate | H | — | Attack plan HO | Batches and order approved | — |
| DOCUMENT_PREVIEW | work | `qa-documenter` + `qa-document` | `document-preview` | Offer accepted at a gate or request from H | Payload per destination, nothing written | `handoff-document.md` |
| GATE_DOCUMENT | gate | H | — | Preview HO | OK per payload / changes / no | — |
| DOCUMENT_RUN | work | `qa-documenter` + `qa-document` | `document-run` | Approved payload, identical to the preview | Keys and links; "Documented in" | `handoff-document.md` (+ Result) |

---

## 2. Transitions

### 2.1 Pipeline

| From | Event / condition | To | Coordinator action |
|---|---|---|---|
| (start) | `.qa/CONFIG.md` does not exist | SETUP | Load `project-setup` and stop the QA flow |
| (start) | CONFIG exists | IDLE | Read `.qa/INDEX.md` + CONFIG; resolve the owner once |
| IDLE | Requirement ID, URL or text | EXPLORE_ANALYSIS | Dispatch with `LOAD`: config + domain index + CONTEXT |
| EXPLORE_ANALYSIS | HO ready | GATE_ANALYSIS | Show summary, inferences, numbered questions |
| GATE_ANALYSIS | `gaps.md` exists | GATE_ANALYSIS (wait) | Do not offer planning. Wait for answers; re-dispatch analysis |
| GATE_ANALYSIS | H corrects or answers | EXPLORE_ANALYSIS | Re-dispatch with answers in `APPROVED BY THE HUMAN` / `ANSWERED QUESTIONS` |
| GATE_ANALYSIS | H approves; `light` analysis | IDLE | No plan for that ID |
| GATE_ANALYSIS | H approves | EXPLORE_PLAN | Write Approved in the HO; record D-NNN if applicable |
| EXPLORE_PLAN | HO ready | GATE_PLAN | Show plan, features, count per tag, tags to confirm, proposed route per ID |
| GATE_PLAN | H changes tags or scenarios | EXPLORE_PLAN | Re-dispatch with corrections |
| GATE_PLAN | H changes only a route | GATE_PLAN | Update the "Route" column yourself. If the framework executes the `.feature` files, re-dispatch EXPLORE_PLAN to move the scenario |
| GATE_PLAN | H approves; no ID on route `automate` | EXECUTE | Write Approved; dispatch with both ID lists |
| GATE_PLAN | H approves; there are IDs on route `automate` | IMPLEMENT | Write Approved; pass authorized `@possible-auto`; `DIRECT: yes` only if H explicitly approved it |
| IMPLEMENT | HO with Status `approach` | GATE_CODE (approach) | Show framework, files, data |
| GATE_CODE (approach) | H approves | IMPLEMENT | Re-dispatch with the approved approach (HO suffix `-2`) |
| IMPLEMENT | HO with Status `implemented` / `red-reported` | GATE_CODE (diff) | Show code, covered, left out |
| IMPLEMENT | HO with Status `blocked` | GATE_CODE | Show questions; do not reinterpret the Gherkin. If the scenario is not viable to automate, offer the manual route |
| GATE_CODE | H moves IDs to a manual route | same gate | Update the "Route" column; they run in EXECUTE |
| GATE_CODE (diff) | Red with unclear class | DIAGNOSE | Dispatch `qa-diagnostic` **instead of** heal |
| GATE_CODE (diff) | H approves | REVIEW | Dispatch with analysis, plan, features, map, code |
| REVIEW | Reviewer markdown | GATE_REVIEW | Save `handoff-review.md`; show findings and coverage |
| GATE_REVIEW | H asks to re-implement findings | IMPLEMENT | Re-dispatch with findings X, Y |
| GATE_REVIEW | Red with unclear class | DIAGNOSE | Same as in GATE_CODE |
| GATE_REVIEW | H accepts; IDs on a manual route still not run | EXECUTE | Write Approved; dispatch only those IDs |
| GATE_REVIEW | H accepts; nothing left | DONE | Write Approved. Do not trigger DIAGNOSE "just in case" |
| EXECUTE | HO ready | GATE_EXECUTION | Show totals, failures, blocks and path of the evidence |
| GATE_EXECUTION | H asks to repeat, or a block was resolved | EXECUTE | Only those IDs |
| GATE_EXECUTION | `scenario-defect` failure confirmed | EXPLORE_PLAN | Affected IDs |
| GATE_EXECUTION | `system-defect` failure confirmed | same gate | H decides on the bug; DOCUMENT offer if there is a destination |
| GATE_EXECUTION | H reports checklist results | same gate | Write them into the report with their name |
| GATE_EXECUTION | H agrees to save replay scripts, or CONFIG says `always` and H approved the results | EXECUTE (`save-replay`) | Only IDs with an approved `pass`. Comes back to this gate with the result and the command |
| GATE_EXECUTION | H prefers to automate an ID | IMPLEMENT | Change "Route" to `automate`; the draft script goes in `code` |
| GATE_EXECUTION | H approves | DONE | Report → `approved by <human>`; DOCUMENT offer if there is a destination |
| any | "let's stop here" | IDLE | Dispatch nothing else |
| IDLE | H asks for a specific phase | that phase | Only if the previous artifact exists and is approved. Versioned in `.qa/<domain>/` or in the feature/code roots = approved; `.tmp` handoffs only within a run in progress |

### 2.2 Maintenance, batch and execution on request

| From | Event / condition | To | Action |
|---|---|---|---|
| IDLE / DONE | H asks to run scenarios or a plan by hand | EXECUTE | ID = issue or slug with date (`manual-<plan>-<YYYY-MM-DD>`). Works for any approved scenario, automated ones included |
| IDLE / DONE | The replay scripts settled every ID | GATE_EXECUTION | No dispatch: you write the report |
| IDLE / DONE | H asks to save a replay script | EXECUTE (`save-replay`) | If the draft is no longer in `.qa/.tmp/`, first `execute` that ID |
| IDLE / DONE | A red test, flake, broken selector | DIAGNOSE (`diagnose`) | ID = scenario or slug with date |
| IDLE / DONE | Run with several failures | DIAGNOSE (`diagnose-batch`) | ID = slug with date (`regression-<layer>-<YYYY-MM-DD>`) |
| DIAGNOSE | Diagnostic markdown | GATE_DIAGNOSE | Save `handoff-diagnose.md`; show class, evidence, action |
| GATE_DIAGNOSE | `test-defect` + `heal-test` confirmed | HEAL | One dispatch per group, with IDs and approved patch |
| GATE_DIAGNOSE | `scenario-defect` | EXPLORE_PLAN (or EXPLORE_ANALYSIS if the AC is wrong) | The group's IDs |
| GATE_DIAGNOSE | `system-defect` | IDLE | H decides on a bug; tests stay red; DOCUMENT offer if there is a destination |
| GATE_DIAGNOSE | `infra` | IDLE | Nothing to touch; rerun once the environment is fine |
| GATE_DIAGNOSE | `undetermined` / `human-decides` | GATE_DIAGNOSE (wait) | Nobody touches code until H decides |
| GATE_DIAGNOSE | Result `not-reproduced` (no class) | IDLE | Report suspected flake and close, unless H asks to repeat; no heal |
| HEAL | HO ready | GATE_HEAL | Show patch; confirm the `.feature` was not touched |
| GATE_HEAL | H asks for review | REVIEW_HEAL | `review` dispatch of the patch |
| GATE_HEAL | H approves | IDLE / DONE | Write Approved |

### 2.3 Attack plan and documentation

| From | Event / condition | To | Action |
|---|---|---|---|
| IDLE | H explicitly asks for an attack plan | EXPLORE_ATTACK | — |
| GATE_ATTACK | H approves batches and order | EXPLORE_ANALYSIS (batch 1) | Each batch goes through the normal pipeline |
| gate of a batch | Closes | next state | Update the Tracking table of `attack-plan.md` yourself |
| any gate | CONFIG has an active destination for that moment | same gate + offer line | "Shall we document it in <destination>? It is optional." |
| gate with offer | H accepts | DOCUMENT_PREVIEW | — |
| gate with offer | H does not answer or says no | next normal state | Do not insist |
| GATE_DOCUMENT | H approves payloads (by number) | DOCUMENT_RUN | Only the approved ones |
| GATE_DOCUMENT | H asks for changes | DOCUMENT_PREVIEW | — |
| DOCUMENT_RUN | Something changed since the preview / a payload fails | DOCUMENT_PREVIEW | Stop and report |

---

## 3. What each gate checks before being shown

| Gate | Check in the HO / artifact | If it fails | Minimum question |
|---|---|---|---|
| GATE_ANALYSIS | Does `gaps.md` exist? · Status · inferences and `[assume — confirm]` · questions · proposed domain (new or existing) · "Offerable documentation" | `gaps.md` → do not offer planning | Do you approve the analysis so we move on to test-planning? |
| GATE_PLAN | New plan vs expansion · count of `@auto-candidate` / `@possible-auto` / `@manual` · tags that need confirmation · route of each ID · no Look & Feel | There are `manual-agent` IDs without a verified driver → offer to connect it or `manual-human` | Do you approve the plan and the routes? Does any tag, scenario or route change? |
| GATE_CODE (approach) | Framework · files · data · out-of-scope IDs · mandatory conventions in `TODO` noted | — | Do we proceed with this implementation? |
| GATE_CODE (diff) | Scenario → test map · left out with reason · run and class per ID · `.feature` untouched | Red without a clear class → DIAGNOSE | Do you approve the diff so I pass it to the reviewer? |
| GATE_REVIEW | Status · critical / major / minor · coverage N/M · run (`not-run` ≠ green) · classified reds | Red without a clear class → DIAGNOSE | Do you accept the report? Do we re-implement X, Y? |
| GATE_EXECUTION | Allowed environment and version · one result per ID · existing evidence for each `pass` and `fail` · failure repeated from a clean state · class or reason · device restored · red replay scripts walked by hand | `pass` without evidence → not shown as `pass`: re-dispatch that ID | Do you approve the results? Do we repeat any? What do we do with each failure? |
| GATE_DIAGNOSE | Status · result (`not-reproduced` has no class) · class · action · command + real excerpt · patch only if `test-defect` | No evidence → `undetermined` | Do you confirm the class and the action? |
| GATE_DIAGNOSE (batch) | Totals · preliminary groups · reproduced representative per group · `infra` group if almost everything failed the same way | — | Do you confirm groups, classes and actions? Approval per group |
| GATE_HEAL | Was the `.feature` touched? (must be no) · patch within what was approved | `.feature` touched without a `scenario-defect` approved separately → reject | Do you approve the heal? Review of the patch? |
| GATE_ATTACK | Batches (batch = capability) · order · dependencies · blocking doubts | — | Do you approve batches and order? Do we start with batch 1? |
| GATE_DOCUMENT | Destination · action · where · create vs update · assigned to the session's human · no secrets | Blocked analysis or plan without scenarios → do not document | Shall I write it? (yes / no / change X) |

In all of them: numbered questions, never filled in yourself. Approved → write the line in the HO. An answer that applies beyond this ID → entry in `.qa/DECISIONS.md` + update CONFIG or the convention.

---

## 4. Invariants (never)

| # | Never |
|---|---|
| 1 | Skip a gate or start the next phase "in the meantime" |
| 2 | Merge phases into one dispatch |
| 3 | Answer a business, scope or automation-vs-manual question |
| 4 | Record a decision without a human owner; an agent is never the owner |
| 5 | Invent CONFIG; a `TODO` is asked |
| 6 | Write externally without OK for *that* action; a payload different from the approved one |
| 7 | Dispatch heal without an approved diagnosis; treat a `system-defect` as heal |
| 8 | Change a `.feature` or a Then to turn a test green |
| 9 | Ask the explorer to implement or the implementor to review itself |
| 10 | Trigger DIAGNOSE at the end of a green review |
| 11 | Propose an attack plan or a domain E2E without a request |
| 12 | Offer documentation without an active destination in CONFIG (unless asked) |
| 13 | Load all of `.qa/`; forward the whole thread to a subagent |
| 14 | Invent a handoff phase name outside the closed list; overwrite an approved HO |
| 15 | Patch another phase's artifact yourself. Your exceptions: the plan's "Route" and "Case" columns, the status of the execution report, the report of a run settled entirely by replay scripts and the attack plan tracking |
| 16 | Move something automatable to manual without H deciding it; change an automation tag because the route changed |
| 17 | Run in production, or perform a "need prior OK" action without the OK in the dispatch |
| 18 | Accept as `pass` an execution without evidence, or publish a report in `draft` |
| 19 | Have two agents using the same device |

---

## 5. Recommendations to the human

Observable signal → recommendation the coordinator offers. They are offered, not executed: H decides. Use only the ones in this table.

### 5.1 Context and indexes

| Signal | Where it shows | Recommendation | Basis |
|---|---|---|---|
| `CONTEXT.md` > 300 lines, domain index > 150, plan > 300, `INDEX.md` > 100, `CONFIG.md` > 250 | `wc -l` when loading | Compact: what is no longer current to `HISTORY.md` (or `DECISIONS.md`) with a pointer; never delete without moving | README §1, `navigate-reqs` Step 9, `plan-template.md`, setup 4a |
| Plan > 300 lines | same | Probably two capabilities: propose splitting the plan at the next GATE_PLAN | `plan-template.md` |
| `CONFIG.md` with dated notes or history | reading CONFIG | Move the history to `DECISIONS.md` | README §2, ADOPTION §4 |
| Old layout (`.qa/domains/`, `PLANS-INDEX.md`) | `ls .qa/` | Run `project-setup`: it proposes the migration domain by domain | setup 1f, 3d |
| "Repo roots" or "Test layout" paths do not exist / framework, folders or tracker changed | grep fails, detection | `project-setup` re-sync | `project-setup` Modes |
| An agent asks to load more than "What to load per task" says | dispatch | Do not accept it; review budgets | INDEX.md, ADOPTION §4 |

### 5.2 Analysis and plan

| Signal | Where it shows | Recommendation | Basis |
|---|---|---|---|
| `gaps.md` | GATE_ANALYSIS | Get answers to the `gaps.md` questions (in the ticket or from whoever owns them) and re-analyze | `navigate-reqs` Step 4 |
| Gap "several features not separated" | `gaps.md` | Clarify or separate the scope before continuing | `navigate-reqs` Step 4 |
| Issue touches two domains | analysis | Split it into two plans; leave it noted in the analysis | `test-planning` Quality rules |
| `@manual` scenarios and no connected driver | GATE_PLAN | Offer to connect the device tool; if not, a checklist for a human | `connect-tools.md` |
| Layer tag scoped outside the repo | analysis | Ask for a choice: full or light analysis (no default) | `split-issues.md` |
| A declared source returns a permissions or seat error | HO | The CONFIG decision does not match the real access: propose a decision change (e.g. design via screenshots) | `sources.md` |
| The explorer could not read the tracker | HO | Review `qa-explorer` `tools:` (re-sync); meanwhile, paste title + description + AC | ADOPTION §4, `tracker-adapters.md` |
| `[assume — confirm]` or `[pending — define]` inferences | HO | List them for explicit confirmation | `navigate-reqs` Steps 5–7 |
| `@possible-auto` scenarios | GATE_PLAN | Show which data or mock makes them `@auto-candidate` ("Notes for the implementer") and ask whether they are authorized for codegen | `plan-template.md`, `qa-implementor` |
| Issue with Look & Feel | analysis / plan | Report that it does not generate a scenario | `test-planning` Step 6 |
| New plan when there were candidates | GATE_PLAN | Propose expanding the existing plan if it shares screen, actor and data | `test-planning` Step 2d |

### 5.3 Codegen, review and runs

| Signal | Where it shows | Recommendation | Basis |
|---|---|---|---|
| Mandatory convention in `TODO` noted in the approach | GATE_CODE | Define it ("let's change the decision on <convention>") or unmark it as mandatory | `test-codegen` Step 1, setup 4a |
| Same kind of `test-defect` repeated (selector, wait, data) across diagnoses or findings | diagnose / review HO | Define or tighten the convention (`selectors.md`, `waits.md`, `data.md`) and mark it mandatory via a decision change | `conventions/README.md`, `qa-orchestrate` step 6 |
| Scenario not viable to automate | GATE_CODE | Offer the manual route, without changing the tag | SKILL "Routes" |
| Repeated `driver` blocks on the same surface | GATE_EXECUTION | Add it to "What the driver cannot reach" and move those IDs to `manual-human`, or change the driver | `device.md` |
| Repeated `data` blocks | GATE_EXECUTION | Define the data policy (`data.md`) or prepare the data | `test-data-strategies.md` |
| An `@auto-candidate` was run by hand several runs in a row | the domain's reports | Mention that selectors are already noted and that it can be automated; H decides | `manual-execution` Step 5 |
| A scenario without a replay script was walked by hand in two or more runs | the domain's reports | Offer to save the script, if possible | `manual-execution/references/replay.md` |
| A scenario with a replay script already has an approved test | GATE_REVIEW | Propose deleting the script: the test replaces it | idem |
| Test manager declared and not verified | documentation offer | Connect it before the first publication | `connect-tools.md` |
| Review `not-run` | GATE_REVIEW | Make clear it is not green; check CONFIG → "Can the agent's environment run tests?" and preconditions | `test-review` Step 5 |
| Red without a clear class in codegen or review | GATE_CODE / GATE_REVIEW | Propose diagnosis, not heal | SKILL GATE_REVIEW |
| Run with several failures | H's request / report | Propose `diagnose-batch` instead of diagnosing test by test | `flows.md` §2 |
| Almost everything fails the same way at the same point | batch inventory | `infra` group: fix the environment and rerun; do not diagnose test by test | `batch.md` Step 2 |
| Doubt between system and test | diagnosis | `undetermined` / `human-decides`: do not act; show the evidence and ask H to decide | `test-diagnose` Step 3 |
| Result `not-reproduced` | diagnosis | Report suspected flake and close; offer to repeat; no heal | `test-diagnose` Step 2 |
| Proposed patch that "rewrites the flow" | diagnosis | It is not heal: it is new codegen; propose it as such | `test-diagnose` Step 4 |
| Confirmed `system-defect` and an active destination for bugs | GATE_DIAGNOSE | Offer to document the bug (one per cause) | `flows.md` §2, `destinations.md` |
| H wants to re-analyze a ticket because a selector broke | request | Use the diagnosis flow, not the pipeline | ADOPTION §4 |
| H asks "analyze it and just leave me the tests" | request | Explain that they are phases with gates; start with the analysis | SKILL "Never do" |

### 5.4 Decisions

| Signal | Where it shows | Recommendation | Basis |
|---|---|---|---|
| No `git config user.name` | session start | Ask for the name and confirm it | SKILL "Decision log" |
| DECISIONS entry without "Decided by" | reading | Ask for the owner's name | setup 4a |
| CONFIG row with a value but no `D-NNN` | reading | Propose recording the missing decision | setup 4a |
| `TODO` field the task needs | CONFIG | Ask it; if the answer applies in general, D-NNN + CONFIG | CLAUDE.md, SKILL step 6 |
| An answer at a gate that applies beyond this ID | gate | Propose recording it as a decision | SKILL step 6 |
| H wants to change a team rule | request | `project-setup` decision change mode (`Replaces: D-NNN`) | `project-setup` Modes |

### 5.5 Do not recommend on your own initiative

| What | Why |
|---|---|
| Attack plan | Only on explicit request (`attack-plan.md`) |
| Domain E2E | Only on request (`test-planning` Step 10) |
| Documenting without an active destination in CONFIG | Only if H asks (SKILL "External documentation offer") |
| Diagnosis after a green review | SKILL "State machine" |
| Comparison with the previous run | Only if requested (`batch.md` Step 3) |
| Self-heal | CONFIG → "Automatic self-heal: no" |
