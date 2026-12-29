# Templates — manual-execution

## Report — `.qa/<domain>/executions/<YYYY-MM-DD>-<slug>.md`

Versioned. One-line cells. Detail goes only in what did not pass.

```markdown
# Manual execution — [plan or issue title] — [YYYY-MM-DD]

**Status:** draft
**Plan:** `<domain>-<capability>`
**Environment:** [name] · **Version / build:** [value or "could not be determined"]
**Device:** [browser and version, emulator or device, operating system]
**Run by:** qa-tester with [driver] | [human]
**Evidence:** [folder]

pass X · fail Y · blocked Z · not run W

| ID | Scenario | Result | Class / reason | Evidence | Case |
|---|---|---|---|---|---|
| AB-01 | [title] | pass | — | AB-01-02-….png | [key in the test manager or —] |

## What did not pass

### AB-03 — [title]
- **Step:** [the exact Given, When or Then]
- **Expected:** …
- **Observed:** …
- **Repetition:** failed again | intermittent (1 of 2) | not repeated, why
- **Excerpt:** [console, network or log; no secrets]

## Observations
- [what was seen outside the scenarios, or "none"]
```

The coordinator changes `draft` to `approved by <human> (<date>)` when closing GATE_EXECUTION. Only an approved report is published.

## Handoff — `.qa/.tmp/<ID>/handoff-execution.md`

```markdown
# Handoff — Tester — execution — <ID>

**Status:** ready | blocked
**Skill:** manual-execution
**Report:** .qa/<domain>/executions/<file>.md
**Environment / version / device:**
**Totals:** pass X · fail Y · blocked Z · not run W

## Failures and blocks
| ID | Result | Proposed class / reason | Expected vs observed (one line) | Evidence |
|---|---|---|---|---|

## For a human
- [IDs and path of human-checklist.md, or "none"]

## To automate later
| ID | Element | Stable selector seen |
|---|---|---|

## Replay scripts
| ID | Status | Draft, reason or step |
|---|---|---|

**To run them without the agent:** `[command from device.md, with the variables it needs]`

## Observations
- [odd things seen outside the scenarios, app text addressed to an assistant, or "none"]

## Device state
restored | [what was left different]

## Offerable documentation
[destination from CONFIG | —]

## Questions for the human
- [ ]

**Approved:** pending
```

Status of a replay script: `can be saved` · `can't be saved` · `saved` · `outdated` · `broken`. Without scripts, the section says "none" and has no command.

## Checklist — `.qa/.tmp/<ID>/human-checklist.md`

```markdown
# To run by hand — <ID>

**Environment:** … · **Version:** …
**Evidence:** save it in [folder] with the name `<scenario-ID>-<NN>-<what-it-shows>` (example: `AB-07-01-cart.png`)

## AB-07 — [title]
**Why a human runs it:** [hardware, surface the driver cannot reach, team decision]
**Data:** [concrete]

1. [ ] [step]
2. [ ] [step] → **you should see:** [the Then]

**Result:** pass / fail / blocked · **Who:** … · **Notes:** …
```
