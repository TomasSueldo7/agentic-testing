---
name: test-planning
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
description: >
  Activate whenever a test plan or scenarios need to be generated, written or
  expanded. Triggers: "generate the test plan", "build the test cases", "what
  tests do we need to write for", "expand the suite for", "I need the Gherkin
  scenarios for", "generate the .feature files for", "turn the analysis into a
  plan", "generate the E2E for [domain]", "build an attack plan for epic X",
  an ID followed by "plan" or "cases". Also when Gherkin, BDD, Scenario,
  Feature, Given/When/Then, Xray, Zephyr or Cucumber are mentioned in the
  context of an issue. Requires a navigate-reqs analysis. Does not generate code.
---

# test-planning

Incorporates one or more analyses into the matching test plan, generating or expanding Gherkin scenarios.

Read `.qa/INDEX.md` and `.qa/CONFIG.md` first.

**Data model:**

- **Plan** `.qa/<domain>/<capability>.md` — index and traceability for a capability (a group of stories sharing screen, actor and data). It has its own identity, decoupled from the issues. **It never contains embedded Gherkin.** It's never named after the first ticket's ID.
- **`.feature`** — the real files, in the roots from CONFIG → "`.feature` routing". **Single source of truth** for the Given/When/Then. Folder = domain, file = story.
- **Domain index** `.qa/<domain>/INDEX.md` — capabilities, ID prefixes and next free number.
- **Analysis** `.qa/.tmp/<ID>/` — temporary. It doesn't live alongside the plan.

The output is **always Gherkin**. This skill never generates automation code.

References (load them only when the step asks for it):

- `references/framework-conventions.md` — Steps 3 and 6
- `references/test-data-strategies.md` — Step 5
- `references/plan-template.md` — Steps 8, 9 and 10
- `references/attack-plan.md` — only for an explicitly requested attack plan

---

## Step 1 — Preconditions

Look for `.qa/.tmp/<ID>/analysis.md`.

- **Doesn't exist, and the dispatch is a correction of an already implemented test** (e.g. a maintenance `scenario-defect`) → the source is the plan + the `.feature` files (versioned, they count as approved). Continue without analysis and note `no analysis: source plan + .feature` in the handoff. Only a **new** issue requires analysis.
- **Doesn't exist, and it is a new issue** → if CONFIG declares that the analysis is documented in the tracker, ask the coordinator to retrieve it (or read it if you have read access). If it isn't anywhere: `⚠️ No analysis for <ID> — run navigate-reqs first` and stop.
- **Blocked** (`gaps.md`) → `⛔ The analysis for <ID> is blocked by gaps — see .qa/.tmp/<ID>/gaps.md` and stop.
- **Light mode** per "Notes for test-planning" → `ℹ️ <ID> is in light mode — domain context only, no plan generated` and stop.

---

## Step 2 — Resolve the plan

The most important step: decide whether to create a plan or expand an existing one.

**2a — The human said so** ("add it to the login plan") → use that one. Go to Step 3.

**2b — Infer by domain.** Read the analysis's Domain field and `.qa/<domain>/INDEX.md` → "Capabilities". Don't load the plans yet.

With candidates → propose and wait:

```
Issue PROJ-154 belongs to the checkout domain.

Existing capability:
  `checkout-payment` — Card payment (payment.md)

Do I add it to that plan (same screen and data) or is it another capability
(new file in .qa/checkout/)?
```

No candidates → propose folder, file and tag, and wait.

**2c — Final name:** `.qa/<domain>/<capability>.md`, tag `@<domain>-<capability>`. Never `.qa/<ID>/` or `<ID>-<domain>.md`. The plan tag is not the `.feature` name.

**2d — Expand or new file:**

- Same plan if the story shares screen, actor and Background/data, and is tested as a continuation of the same journey.
- New file if it's another surface or doesn't reuse the Background.
- Don't split a plan per issue. Don't merge the whole epic into one plan.

---

## Step 3 — Framework

1. If the analysis carries a layer tag (CONFIG → "Issues split by layer"), the tag wins.
2. If not, CONFIG → "Test layout" according to the analysis scope.
3. If CONFIG has several rows for that scope or none, ask.

Style and tags per framework: `references/framework-conventions.md`.

---

## Step 4 — Context

Load only this:

1. The full analysis.
2. `.qa/<domain>/CONTEXT.md` (E2E flows, relationships, fixtures). If "Relationships" points to another domain that the flow crosses, also load that domain's `CONTEXT.md`.
3. **Expansion mode:** the chosen plan (Traceability table) and its `.feature` files, to avoid duplicates and reuse the Background.
4. Wiki or design: no need to re-read them for a simple plan (the analysis already extracted what's relevant). Re-read them only for an E2E or if the analysis isn't enough for a flow that crosses issues.

---

## Step 5 — Test data

Order: (1) what the human says, (2) existing repo data (fixtures, seeds, mocks, test environment variables), (3) synthetic data with concrete creation instructions. If `.qa/conventions/data.md` exists, it wins. Patterns per scenario type: `references/test-data-strategies.md`.

---

## Step 6 — Write the scenarios

### General rules

- **One Feature per main flow.**
- **Scenario Outline** only for the **same** flow with 2–4 representative variants. Never the cartesian product.
- **Scenarios, not test cases.** The deliverable is a journey the actor would take:
  - Two capabilities exercised in the same journey without bloating it (filter and then sort; see the list and a card's data) go in **one** Scenario. `When` can repeat for successive steps.
  - Don't duplicate a happy path in two variants (e.g. online and offline) if the operation doesn't change: cover it where the AC asks for it.
- **Look & Feel doesn't generate a scenario** (layout, colors, "same as the design", truncation, spacing), even if the issue lists it.
- **Language:** the one in CONFIG. Don't mix within a Feature.
- **Granularity:** `Given` prior state (never actions), `When` actor action, `Then` observable result (never intent).

```gherkin
# ✅ One journey (filter + sort)
When they enable the "Pending" filter
Then the list shows only pending orders
When they sort by delivery date
Then pending orders appear from nearest to furthest

# ❌ Two test cases for the same journey
Scenario: Filter pending
Scenario: Sort the already filtered list
```

### Mandatory coverage per flow

- [ ] Main happy path
- [ ] Literal unhappy paths from the analysis
- [ ] `[inferred-domain]` unhappy paths with reasonable certainty
- [ ] `[inferred-prompt]` unhappy paths
- [ ] Regression if the analysis flags it

### Tags

The scheme comes from CONFIG → "Gherkin tags". The default below applies to every role CONFIG does not redefine. When CONFIG gives a role another form (e.g. traceability to a requirement as `@req:<KEY>`, a team priority tag), write CONFIG's form; never drop a role CONFIG marks mandatory and never add one it marks "no".

```gherkin
@<issue-ID> @<PREFIX>-<NN> @<domain>-<capability> @<type> @<scope> @<automation>
```

- Traceability tag first (`@<issue-ID>`, or the form CONFIG gives it; the Xray/Zephyr import expects it). There can be several. If CONFIG → Tracker → Traceability target is a requirement, use the key resolved in the analysis; if the analysis left it as a question, stop.
- `@<PREFIX>-<NN>`: stable scenario ID. An Outline shares **one** ID.
  - 2–3 letter prefix of the **story** (not the epic or the plan), registered in `.qa/<domain>/INDEX.md` → "Scenario identifiers". If the prefix is new, also add it to the domain row in `.qa/INDEX.md`.
  - Number: the index's "Next NN". Reuse rule: CONFIG → "Scenario IDs".
- `@<domain>-<capability>`: plan tag.
- `@<type>`: `@smoke`, `@regression`, `@e2e`, `@api`, `@ui`.
- `@<scope>`: `@happy-path`, `@edge-case`, `@unhappy-path`.
- `@<automation>`: **mandatory**; defines the root folder (Step 7).

| Condition | Tag |
|---|---|
| Deterministic and current data/environment are enough | `@auto-candidate` |
| Deterministic **if** the data or mock is prepared. Review feasibility, don't assume manual | `@possible-auto` |
| Hardware, native permissions, camera, real GPS, non-simulable preconditions | `@manual` |
| A When or Then depends on a surface in CONFIG → "Surfaces the framework cannot drive" | `@manual` |
| Look & Feel | **don't generate** |
| No framework resolved for its scope | `@manual` |

### Route

Besides the tag, propose how each scenario is covered. The tag says whether it **can be** automated; the route, what will be done. The human confirms it at GATE_PLAN.

| Condition | Route |
|---|---|
| `@auto-candidate` | `automate` |
| `@possible-auto` | `automate`, with the missing data or mock in "Notes for the implementer" |
| `@manual` and the surface has a verified driver in `.qa/integrations/device.md` that reaches it | `manual-agent` |
| `@manual` without a driver, or listed in "What the driver cannot reach" | `manual-human` |
| CONFIG → "Default route for what can be automated" is another one, or the human already said so | whichever it says |

The route goes in the plan's "Route" column, never as a tag. Don't change a tag because the route changed: an `@auto-candidate` that is run by hand today is still automatable.

A scenario with a manual route is written with the same care: `Then` steps observable on the screen and concrete data, because someone will follow it to the letter.

### E2E within the same plan

If flows from several already-covered issues chain together within the plan, write an explicit E2E with `@e2e @cross-issue`, one `@<ID>` per issue and a short comment with the reason for the relationship. If it depends on issues that aren't analyzed or resolved, it doesn't go here: Step 10.

---

## Step 7 — `.feature` routing

Root folder: CONFIG → "`.feature` routing" (automation × scope × level). If CONFIG routes by level, the scenario's level (its type tag) also picks the root. If the combination is missing, ask.

```
<root-folder>/<domain>/<story>.feature
```

- Domain = the analysis's domain, not the ID or the plan name.
- Story = a representative name of what the file covers. Never `<domain>.feature` if it compresses the whole area.

How to choose the file:

1. List the `.feature` files in `<root-folder>/<domain>/`.
2. If the scenario **shares an issue** with those in a file (same story, or one that extends it) → add it there.
3. If not → new file with its own story name. Don't add it to another story's file "because it's the same plan".
4. An issue can have an automatable `.feature` and a manual one (same story name in both trees).
5. If the framework **executes** the `.feature` files (Cucumber, Behave, pytest-bdd), a scenario with a manual route goes to the manual root even if its tag is `@auto-candidate`: in the automatable root the runner would report it as failed. It is moved when it gets automated.

Format: pure Gherkin, no markdown or fences. A scenario lives in a single file.

---

## Step 8 — Plan (index and traceability)

New plan or expansion: `references/plan-template.md`. In an expansion, new rows go into the header tables; at the end, only the "Expansion" section with the context is added.

---

## Step 9 — Indexes

1. **`.qa/<domain>/INDEX.md`:**
   - "Capabilities": plan row (new or updated; "Updated" column = date only).
   - "Scenario identifiers": prefix, story, plan and updated **next NN**.
2. **`.qa/INDEX.md`:** only if the domain is new or a new prefix appeared. One line per domain.
3. **`.qa/<domain>/CONTEXT.md`:** "Plan" column of "Analyzed issues" for the incorporated issues.

Don't add issue lists or notes to the indexes: issues are found by tag (`grep`). Respect each index's budget.

---

## Step 10 — Domain E2E

Only when the human asks for it ("generate the E2E for [domain]", "can we build the full flow for X yet?"). It may depend on issues not yet resolved.

1. Read "Analyzed issues" and "Relationships" from `CONTEXT.md`.
2. Determine with the human which issues the flow needs and check their status:
   - **One is missing** (not analyzed, blocked, light without scope) → don't generate the `.feature`. Create or update `.qa/<domain>/<capability>-e2e.md` with status `⏳ Blocked` and what's missing.
   - **All are there** → generate.
3. Same tag rules (`@e2e @cross-issue`, one `@<ID>` per issue) and routing rules, in a separate file `<root-folder>/<domain>/<capability>-e2e.feature`. The root folder depends on how the flow is exercised (through UI or pure API integration).
4. If it crosses domains, consider extending it with `@integration`.
5. Update `-e2e.md` and the "Domain E2E scenarios" section of `CONTEXT.md`.

---

## Step 11 — Close

- If the team has an active documentation destination for the scenarios, leave `Offerable documentation: <destination>` and the issue's list of IDs in the handoff. Don't write anything outside the repo.
- If you run as `qa-explorer`, your output is `handoff-plan.md`.

---

## Attack plan (on request only)

If the human explicitly asks for an attack plan for an epic or a domain, don't follow steps 2 to 11: follow `references/attack-plan.md`. Never propose it on your own initiative as part of the pipeline.

---

## Quality rules

- **Never generates automation code.** Only `.feature` files in pure Gherkin.
- **A scenario lives in a single `.feature`.**
- **The plan is an index, not a Gherkin repository.**
- **The domain E2E is never forced.**
- **Gherkin describes behavior**, never selectors, internal endpoints or functions.
- **Scenarios, not test cases.** No Look & Feel. No cartesian products.
- **Stable IDs** per CONFIG; never renumber an ID that's already been uploaded.
- **Independent scenarios:** the Background resolves shared preconditions.
- **An issue can be split across two plans** if it touches two domains. Note it in the analysis.
- **The `@<domain>-<capability>` tag runs the plan's suite** in any runner.
- **Propose before creating** a plan when there are candidates.
- **Load only what the step asks for.** Never read all of a domain's plans to choose one: that's what the index is for.
