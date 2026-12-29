# Alternative flows — qa-orchestrate

None of these flows is a pipeline phase. They are entered only on the human's explicit request or on an observed failure.

---

## 1. Maintenance (a single failure)

```
observed failure
  → DIAGNOSE        (qa-diagnostic + test-diagnose)
  → GATE_DIAGNOSE   (the human chooses class and action)
  → HEAL            (qa-implementor + test-codegen heal mode) — only if the action is heal of a test-defect
  → GATE_HEAL
  → REVIEW_HEAL     (optional, qa-reviewer of the patch)
```

Other exits from GATE_DIAGNOSE:

- `system-defect` → the human decides whether a bug is opened. The tests stay red on purpose.
- `scenario-defect` → back to EXPLORE_PLAN (or to ANALYSIS if the AC is wrong). Nobody silently patches the Then. If there is no `analysis.md` for the ID, the source is the plan + the `.feature` files.
- `infra` → no code to touch.

### GATE_DIAGNOSE

```
Diagnosis at .qa/.tmp/<ID>/handoff-diagnose.md
Proposed class: system-defect | scenario-defect | test-defect | infra | undetermined
Evidence: <command + excerpt>
Suggested action: open-bug | fix-scenario | heal-test | do-nothing | human-decides
Do you confirm the class and the action? Without this, no code or Gherkin is touched.
```

### GATE_HEAL

```
Test patch at <paths>
Was the .feature touched?: no (it must be no, unless a scenario-defect was approved separately)
Do you approve the heal? Do you want a review of the patch?
```

---

## 2. Regression / batch failures

For a run with several failures. Avoids diagnosing test by test and avoids blind mass healing.

```
run with N failures (JUnit report, runner JSON, log)
  → DIAGNOSE in batch mode (qa-diagnostic, TASK: diagnose-batch)
      groups failures by probable cause, reproduces one representative per group
  → GATE_DIAGNOSE per group
      the human confirms class and action for each group
  → for each approved group:
      test-defect      → HEAL of the group (a single dispatch per group)
      scenario-defect  → EXPLORE_PLAN of the group's IDs
      system-defect    → bug (optional: DOCUMENT)
      infra            → nothing; the run is repeated when the environment is fine
```

Rules:

- One group = one cause. If two tests fail with the same message for different reasons, they are two groups.
- The grouping is **preliminary** until the human confirms it. If the cause is unclear, the group is `undetermined`.
- If almost everything fails at the same time with the same environment symptom (app does not start, device locked, VPN down), it is an `infra` group: do not diagnose test by test.
- Heal is dispatched per group, with the list of IDs and the approved patch. Do not mix groups in one dispatch.
- If a comparison with the previous run was requested, start from that run's groups and revalidate them (remove IDs that now pass).

### GATE_DIAGNOSE (batch)

```
Run: <source> — passed X / failed Y / skipped Z
Proposed groups (preliminary):
| Group | Class | One-line cause | Tests | Suggested action |
|---|---|---|---|---|
| G1 | test-defect | Locator for X changed | RU-01, RU-04 | heal-test |
| G2 | undetermined | ... | ... | human-decides |
Do you confirm the groups, classes and actions? You can approve per group.
```

---

## 3. Attack plan (on request only)

This is not the norm. The pipeline works issue by issue. The attack plan exists for when the human wants to tackle a whole epic (many stories together) and asks for it explicitly.

```
"build an attack plan for epic X"
  → EXPLORE_ATTACK (qa-explorer + test-planning, reference attack-plan.md)
  → GATE_ATTACK    (the human approves batches, order and dependencies)
  → each batch enters the normal pipeline (analysis → plan → codegen → review)
```

The attack plan **contains no scenarios**: it groups stories into batches that share screens and data, defines order and dependencies, and tracks progress. Details in `test-planning/references/attack-plan.md`.

You (the coordinator) update the Tracking table of `attack-plan.md` when each gate of each batch closes, just like DECISIONS.md.

### GATE_ATTACK

```
Attack plan at .qa/<domain>/attack-plan.md
Batches: N (stories per batch)
Proposed order and why: ...
Doubts blocking any batch: ...
Do you approve the batches and the order? Do we start with batch 1?
```

---

## 4. External documentation (optional)

Document analysis, scenarios, run results or bugs in a tracker, test manager, wiki or file. Decided by the team (CONFIG → "External documentation") or by the human at that moment.

```
offer at a gate, or the human's request
  → DOCUMENT preview (qa-documenter, TASK: document-preview)
      builds the exact payload per destination, without writing anything
  → GATE_DOCUMENT    (the human sees the payload and approves destination by destination)
  → DOCUMENT run     (qa-documenter, TASK: document-run, only what was approved)
```

### GATE_DOCUMENT

```
Destination: <tracker/test manager/wiki/file> — <action: comment | subtask | test case | page | file>
Where: <parent issue, project, folder>
Payload: <summary or full>
Assigned to: <session human, if applicable>
Shall I write it? (yes / no / change X)
```

Never write with a payload different from the approved one. If the human asks for changes, go back to preview.

---

## 5. Manual execution on request

The same EXECUTE phase of the pipeline, without going through analysis or plan. Useful for a manual regression, to verify a fix or to try a single scenario.

```
"run the manual regression of checkout" · "run AB-01 on the emulator"
  → resolve the IDs          (coordinator, by grep)
  → run the replay scripts   (coordinator, one command; only the IDs that have one)
  → EXECUTE                  (qa-tester, TASK: execute; only what the scripts did not settle)
  → GATE_EXECUTION
  → save replay scripts      (optional: TASK: save-replay)
  → DOCUMENT                 (optional: report the execution)
```

How to resolve the IDs:

- **Manual regression of a plan:** the plan rows with route `manual-agent` and `manual-human`.
- **Single IDs:** the ones the human named, even if they are automated. It is an extra execution: it does not change the route.
- **"Verify bug X":** the scenarios that cite that bug in the report or in the tracker.

Before dispatching, show in one line how many scenarios there are, how many have a replay script (`ls .qa/<domain>/replays/`), in which environment and on which device. If more than 15 have to be walked by hand, propose splitting them into rounds: each round is a report.

Only approved scenarios are run. If the human describes something that is not in any `.feature`, offer to add it to the plan first.

### Running the replay scripts

You do it **yourself, without dispatching anyone**: that is what they are for. It also applies when EXECUTE comes from the pipeline. If the human asked for "without the script", skip it.

1. `ls .qa/<domain>/replays/`. The IDs without a script go to EXECUTE.
2. Up to date? `git log -1 --format=%cI` and `git status` of the `.feature` and of the script. If the `.feature` is newer, compare the script's Gherkin lines with the scenario: if they differ, it is `outdated` and goes to EXECUTE.
3. From `device.md`, read the row "Repeat a walkthrough without the agent" and the allowed environments. Don't load the plan, the `manual-execution` skill or other files.
4. Run all of them with a single command and the evidence in `.qa/.tmp/<ID>/evidence/`. Check with `ls` that each ID left its captures.

| Script | What you do |
|---|---|
| Green, with captures | `pass`, by replay |
| Green, without captures | To EXECUTE |
| Red | **It is not a result.** To EXECUTE, with the step that failed in the dispatch: `REPLAY: AB-01 red at "<step>"` |
| All red at the same point | It is the environment: stop and report |

If everything got settled, write the report `.qa/<domain>/executions/<YYYY-MM-DD>-<slug>.md` yourself, without a handoff, and go to GATE_EXECUTION. If not, give the `pass` results by replay to `qa-tester` in the dispatch so there is a single report.

```markdown
# Manual execution — [title] — [YYYY-MM-DD]

**Status:** draft
**Plan:** `<domain>-<capability>`
**Environment:** [name] · **Version / build:** [the one the capture shows, or "could not be determined"]
**Run by:** replay scripts, with [command]
**Evidence:** [folder]

| ID | Scenario | Result | Class / reason | Evidence | Case |
|---|---|---|---|---|---|
| AB-01 | [title] | pass | by replay | [capture] | — |
```

Tell the human they can also run them without you, with that same command: it costs nothing that way, but there is no report.
