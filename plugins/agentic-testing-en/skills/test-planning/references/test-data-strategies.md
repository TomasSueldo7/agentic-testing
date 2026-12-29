# Test data strategies — by scenario type

`test-planning` reference, Step 5. The skill's order of preference still
holds (user prompt → existing repo data → synthetic). This file goes one
level down: which strategy fits each *type* of scenario, so the plan
documents data decisions that can later be implemented as is.

The team's data policy (`.qa/conventions/data.md` and "Data pattern" in
`.qa/CONFIG.md`) wins over this file.

---

## Quick summary

| Scenario type | Preferred strategy |
|---|---|
| Auth / session | Test user per role, never production. |
| Entity creation | Factory or data with a unique suffix (timestamp or short uuid). |
| Lists / filters | N known records, not "there's some data". |
| Permissions | Same resource, different roles. Don't reuse the admin for everything. |
| API contract | Minimal valid payload + one invalid per business rule, not one per field. |
| Intermediate state | Start from the already prepared state. Don't chain 8 scenarios to get there. |
| `@possible-auto` | Document which seed/mock would turn it into `@auto-candidate`. |

---

## The three sources and when each applies

| Source | Use when | Avoid when |
|---|---|---|
| **Given by the user** | The prompt names an account, dataset or environment fact | Never: if present, it wins |
| **Existing in the repo** | A fixture/factory/seed already models exactly the entity | The existing data *almost* fits (see below) |
| **Synthetic** | Nothing models the entity, or the scenario needs uniqueness (an email that can't collide) | The entity is a fixed domain concept ("the admin role") |

A plan that marks as "synthetic" something that already has a fixture in the
project is a sign Step 5 wasn't done: look for fixtures before inventing data.

---

## By scenario type

### Happy path

Prefer existing fixtures when they represent a stable, reusable entity (the
standard user, the standard product). If this is the *first* scenario that
needs it, it can be defined here, noting in "Notes for the implementer" that
it could become a shared fixture.

### Unhappy path

The data must be **invalid in exactly one dimension**. If it's invalid in two
things at once, you can't tell which failure is being tested.

If the scenario needs something to **not exist** ("the email
`not-registered@test.com` doesn't exist"), document in Test data that it must
be guaranteed absent and what that depends on (a seed that resets, a shared
environment).

### Scenario Outline

The `Examples` *are* the data:

- Each row changes the minimum to isolate its case.
- Don't pad with rows that don't map to a distinct condition from the analysis.
- A value that must be unique on each run doesn't go fixed in `Examples`: note
  in "Notes for the implementer" that it's generated at runtime.

### E2E / cross-issue

They chain state from several issues: the strategy must cover the **setup
order** and the **relationship** between entities, not just what exists. If a
helper that doesn't exist yet is needed (e.g. resetting a counter), register
it as a shared fixture candidate in "Shared fixtures and helpers" of the
domain's `CONTEXT.md`, instead of each plan inventing its own.

### Regression

Reuse the original scenario's strategy. If it was synthetic, it stays
synthetic: don't "upgrade" it to a fixture within an unrelated change.

---

## Data that depends on another domain

First check the "Relationships" table of the domain involved: it may already
document how that dependency is satisfied. If it's new, document it in both
domain files, not just in the plan.

---

## When the existing data almost fits

Typical temptation: "same as `standardUser` but with another role". Don't
assume it unless the repo's fixture supports that parameterization (check
it). If it's unclear, leave it as a question in "Notes for the implementer":
a plan that can't be implemented as written is worse than a question.

---

## "How to create it" must be actionable

| Data | ... | How to create it |
|---|---|---|
| a user with drafts | ... | have a user with drafts ❌ |
| a user with drafts | ... | reuse the `userWithDrafts` fixture, or create via `POST /users` + 2× `POST /documents {status:'draft'}` ✅ |

Whoever implements it (agent or human) shouldn't have to re-derive the setup.
