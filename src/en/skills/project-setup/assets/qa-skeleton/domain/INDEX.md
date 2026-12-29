# Index — <domain>

> Domain index for agents. Budget: 150 lines. One-line cells, dates without text.
> Narrative goes in `CONTEXT.md`; the detail of each plan, in its file.

**What it covers:** <one line>
**Epics / parents:** <IDs>
**Business context:** `CONTEXT.md` (load only to analyze or plan)

## Capabilities (plans)

| Plan tag | Capability | Plan | Features | Code | Updated |
|---|---|---|---|---|---|
<!-- | checkout-payment | Card payment | payment.md | features/checkout/payment.feature | tests/checkout/payment.spec.ts | 2026-12-01 | -->

## Scenario identifiers

ID rule: sequential per story. The number of a deleted scenario that was never uploaded to a tracker or test manager is reused. An ID already uploaded is retired: it is not renumbered or reused.

| Prefix | Story | Plan | Next NN | Retired |
|---|---|---|---|---|
<!-- | PG | Card payment | payment.md | 07 | 03 | -->

## Reference documentation (per epic)

| Epic | Source | Title | ID or link |
|---|---|---|---|

## Other domain files

| File | What it is |
|---|---|
| `CONTEXT.md` | Business flow, relationships, analyzed issues, fixtures, coverage notes |
| `HISTORY.md` | What left CONTEXT when compacting (not loaded unless needed) |
| `<capability>-e2e.md` | Domain E2E and its status |
| `attack-plan.md` | Attack plan, only if requested |
| `executions/` | Manual execution reports, one per run |
| `replays/` | Scripts that repeat a scenario without the agent, one per ID |
