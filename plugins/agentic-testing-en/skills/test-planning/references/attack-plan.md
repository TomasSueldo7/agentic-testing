# Attack plan for an epic (on request only)

An attack plan is built **only when the human explicitly asks for it** ("build an attack plan for epic X", "let's organize the 20 current-account stories"). It's not part of the normal pipeline, which works issue by issue. Don't propose it on your own initiative.

It's useful when many stories have to be tackled together: group them into **batches** that share screen, data and journey, so that a single test flow covers several stories without repeating setup, and decide an order.

## What it isn't

- It doesn't contain scenarios or Gherkin.
- It doesn't replace the analysis of each story: each batch, when executed, goes through `navigate-reqs` and the normal pipeline.
- It's not a test plan (`<capability>.md`): it's an organizational document.

## Inputs

- List of the epic's stories (from the tracker or pasted).
- `.qa/<domain>/INDEX.md` and `CONTEXT.md` (existing capabilities, relationships).
- The epic's design or wiki if CONFIG declares them.

## File — `.qa/<domain>/attack-plan.md`

If CONFIG → "QA artifact layout" gives it another name, use that one wherever this and the other skills say `attack-plan.md`.

```markdown
# Attack plan — [epic / domain]

**Epic:** [ID] · **Stories:** [N] · **Created:** [date] · **Requested by:** [human]

> Contains no scenarios. Defines batches, order, dependencies and open questions.
> Each batch = one capability (one plan in `.qa/<domain>/<capability>.md`).

## Story map

| Story | What it covers (one line) | Screen / step |
|---|---|---|

## Batches

| Batch | Capability | Stories | Why they go together | Depends on |
|---|---|---|---|---|
| B1 | [capability] | [IDs] | [same screen and data] | — |

## Proposed order

1. B1 — [why first: enables data or navigation for the rest]
2. …

## Known open questions

| Batch | Question | Blocks |
|---|---|---|

## Tracking

| Batch | Analysis | Plan | Code | Review | Notes |
|---|---|---|---|---|---|
| B1 | pending | pending | pending | pending | |
```

## Rules

- One batch = one capability. If a batch shares neither screen nor data, it's two batches.
- The human approves the order (GATE_ATTACK). It's recorded in DECISIONS.md only if it affects other domains or changes a convention.
- The Tracking table is updated by the coordinator when each gate of each batch closes (it is bookkeeping, like DECISIONS.md). Nothing else in the file changes without a request.
- Add a line in `.qa/<domain>/INDEX.md` → "Other domain files" if it isn't there.
