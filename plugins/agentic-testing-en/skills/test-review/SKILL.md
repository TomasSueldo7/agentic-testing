---
name: test-review
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
description: Validates in an isolated context that the test code covers each Gherkin scenario and the story's AC, and that it follows the repo conventions. Activate after codegen, with "review the tests", "challenge the coverage", or when qa-reviewer receives a review. Does not edit code. Does not accept work from the same agent that implemented it.
---

# test-review

Coverage and quality review. Read `.qa/CONFIG.md`. Don't edit anything.

## Step 1 — Corpus

Load only this:

- Analysis (AC, flows, notes)
- Plan (traceability, data, notes for the implementer)
- `.feature` files for the IDs under review
- Codegen handoff (scenario → test map) **as an index, not as proof**
- The real code at those paths (specs, steps, page objects, fixtures). If the map is missing, find it by grepping the ID in the code roots from `.qa/INDEX.md`
- The `.qa/conventions/` that CONFIG flags
- The implementor's run output, if it came in the handoff

If the plan is missing, stop. Don't review "by ear". If the analysis of an already implemented test is missing (REVIEW_HEAL or maintenance), the source is the plan + the `.feature` files: continue and note `no analysis: source plan + .feature` in the handoff. For a new issue without analysis, stop.

## Step 2 — Coverage scenario by scenario

For each ID with route `automate` (`@auto-candidate`, or authorized `@possible-auto`):

1. Is there a test with that ID?
2. Is the Given materialized (fixture, seed, API setup) rather than "assumed"?
3. Does the When execute the actor's action, and not a similar one?
4. Does the Then observe the Gherkin's result and not a proxy (status 200 when the Then talks about on-screen text)?
5. Is the related AC exercised?

Mark `covers` / `partial` / `not-covered`.

`@manual` and scenarios with a manual route are not penalized for having no code: EXECUTE covers them. It's penalized if someone implemented it badly, or if an `@auto-candidate` was left unimplemented without a note.

## Step 3 — Fidelity to the story

Against the analysis, not against what the code "seems to want":

- Happy path from the analysis present.
- Literal unhappy paths present.
- Omitted inferences: mention them; don't make them critical unless the human approved them as mandatory.
- Regression listed and not covered: major.

Don't invent AC.

## Step 4 — Practices

Checklist (failing is major unless CONFIG allows it):

- [ ] Selectors outside the page / screen object (or the repo's locators module)
- [ ] Fixed waits
- [ ] Order dependency between tests
- [ ] Production data or secrets
- [ ] Duplication of a helper that already existed
- [ ] Test that doesn't run with the documented command
- [ ] Forgotten `.only` / `skip` / `xit`
- [ ] Empty assertion or `expect(true)`
- [ ] Scenario silently rewritten to fit the code
- [ ] Skip / xfail on a Then that documents an AC
- [ ] Violation of a mandatory convention from `.qa/conventions/`
- [ ] Scenario ID missing from the test's title or tag (breaks grep search)

## Step 5 — Run and classify

Run the slice if the environment allows it. A review that didn't run says so (`not-run`): it doesn't assume green.

If there's red, classify it; don't reduce it to "a wait is missing" by default:

- The product doesn't meet the approved Then → `system-defect`. Request: the human decides bug or rethink. **Forbidden** to ask for the scenario to be changed to get green.
- The Then doesn't match the AC or the analysis → `scenario-defect`. Request: back to Explorer.
- Locator, wait, fixture, page object → `test-defect`. Request: Diagnostic + heal, don't rewrite the Feature.
- Couldn't execute → `infra`.

## Step 6 — Status

| Status | Criterion |
|---|---|
| approved | Zero critical, zero major |
| approved-with-minors | Only minors |
| changes-required | Any critical or major |

| Severity | When |
|---|---|
| critical | Approved scenario without a test, assertion that doesn't observe the Then, test that doesn't run, or `.feature`/Then altered to hide a system-defect |
| major | Convention or data violation, evident flakiness, scenario half covered |
| minor | Naming, minor duplication, comments |

Each finding with a concrete request ("add the assertion for text X in `checkout.spec.ts:42`", not "improve the assertions").

## Output

The review handoff markdown (format in the `qa-reviewer` agent). The coordinator saves it in `.qa/.tmp/<ID>/handoff-review.md`.
