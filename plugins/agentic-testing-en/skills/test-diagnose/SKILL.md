---
name: test-diagnose
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
description: Classifies a test failure as a system defect, scenario error, test error or infra, with evidence. Also groups the failures of a full run (regression) by cause. Activate on a red test, a flake, a broken selector, "diagnose the regression", "group the failures" or a maintenance request. Does not edit. Does not heal. Not part of the pipeline for a new story.
---

# test-diagnose

Maintenance. Read `.qa/CONFIG.md` and the applicable `.qa/conventions/`. Don't edit anything.

Two modes, depending on the dispatch:

- `diagnose` — one failure (or a few, from the same test). Steps 1 to 5.
- `diagnose-batch` — a run with several failures. `references/batch.md`, which reuses Steps 2 to 4 per group.

## Step 1 — Narrow down

Identify the minimal slice: scenario ID, spec or flow path, failing command, log if attached.

Find what you need by grep (don't walk `.qa/`):

- `grep -rn "<ID>" <feature roots>` → the `.feature`
- `grep -rn "<ID>" <code roots>` → the test
- The ID prefix → `.qa/INDEX.md` → `.qa/<domain>/INDEX.md` → the plan, if needed

Read in this order: the ID's `.feature` → test → page objects, helpers and fixtures it touches → analysis or plan if they exist → conventions.

If there's no `.feature` (old test without Gherkin), diagnose against what the test asserts in its title and its assertion. Note it.

## Step 2 — Reproduce

Run the smallest slice. Not the whole suite.

- Passes now → result `not-reproduced`, **no class**. It is reported (suspected flake if the original log says otherwise) and closed, unless the human asks to repeat. A flake that wasn't observed doesn't get healed.
- Can't run → `infra` (environment, device, credentials, app down).
- Fails → Step 3.

## Step 3 — Three questions, in order

1. **Does the Then / assertion describe what the AC or the approved scenario asks for?**
   No → `scenario-defect`. Done.
2. **Does the test really exercise that Then** (correct locator, correct data, no proxy)?
   No → `test-defect`. Done.
3. **Does the product, in this environment, do what the Then asks?**
   No → `system-defect`. Done.
   Yes, and it still fails → `test-defect` (wait, timing, iframe, dirty state).

**To answer 3, look at the app.** If `.qa/integrations/device.md` has a verified driver for that surface, walk the scenario by hand up to the `Then` and save a capture in CONFIG's evidence folder. It works by hand and the test fails → `test-defect`. It also fails by hand → `system-defect`. It is the evidence that best separates one class from the other: use it before leaving an `undetermined`. Follow the profile's usage rules; it is not needed for an API failure that a request already reproduces.

Never answer 3 by rewriting 1.

In doubt between system and test → don't choose heal: class `undetermined`, action `human-decides`.

If the failure could be data missing from the environment, verify it (query, request, screen) before classifying as `system-defect`. The team's data policy (`conventions/data.md`) says whether missing data leaves the test red with a note.

## Step 4 — Suggested action

| Class | Action | Who follows |
|---|---|---|
| `system-defect` | `open-bug` | The human decides (and optionally it's documented). The test stays red |
| `scenario-defect` | `fix-scenario` | Explorer (`test-planning`) |
| `test-defect` | `heal-test` | Implementor in heal mode, *after* the OK |
| `infra` | `do-nothing` | The human fixes the environment |
| `undetermined` | `human-decides` | Nobody touches code |

The proposed patch for a `test-defect` is minimal and reversible. "Rewrite the flow" is not heal: it's new codegen.

## Step 5 — Handoff

`qa-diagnostic` agent format. Include the command and a real excerpt of the output, not a vague summary ("login failed").
