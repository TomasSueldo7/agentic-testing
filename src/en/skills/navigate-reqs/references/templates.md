# Templates — navigate-reqs

The domain templates (`INDEX.md`, `CONTEXT.md`) are in `project-setup/assets/qa-skeleton/domain/`. The analysis templates go here.

## `.qa/.tmp/<ID>/gaps.md`

```markdown
# Gaps — [ID or slug]

**Source:** [URL or description]
**Status:** ⛔ Blocked — needs clarification before continuing

## Why it's blocked
[One sentence]

## Questions that need an answer
- [ ] [Concrete question]
- [ ] [Concrete question]

## What can be done meanwhile
[Possible progress, or "Wait for an answer."]
```

## `.qa/.tmp/<ID>/analysis.md`

```markdown
# [ID] — [Title]

**Source:** [URL, "pasted text" or file]
**Date:** [date]
**Epic / parent:** [key + title, or —]
**Traceability target:** [the issue itself | requirement key + title | ❓ pending — question for the human]
**Domain:** [name]
**Skill:** navigate-reqs

---

## Summary

[1–2 sentences: what needs testing and why it matters]

## Metadata

| Field | Value |
|---|---|
| Layer tag | [the one from CONFIG, or —] |
| Type | bug / feature / enhancement / refactor / spike |
| Scope | UI / API / both |
| Priority | high / medium / low / not specified |
| Affected user | [role] |

## Acceptance criteria

1. [verifiable criterion]
2. [verifiable criterion] `[inferred]`

## Testing type

- [ ] UI end-to-end
- [ ] API
- [ ] Integration UI + API
- [ ] Regression
- [ ] Smoke

## Flows

### Happy path — [name]
1. [Step]
2. [Step]

### Unhappy paths

| Scenario | Origin | Condition | Expected result |
|---|---|---|---|
| [name] | literal / `[inferred-domain]` / `[inferred-prompt]` / `[prd]` / `[design]` / `[design-screenshot]` / `[app]` | [condition] | [result] |

### Regression

[Flows at risk, or "Not applicable"]

## Test data

| Data | Description | Status |
|---|---|---|
| [name] | [what for] | available / `[pending — define]` |

## Ambiguities

- [ ] [point] `[assume — confirm]`

## Domain context

- E2E flows it participates in
- Dependencies on other domains
- Epic documentation used
- Reusable fixtures / helpers

## Notes for test-planning

- Fixtures to reuse
- Endpoints or screens that require mocking
- E2E relationships with other issues
- Environment constraints
- If a plan does NOT apply (light mode / spike), say so here
```
