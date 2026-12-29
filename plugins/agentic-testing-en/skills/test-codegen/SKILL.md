---
name: test-codegen
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
description: Implements approved Gherkin scenarios as code, or applies an already approved test-defect heal. Activate with "implement the tests", "code the scenarios", "automate the plan", or when qa-implementor receives codegen or heal. Picks the framework adapter from CONFIG and follows the repo's conventions. Does not rewrite the plan, the analysis or the .feature files.
---

# test-codegen

Turns already planned scenarios into code, or applies an already approved `test-defect` heal. Read `.qa/CONFIG.md` first.

- Minimum input (codegen): plan + the `.feature` files for the IDs + analysis. No approved plan, stop.
- Minimum input (heal): approved `handoff-diagnose.md` + test paths. Without an OK for class `test-defect` and action `heal-test`, stop.

Load only what you need: the plan, the `.feature` files for the dispatched IDs, the conventions CONFIG lists and the existing code you find by grep. Do not load `CONTEXT.md` or other plans.

## Step 0 — Approach (gate)

Before writing code, inspect the repo and draft:

- Resolved framework (CONFIG → layer tag → ask)
- Files to create or edit
- Page / screen objects and helpers to reuse
- Data strategy
- IDs to implement (route `automate`) and those left out (manual route, `@manual`, or `@possible-auto` without the data prepared)

If the dispatch does not carry `DIRECT: yes`, write this in the handoff and stop.

## Step 1 — Adapter, patterns and conventions

Three layers, loaded in this order:

1. **Adapter** (always, only one): `references/adapters.md` → the framework's file. It is short on purpose: where each thing goes, non-negotiable rules and the typical command.
2. **House conventions** (always): every one CONFIG lists in `.qa/conventions/`.
3. **Deep patterns** (only when needed): `references/patterns/<framework>/`. Load them when you are about to create something the repo does not have yet (the first page object, the first auth fixture, the first API client) and no convention covers it. If the repo already has examples of it, copy the repo's style and do not load patterns.

Precedence order on conflict:

1. What the human approved in this run
2. `.qa/conventions/`
3. CONFIG
4. Adapter
5. Deep patterns

If a mandatory convention is missing or marked `TODO`, note it in the approach. Do not invent naming or folders.

If CONFIG says `gherkin-only`, stop: there is no code to generate.

## Step 2 — Inventory

Map each scenario in the dispatch with route `automate` (`@auto-candidate`, and authorized `@possible-auto`):

| ID | .feature path | Proposed test path | Page / screen | Data |
|---|---|---|---|---|

First check whether code already exists for that screen or endpoint (`grep` for the screen name, the endpoint or the ID prefix). Do not create a twin page object.

**Selectors from the real app.** If `.qa/integrations/device.md` has a verified driver for the surface, open the screen and read the selectors from the accessibility tree instead of guessing them. Follow its usage rules. If a report in `.qa/<domain>/executions/` or its handoff already noted them, or there is a script in `.qa/<domain>/replays/`, start from there: a replay script is a draft, not a test that meets the conventions. Without a driver, take them from the product code or the existing tests, and note in the approach the ones you could not confirm.

## Step 3 — Implement

Order: data and fixtures → page / screen objects → setup hooks → spec / steps / flow.

Rules:

1. The Gherkin `Then` is an observable assertion, not a side effect that "happened".
2. The spec speaks the domain's language. Selectors live in the page / screen object (or in the locators module the repo uses).
3. A test does not depend on the previous one. Setup goes in a hook or in the Given.
4. No `sleep` / `wait(2000)` / `delay`. Wait for conditions.
5. No secrets or real personal data.
6. The scenario ID (`AB-01`) goes in the test title or a tag: that is what makes it findable by grep.
7. Do not implement `@manual` scenarios or scenarios with a manual route.
8. Do not "complete" the feature with extra cases.

If a Gherkin step cannot be implemented with what exists (the screen does not exist, there is no way to prepare the data), do not reinterpret it. Ask. If the reason is that automating it is not viable, say so in the handoff (`not viable: <why>`): the human can move it to a manual route.

## Step 4 — Verify the slice

Run only what you wrote (or healed), with the command from CONFIG or the adapter. If CONFIG says this environment cannot run tests, say so. Never fake a pass.

If something is red, **do not touch the `.feature` or loosen the Then**. Classify each ID:

| Class | Signal | Your action |
|---|---|---|
| `system-defect` | The correct Then fails because the product does not do what the approved scenario says | Report. The test stays red |
| `scenario-defect` | The Gherkin contradicts the AC, is impossible or has a business error | Report. Do not silently fix the feature |
| `test-defect` | Selector, wait, fixture, page object, setup data | In codegen: if it is an obvious error in *your* freshly written code, fix it; if it is pre-existing code, escalate to Diagnostic. In heal: only the approved change |
| `infra` | No environment, app down, credentials, device | Report. There is no patch |

## Step 5 — Index and handoff

- In `.qa/<domain>/INDEX.md` → "Capabilities", fill in the plan's "Code" column with the test paths (only that column).
- Fill in the handoff's scenario → test map, the commands and what was left out with its reason.

## Forbidden

- Rewriting a `.feature` so the code "fits" (except an obvious typo, and even then note it).
- A huge E2E test that does not match the Scenario.
- `skip` / `.only` / `xit` / xfail to hide a `system-defect`.
- Writing to a tracker or test manager.
- Healing without an approved diagnosis.
- Editing the plan beyond the "Code" column of the domain index.
