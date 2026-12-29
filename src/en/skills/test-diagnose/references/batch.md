# Batch diagnosis — group the failures of a run

For a run (regression, a domain's suite, CI) with several failures. The goal is for the human to decide **by cause**, not test by test, and for no mass heal to happen blindly.

## Input

- The run result: JUnit XML, runner JSON (e.g. Playwright's `json` reporter), CI log, or console output.
- If it exists, the `## Groups` section of the previous run's `handoff-diagnose.md` for the same layer (for comparison).

If the human asks to run the suite, the coordinator does it (or dispatches it) with the CONFIG command; this mode works on an already existing result.

## Step 1 — Inventory

| ID | Test | Status | Message (first line) | Duration |
|---|---|---|---|---|

- ID: the scenario's (test title or tag). If there is none, the test name.
- Count: passed / failed / skipped. For each skipped one, the reason declared in the code (`skip` with a reason).

## Step 2 — Detect an environment failure

Before grouping by cause, check whether **almost everything** failed the same way and at the same point (the first seconds, the same initial screen, the same connection error). That's an `infra` group (app down, VPN, locked device, expired credentials). Report it and **don't diagnose test by test**: the run is repeated when the environment is fine.

## Step 3 — Group by cause

Group by **failure signature**: same normalized message (without ids, dates or variable numbers), same step, same endpoint or screen, same data.

Rules:

- One group = one cause. Same message with different causes → two groups (split by endpoint, by data or by step).
- For each group, pick **one representative** and apply Steps 2 and 3 from `SKILL.md` to it (reproduce + three questions). The representative's class is the group's, unless there's contrary evidence.
- If you couldn't reproduce or explain the group, the class is `undetermined`. Don't invent a cause.
- When comparing with the previous run: start from its groups, remove the IDs that now pass, don't carry over old text.

## Step 4 — Output

`## Groups` section inside `handoff-diagnose.md` (the coordinator saves the handoff in `.qa/.tmp/<run-ID>/handoff-diagnose.md`). There is no separate `groups.md` file:

```markdown
## Groups — <run-ID>

**Run:** <origin> · **Environment:** <env> · **Date:** <date>
**Result:** passed X / failed Y / skipped Z
**Comparison:** <previous run: A of B passed> | —
**Status:** preliminary (not confirmed by the human)

| Group | Class | Cause (one line) | Tests | Representative reproduced | Suggested action |
|---|---|---|---|---|---|
| G1 | system-defect | <endpoint> returns 500 with <data> | AB-03, AB-07 | yes | open-bug |
| G2 | test-defect | <screen> locator changed | CD-01 | yes | heal-test |
| G3 | undetermined | <symptom> | EF-02 | no | human-decides |

### G1 — <cause>
- **For the business:** <what it means without jargon>
- **Technical:** <endpoint / flow, data, message, reproduction command>
- **Still to confirm:** <what>
- **Related bug:** <key if an open one was found, or —>

### Skipped
| ID | Reason | Still valid? |
|---|---|---|
```

## Related bugs (optional)

If CONFIG → Tracker says the diagnosis can read the tracker (setup Block 2), look for open bugs that describe a group's cause and note them. Reading is free; **creating or editing a bug** is not part of this mode: `qa-document` does it with the human's OK, bug by bug.

## After the gate

The human confirms or corrects each group. The coordinator dispatches one action per group (see `qa-orchestrate/references/flows.md`). A heal is dispatched per group, with its IDs and the approved patch. If a per-group slice is needed, its handoff is `handoff-diagnose-G1.md`, `handoff-diagnose-G2.md`…
