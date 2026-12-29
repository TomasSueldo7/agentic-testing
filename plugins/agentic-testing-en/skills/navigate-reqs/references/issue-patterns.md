# Issue patterns — Bug vs Feature vs Enhancement vs Refactor vs Spike

Reference for `navigate-reqs`. Each issue type needs a different analytical
lens: what counts as an acceptance criterion, what "happy path" even means,
and which gaps are blocking vs minor all shift depending on the type.

This file gives, for each type: how to recognize it, what to emphasize,
what to be suspicious of, and a worked example of the resulting analysis
fields (not a full `analysis.md`, just the parts that differ).

---

## How to tell the types apart

| Signal | Bug | Feature | Enhancement | Refactor | Spike |
|---|---|---|---|---|---|
| Language in the title | "fails", "broken", "doesn't work", "shows wrong" | "add", "support", "allow", "implement" | "improve", "make faster", "simplify", "polish" | "migrate", "extract", "clean up", "consolidate" | "investigate", "evaluate", "explore", "spike on" |
| Reference point | Current (broken) behavior vs expected behavior | No prior behavior — net new | Current (working) behavior vs better behavior | Current implementation vs new implementation, same external behavior | A question, not a behavior |
| User-visible? | Usually yes | Yes | Yes, but subtler | No — that's the point | No |
| Testing goal | Prove the defect is gone and doesn't recur | Prove the new capability works end to end | Prove the improvement happened without breaking the old behavior | Prove nothing changed for the user | Usually not testable in the traditional sense |

If an issue could plausibly be two types at once (e.g. "fix slow search" reads
as both bug and enhancement), pick the one the acceptance criteria actually
support. If the issue says "search takes 8 seconds, should be under 1", that's
an enhancement with a performance criterion, not a bug — nothing is "broken",
it's slow. If it says "search returns wrong results", that's a bug regardless
of how slow it also is.

---

## Bug

### What to emphasize

The **defect** is the unit of analysis, not the feature it lives in. Anchor
everything to: what did the user do, what did they see, what should they have
seen instead.

- The happy path isn't "the feature works" — it's "the specific repro steps
  no longer produce the defect."
- Look hard for **recurrence conditions**: does this only happen with certain
  data, certain browsers, certain user states? A bug fixed for one condition
  and not investigated for adjacent ones is a bug half-fixed.
- Regression scope matters more here than for any other type: a fix that
  touches shared code is the most common source of new bugs.

### What's a blocking gap

- No repro steps and no way to infer them from the description.
- "Sometimes it fails" with no pattern and no data to narrow it down.
- The expected behavior is not stated (only "this is wrong" without saying
  what "right" looks like).

### What's fine to infer

- Edge cases adjacent to the repro (if it fails for a 300-character name, it
  probably also fails at exactly 255 if that's a known limit).
- Which other flows share the broken code path.

### Worked example

> **Issue:** "PROJ-2041 — Export to CSV cuts off after 1000 rows, no error shown"

```markdown
## Metadata

| Field | Value |
|---|---|
| Type | bug |
| Scope | UI + API |
| Priority | high — silent data loss |
| Affected user | Any user exporting a report with >1000 rows |

## Acceptance criteria

1. Exporting a report with more than 1000 rows includes all rows
2. If a hard limit must exist for performance reasons, the UI shows an explicit warning before truncating `[assume — confirm]`

## Flows

### Happy path — Export completes with the full row count
1. The user has a report with 2500 rows
2. The user clicks "Export to CSV"
3. The downloaded file contains 2500 rows, not 1000

### Unhappy paths

| Scenario | Origin | Condition | Expected result |
|---|---|---|---|
| Export with exactly 1000 rows | `[inferred-domain]` | boundary check | the file has exactly 1000 rows, no truncation warning |
| Export with 1001 rows | `[inferred-domain]` | one over the suspected limit | the file has 1001 rows |
| Export while another export is in progress | `[inferred-domain]` | concurrency | both exports complete independently, no row mixing |

### Regression

Any other export format (PDF, XLSX) that shares the same query/pagination
layer should be checked for the same truncation.
```

---

## Feature

### What to emphasize

There's no prior behavior to compare against, so the acceptance criteria
**are** the spec. If they're thin, the whole analysis is thin — push harder
here than for any other type to get the issue author to be concrete.

- Every sub-capability mentioned in the description should become its own
  happy path if it can be exercised independently.
- Permissions and roles matter a lot: a new feature usually needs an explicit
  answer for "who can do this", not just "someone can do this".
- Empty/first-time states are a common blind spot: what does the feature look
  like before any data exists for it?

### What's a blocking gap

- The description says what the feature does but not who can access it or
  under what conditions it appears.
- Multiple independent capabilities bundled into one issue with no way to
  tell which is in scope for this round.

### What's fine to infer

- Standard CRUD-adjacent behaviors (if you can create it, you probably need
  to be able to view/edit/delete it — flag which of these are actually in
  scope vs assumed).
- Empty-state and loading-state behavior if the framework already has a
  convention for it (check the domain file `.qa/<domain>/CONTEXT.md`).

### Worked example

> **Issue:** "PROJ-142 — Add the ability for editors to duplicate a document"

```markdown
## Metadata

| Field | Value |
|---|---|
| Type | feature |
| Scope | UI + API |
| Priority | medium |
| Affected user | editor role |

## Acceptance criteria

1. An editor can duplicate any document they have edit access to
2. The duplicate appears in the document list with a "(copy)" suffix
3. The duplicate is owned by the user who duplicated it, not the original owner `[inferred-domain]`

## Flows

### Happy path — Duplicate an existing document
1. The editor opens a document they can edit
2. The editor clicks "Duplicate"
3. A new document appears in the list, named "<original> (copy)"
4. The original document is unchanged

### Unhappy paths

| Scenario | Origin | Condition | Expected result |
|---|---|---|---|
| A viewer attempts to duplicate | `[inferred-domain]` | insufficient permissions | the action is not available / returns 403 |
| Duplicate a document with unsaved collaborative edits from another user | `[inferred-domain]` | concurrent edit state | the duplicate captures the last saved state, not in-flight edits |
| Duplicate the same document twice in a row | `[inferred-domain]` | naming collision | both copies exist, the second doesn't silently overwrite the first |

## Ambiguities

- [ ] Does duplicating a document also duplicate its comments/history? `[assume — confirm]`
- [ ] Is there a limit on how many copies a document can have?
```

---

## Enhancement

### What to emphasize

The current behavior already works — the risk is regressing it while making
it better. Every enhancement analysis needs **both** criteria: "the
improvement happened" and "the old behavior still holds where it should".

- If the enhancement is about performance, the acceptance criteria need a
  number (or a note that the number is missing and should be asked for).
  "Faster" is not testable; "under 1 second for a 10k-row report" is.
- If the enhancement is about UX polish, identify precisely what changed
  visually or behaviorally — vague enhancements ("make it feel smoother")
  are close to un-testable and often need a follow-up question.

### What's a blocking gap

- The enhancement has no measurable target and no way to infer one (no
  baseline, no number, no comparison point).
- It's unclear whether the enhancement changes behavior for all users or
  only under a specific condition (e.g. only for large data volumes).

### What's fine to infer

- That existing tests for the unchanged behavior still need to pass — this
  is always true for enhancements and doesn't need to be asked.

### Worked example

> **Issue:** "PROJ-2089 — Speed up the dashboard's initial load"

```markdown
## Metadata

| Field | Value |
|---|---|
| Type | enhancement |
| Scope | UI + API |
| Priority | medium |
| Affected user | any user landing on the dashboard |

## Acceptance criteria

1. The dashboard's initial load (from navigation to fully rendered) is under 1.5s for an account with typical data volume `[assume — confirm exact threshold]`
2. The dashboard renders the same data and layout as before — no visual or functional regression

## Flows

### Happy path — The dashboard loads within the target time
1. A user with a typical account (≈50 widgets) navigates to the dashboard
2. The dashboard is fully interactive within 1.5s

### Unhappy paths

| Scenario | Origin | Condition | Expected result |
|---|---|---|---|
| Account with an unusually large data volume (10x typical) | `[inferred-domain]` | volume edge case | load may be slower but must not error out or show partial/broken UI |
| Slow network (throttled 3G) | `[inferred-domain]` | environment condition | the dashboard degrades gracefully (loading states), doesn't hang indefinitely |

### Regression

All existing dashboard widget tests must still pass unchanged — this
enhancement should not alter what data appears, only how fast it appears.

## Ambiguities

- [ ] Is 1.5s a hard target from the issue or an inferred number? `[assume — confirm]`
```

---

## Refactor

### What to emphasize

By definition, external behavior must **not** change. The entire testing
goal is proving equivalence, not proving new capability. This is the one
type where "no new scenarios" is often the correct answer — the existing
test suite for the affected area is the spec.

- The most important question to answer is: **what is the blast radius?**
  Which existing flows exercise the code being refactored?
- If the refactor touches a shared/core module (auth, base API client,
  a common Page Object), the regression list should be wide, not narrow.
- Performance characteristics are implicitly in scope even if not
  mentioned — a refactor that makes something twice as slow is a regression
  even if nobody asked for it explicitly.

### What's a blocking gap

- It's unclear what the refactor actually touches (file paths, modules,
  or components not specified and not inferable from the issue).
- The issue mixes a refactor with actual behavior changes ("while we're at
  it, also change X") — this needs to be split, since the testing approach
  for the two halves is different.

### What's fine to infer

- That all existing tests covering the touched area are the primary
  acceptance criteria, even if the issue doesn't restate them.

### Worked example

> **Issue:** "PROJ-2101 — Migrate UsersClient from raw fetch to the shared BaseClient"

```markdown
## Metadata

| Field | Value |
|---|---|
| Type | refactor |
| Scope | API |
| Priority | low |
| Affected user | none directly — internal change |

## Acceptance criteria

1. All existing UsersClient behavior (methods, return shapes, error handling) is unchanged from the outside
2. No existing test for the users.* endpoints needs to change to keep passing
3. Response times are not measurably worse than before `[inferred-domain]`

## Flows

### Happy path — No new happy path; the existing UsersClient suite is the spec

### Regression

Full existing suite for: users CRUD, auth-dependent users endpoints, and any
other client that uses UsersClient internally. This is the primary
deliverable of the analysis — there is no new scenario to design.

## Notes for test-planning

No new Gherkin scenarios needed. Confirm the existing `@api @users` suite
passes unchanged after the migration; that is sufficient acceptance evidence.
```

---

## Spike

### What to emphasize

A spike produces a decision or a document, not a shippable behavior — it is
usually **not directly testable** the way the other four types are.
`navigate-reqs` should recognize this early and avoid forcing a
Gherkin-shaped analysis onto something that isn't one.

- The relevant output of a spike analysis is: what question is being
  answered, and what would "answered" look like (a doc, a prototype, a
  recommendation).
- If the spike has a testable prototype attached (e.g. "spike on using
  library X for PDF export, must produce a working demo"), that demo can get
  a minimal happy-path scenario — but it's exploratory, not a Scenario
  Outline with edge cases.

### What's a blocking gap

- The spike doesn't state what question it's trying to answer, only a vague
  topic ("look into performance").

### What's fine to infer

- That most spikes don't need a Testing type checklist at all.

### Worked example

> **Issue:** "PROJ-2110 — Spike: evaluate the feasibility of real-time collaborative editing"

```markdown
## Metadata

| Field | Value |
|---|---|
| Type | spike |
| Scope | unknown — exploratory |
| Priority | low |
| Affected user | none — internal research |

## Summary

This is a research spike, not a testable change. The output is expected to be
a written recommendation, not shipped behavior.

## Testing type

- [ ] UI end-to-end
- [ ] API
- [ ] Integration UI + API
- [ ] Regression
- [ ] Smoke

None apply — flag this analysis as non-actionable for `test-planning` unless
a working prototype is explicitly requested as a deliverable.

## Notes for test-planning

Do not generate a test plan from this analysis. If the spike concludes with a
decision to build a real feature, that follow-up issue should get its own
`navigate-reqs` analysis as a `feature`.
```

---

## When an issue doesn't fit cleanly

Some issues legitimately mix types (a bug fix that also adds a small new
guard-rail feature, for instance). When that happens:

1. Identify the dominant type — the one the majority of acceptance criteria
   support.
2. Note the secondary type explicitly in the analysis
   (`.qa/.tmp/<ID>/analysis.md`) so `test-planning` knows to apply both
   lenses (e.g. both a targeted regression check and a new happy path).
3. If the mixing is large enough that it's really two issues welded
   together, say so as an ambiguity and suggest splitting — don't silently
   analyze only half of it.
