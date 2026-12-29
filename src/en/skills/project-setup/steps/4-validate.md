# Step 4 — Validate

## 4a — Consistency checks

| Check | If it fails |
|---|---|
| Every "Test layout" row has an adapter in `test-codegen` (or `gherkin-only`) | Warn: codegen will use the generic adapter |
| The "Repo roots" paths in `INDEX.md` exist (or are `TODO` on purpose) | Fix or mark `TODO` |
| The `.feature` routing table covers every automation × scope combination in use | Ask for the missing one |
| Conventions marked mandatory are not `TODO` | Unmark or complete |
| Every CONFIG row with a decided value cites a `D-NNN` that exists in DECISIONS.md | Add the missing entry |
| Every DECISIONS.md entry has "Decided by" with a human | Ask for the name |
| `qa-explorer` has read tools for the tracker and the active sources (Claude Code) | Go back to 3b |
| `qa-documenter` has tools only for active destinations (Claude Code) | Go back to 3b |
| `qa-diagnostic` has tracker read tools only if CONFIG → Tracker allows it (Claude Code) | Go back to 3b |
| `.qa/.tmp/` is in `.gitignore` | Add it |
| `.qa/SETUP-PROPOSAL.md` is no longer at the root of `.qa/` | Move it to `.qa/.tmp/setup/` |
| If Tracker → Traceability target is not `issue`, the "Gherkin tags" traceability row uses that target | Align them |
| `INDEX.md` ≤ 100 lines, `CONFIG.md` ≤ 250 | Compact |

## 4b — Final summary

```
Setup complete.

How to start:
  "Analyze <ID or text> and follow the agentic testing flow."

Remaining TODO (will be asked when needed):
  - …

Decisions recorded: D-001 … D-0NN (owner: <human>)

To change a decision later:
  "Let's change the decision on <topic>" → project-setup in decision change mode.
```
