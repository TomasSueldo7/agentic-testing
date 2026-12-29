---
name: manual-execution
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
description: Runs Gherkin scenarios by hand on the real app with the team's device driver (for example Playwright MCP, Maestro MCP or Appium MCP), saves evidence of each result and writes the execution report. If the team wants, it saves a replay script to repeat the walkthrough without the agent. Activate with "run these scenarios by hand", "run the manual regression of X", "try AB-01 on the emulator", "save the replay of AB-01", or when qa-tester receives an execute or save-replay dispatch. Does not generate automated tests or modify .feature files.
---

# manual-execution

Walk through the app like a human, following scenarios that are already approved, and leave proof of each result.

It exists for the scenarios that are not automated: because they can't be, because the team doesn't want to, or because there is no framework. **It does not replace automation**: whatever has the `automate` route goes through `test-codegen`.

Minimum input: `.feature` files of the IDs + plan + `.qa/integrations/device.md`. If any is missing, stop.

Load only that. Don't load `CONTEXT.md` or other plans. Load the report template (`references/report-template.md`) only when you are about to write. Load `references/replay.md` if the dispatch is `save-replay`, if it carries a script that did not settle its ID or if CONFIG → "Replay scripts" is not `no`.

## Step 1 — Prepare the run

1. Resolve the surface of each ID (the scenario's scope) and its row in `device.md`. No verified driver → `blocked`, reason `driver`. A scenario may use two (act in the app and check in the API): it needs both connected, and the evidence comes from both.
2. Open the app in the environment given by the dispatch and note environment, version or build, and device. A result without a version is no use for reporting: if you can't find it, say so in the report.
3. Take a trial capture to a file (`00-trial.png`). If it doesn't end up on disk, stop: no evidence, no execution.
4. Order the IDs so they reuse state without one depending on another. If a scenario leaves the state dirty, clean it before the next one.

Evidence folder: the one in CONFIG → "Evidence". Name: `<scenario-ID>-<NN>-<what-it-shows>.png`, with `NN` sequential within the scenario: `AB-01-03-order-confirmed.png` is the third capture of `AB-01`. It starts with the ID of the **scenario**, not the one of the issue or the dispatch. Name it right when you save it; don't count on renaming it later.

## Step 2 — Run each scenario

| Gherkin step | What you do |
|---|---|
| `Given` | Leave the app in that state and **check it**. It can be prepared through API or seed if `conventions/data.md` allows it |
| `When` | The actor's action, through the interface. No scripts in the page, no touching the DOM and no skipping steps through an internal URL |
| `Then` | Wait for the condition (a text or a state, not a fixed time), read the screen, compare it with the text of the `Then` and save a capture |

- Read the screen with the accessibility tree or the text the driver gives you: it is more accurate and costs less. The capture is the evidence.
- A `Then` holds if what it says is **observed**. "No error appeared" does not prove "the order is confirmed".
- Scenario Outline: one execution per `Examples` row. The ID passes only if all of them pass; if not, note which row failed.
- API: the evidence is the request and the response in a text file, without tokens or personal data.
- Anything odd you see outside the scenario goes to "Observations". It does not change the result.

## Step 3 — Result

| Result | When |
|---|---|
| `pass` | Every `Then` was observed, with evidence |
| `fail` | The whole path was walked up to a `Then` and the product showed something else |
| `blocked` | The `Then` could not be reached. Reason: `driver`, `data`, `environment`, `action-without-OK`, `open-bug` (an already reported bug prevents getting there; note its key) |
| `not-run` | Left out of this run, or run by a human |

In doubt between `fail` and `blocked` → `blocked`, and you explain it.

On a failure, **repeat it once from a clean state**:

- It fails again → propose the class:
  - the `Then` does not describe what the AC or the analysis asks for → `scenario-defect`
  - the `Then` is right and the product does not meet it → `system-defect`
  - you can't separate them → `undetermined`
- It passes the second time → it is still `fail`, class `undetermined`, note `intermittent (1 of 2)`. Don't round it up to `pass`.

Keep for each failure: what you expected, what you saw, the exact step, the capture and, if the driver gives it, the console, network or log excerpt. Never propose `test-defect`: there is no test here.

If the first executions all fail the same way at the same point (the app does not open, the login does not go through), it is the environment: stop, mark the rest `not-run` and report. Don't continue scenario by scenario.

## Step 4 — Scenarios for a human

For the IDs with route `manual-human`, write `.qa/.tmp/<ID>/human-checklist.md`: per scenario, concrete data, steps and what to look at in each `Then`, with a box for the result and where to leave the evidence. They stay `not-run` until the human reports back.

## Step 5 — Report, handoff and closing

1. Report in `.qa/<domain>/executions/<YYYY-MM-DD>-<slug>.md`, status `draft`. `slug` = the issue ID or the plan tag. Second run of the day: suffix `-2`. It is versioned: it is the record of the execution when there is no test manager. Budget: 150 lines.
2. Handoff `handoff-execution.md`.
3. Leave the device as you found it: session, permissions, network and orientation. Close what you opened.

In "To automate later" note the stable selectors you saw (role and name, test id, native id) for the scenarios tagged `@auto-candidate` or `@possible-auto`. If the team automates them later, the implementor starts from there.

In "Replay scripts" note which scenarios can be repeated without the agent, with the draft of each one, and which can't and why. Don't save them yet: the human decides.

## Forbidden

- `pass` without evidence, or with evidence from another run.
- Editing `.feature` files, plan, test code or CONFIG.
- Saving in `.qa/<domain>/replays/` a script the human did not approve, or reporting a red script as `fail` without walking it by hand.
- Production.
- Credentials, tokens or personal data in captures, file names, report or handoff.
- Publishing results. `qa-document` does that, after the human's OK.
