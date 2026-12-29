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
| Each `device.md` surface with a driver is `verified`: the app was opened, a text was read and the capture ended up in a non-empty file | Go back to `connect-tools.md`. If it can't be done now, `not connected` and warn that those scenarios will be for a human |
| `device.md` has allowed environments and accounts by reference, without secret values | Complete or ask |
| `qa-tester` and the agents that look at the app have the `device.md` servers in `tools:` (Claude Code) | Go back to 3b |
| `test-manager.md`, if it exists: level set, statuses mapped and one trial read done (or, with level `import`, columns taken from a real file) | Go back to `connect-tools.md` or leave it `not connected` |
| `.qa/.tmp/` is in `.gitignore` | Add it |
| `.qa/SETUP-PROPOSAL.md` is no longer at the root of `.qa/` | Move it to `.qa/.tmp/setup/` |
| If Tracker → Traceability target is not `issue`, the "Gherkin tags" traceability row uses that target | Align them |
| `INDEX.md` ≤ 100 lines, `CONFIG.md` ≤ 250 | Compact |

## 4b — Final summary

```
Setup complete.

How to start:
  "Analyze <ID or text> and follow the agentic testing flow."

Manual execution: <surface → driver> | not connected
  "Run <ID> by hand." · "Run the manual regression of <plan>."
Test manager: <tool, level> | not connected ("Connect the test manager.")

Remaining TODO (will be asked when needed):
  - …

Decisions recorded: D-001 … D-0NN (owner: <human>)

To change a decision later:
  "Let's change the decision on <topic>" → project-setup in decision change mode.
```
