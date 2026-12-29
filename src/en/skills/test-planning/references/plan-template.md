# Templates — test-planning

## New plan — `.qa/<domain>/<capability>.md`

The plan **contains no embedded Gherkin**: it connects issues, scenarios and `.feature` files. Budget: 300 lines; if it goes over, it's probably two capabilities.

~~~markdown
# Test plan — [readable capability title]

**Plan:** `<domain>-<capability>`
**Domain:** [domain]
**Epic / parent:** [ID or —]
**Framework(s):** [the applicable ones from CONFIG]
**Created:** [date]

---

## Stories

| Story | Prefix | Issues | .feature file |
|---|---|---|---|
| [name] | [AB] | [IDs] | [path] |

## Coverage

| Issue | What it adds to the plan | Iteration |
|---|---|---|
| [ID] | [one line] | [number or name] |

## Test data

| Data | Type | Value / description | Origin | How to create it |
|---|---|---|---|---|
| [name] | [type] | [value] | existing / synthetic | [actionable instruction] |

## Traceability

| ID | Issue(s) | Feature | Scenario | Automation | Route | Case | .feature file |
|---|---|---|---|---|---|---|---|
| [AB-01] | [ID] | [Feature] | [Scenario] | `@auto-candidate` / `@possible-auto` / `@manual` | `automate` / `manual-agent` / `manual-human` | [key in the test manager or —] | [path] |

## Notes for the implementer

[Fixtures or helpers to reuse, mocks, order, environment, and which data or mock would turn each `@possible-auto` into `@auto-candidate`]
~~~

The coordinator maintains "Route" and "Case" after GATE_PLAN: the route if the human changes it, the case when it is published in a test manager.

## Expansion (appended at the end of the plan)

~~~markdown
---

## Expansion — [date] — [issue] — [reason in one line]

**Incorporated issues:** [IDs]
**Scenarios added:** [N] · **Modified:** [N]

### Context
[Why they belong to this plan, in one or two sentences]

### Modified scenarios
[What changed and why. The updated Gherkin goes to the `.feature`]
~~~

New rows go into the header's Stories, Coverage and Traceability tables. Don't create duplicate tables below.

If the plan's Traceability table lacks the "Route" and "Case" columns (it predates them), add them in the same expansion. In the rows that were already there: route according to the tag ("Route" table of `SKILL.md`) and case `—`. Touch nothing else in those rows, and say so in the handoff so the human confirms them.

If the plan accumulates many expansion sections and exceeds the budget, move the oldest to `.qa/<domain>/HISTORY.md` (with the plan name) and leave a pointer line.

## Domain E2E — `.qa/<domain>/<capability>-e2e.md`

```markdown
# E2E — [plan name]

**Domain:** [domain]
**Status:** ✅ generated / ⏳ blocked
**Last updated:** [date]

## Required issues

| Issue | Layer tag | Status | Blocks? |
|---|---|---|---|
| [ID] | — | analyzed / blocked / pending | yes / no |

## Why it's blocked

[If applicable]

## Traceability (if already generated)

| ID | Issues | Automation | .feature file |
|---|---|---|---|
```

## Index rows

`.qa/<domain>/INDEX.md` → Capabilities:

```markdown
| <domain>-<capability> | [capability in one line] | <capability>.md | [.feature paths] | [code paths or —] | [YYYY-MM-DD] |
```

`.qa/<domain>/INDEX.md` → Scenario identifiers:

```markdown
| AB | [story] | <capability>.md | [next NN] | [retired or —] |
```

"Code" column: `test-codegen` fills it in when the code exists; until then `—`.
