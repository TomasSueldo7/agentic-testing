# Handoff template

File: `.qa/.tmp/<ID>/handoff-<phase>.md`. Phases: `analysis | plan | attack-plan | codegen | review | execution | diagnose | heal | document`. Each agent has its own variant in its own file; this is the common base.

```markdown
# Handoff — <Explorer|Implementor|Reviewer|Tester|Diagnostic|Documenter> — <phase> — <ID>

**Status:** ready | changes-required | approved | approved-with-minors | blocked
<!-- approved and approved-with-minors only in review. Phase-specific states, in addition to these: explorer `needs-decision`; implementor `approach`, `implemented`, `healed`, `red-reported`; documenter `preview`, `written`. -->
**Skill:**
**Files touched:**
- path — what

## Run (if applicable)
- Command:
- Result: pass / fail / not-run
- Class: system-defect | scenario-defect | test-defect | infra | undetermined | —

## Summary

## Literal decisions (not inferred)
- [fact from the issue, from CONFIG, from DECISIONS.md (D-NNN) or the human's answer]

## Inferences the human must confirm
- [ ]

## Questions for the human
- [ ] Q1:

## Indexes updated
- [.qa/INDEX.md, .qa/<domain>/INDEX.md, plan — or "none"]

## Ready for the next phase
yes — <phase> | no — <why>

**Approved:** pending
```
