# QA index (for agents)

> Entry point of `.qa/`. It is an index for agents, not a document for humans.
> Do not load other `.qa/` files without going through here. Load only what the task needs.
> Budget: this file does not exceed 100 lines. One row per domain, one-line cells.

## Domains

| Domain | What it covers (one line) | Epics / parents | Scenario prefixes | Domain index |
|---|---|---|---|---|
<!-- | checkout | Cart, payment and confirmation | PROJ-10 | CK, PG | checkout/INDEX.md | -->

## Repo roots

Copied from CONFIG → "Test layout". These are the paths to grep.

| What | Path |
|---|---|
| Automatable features | TODO |
| Manual features | TODO |
| Test code | TODO |
| Analysis and handoffs (temporary) | `.qa/.tmp/<ID>/` |

## How to search without loading everything

Frequent questions are answered with grep over the tags, which are the source of truth. There is no need (and it is not advisable) to keep issue lists in the indexes.

| Question | How |
|---|---|
| Which scenarios cover issue X? | `grep -rn "@X\b" <automatable features> <manual features>` |
| Where is scenario AB-01 implemented? | `grep -rn "AB-01" <test code>` |
| Which domain and plan does AB-01 belong to? | Prefix `AB` → Domains table → `<domain>/INDEX.md` → plan |
| Everything in a plan? | `grep -rln "@<domain>-<capability>" <features>` |
| Was issue X already analyzed? | `ls .qa/.tmp/X/` (may be missing: it is temporary) and `grep -rln "X" .qa/*/CONTEXT.md` |
| What is run by hand in a plan? | `grep -nE "manual-(agent\|human)" .qa/<domain>/<capability>.md` |
| How did AB-01 go the last time it was run by hand? | `grep -rn "AB-01" .qa/*/executions/` and look at the newest date |
| Which scenarios can be repeated without the agent? | `ls .qa/*/replays/` |
| Is there a decision about Y? | `grep -n "Y" .qa/DECISIONS.md` |

## What to load per task

| Task | Load | Do not load |
|---|---|---|
| Analysis | this index → `<domain>/INDEX.md` → `<domain>/CONTEXT.md` | plans, features, code |
| Plan | `<domain>/INDEX.md` → the chosen plan → its `.feature` files | other plans, other domains (except "Relationships") |
| Attack plan | `<domain>/INDEX.md` → `<domain>/CONTEXT.md` | features, code |
| Codegen / heal | the plan → the `.feature` files of the IDs → `conventions/` marked by CONFIG → existing code by grep | CONTEXT, other plans |
| Review | analysis → plan → `.feature` files of the IDs → code by grep | other domains |
| Manual execution | the plan → `.feature` files of the IDs → `integrations/device.md` | CONTEXT, code, other plans |
| Diagnosis | grep the ID → `.feature` + test → plan if needed | CONTEXT |
| Documentation | only the artifact to document; `integrations/test-manager.md` if that is the destination | everything else |

## Files at the root of `.qa/`

| File | What for |
|---|---|
| `CONFIG.md` | Current project configuration. Current state only |
| `DECISIONS.md` | Decision log with owner. Append-only |
| `conventions/` | House rules for codegen |
| `integrations/` | How devices (`device.md`), the test manager (`test-manager.md`) and, if needed, the tracker (`tracker.md`) are used here |
| `<domain>/` | One folder per domain: `INDEX.md`, `CONTEXT.md`, plans, `executions/` (manual execution reports), `replays/` (scripts to repeat them) |
