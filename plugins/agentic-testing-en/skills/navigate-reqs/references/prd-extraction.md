# PRD Extraction — Getting Testable Criteria Out of Long, Unstructured Documents

Reference for `navigate-reqs`, used when the source is a PRD or any document
long enough (roughly >500 words) that it can't be read the same way as a
short ticket. PRDs are usually written for product/design alignment, not for
testing — they mix vision, rationale, and requirements freely, and the
acceptance-criteria-shaped content has to be mined out rather than read off
directly.

The goal of this pass is still the same as for a short issue: fill in the
required fields from Step 3 of the main skill (title, type, description,
scope, acceptance criteria). This reference is about *how* to find that
signal inside a document that wasn't organized to give it to you directly.

---

## First pass: separate sections by function, not by heading

PRD headings are inconsistent across teams and tools, so don't rely on
section titles alone. Instead, read the whole document once and mentally
bucket every paragraph into one of these functions:

| Function | What it looks like | Useful for |
|---|---|---|
| **Vision / motivation** | "Users are frustrated by...", "This will let us...", market framing | Understanding *why*, rarely testable directly |
| **Requirements** | "The system must...", "Users can...", "It should be possible to..." | Direct source of acceptance criteria |
| **Non-functional constraints** | Performance targets, accessibility, browser support, data limits | Acceptance criteria that are easy to miss because they're not phrased as user actions |
| **Open questions / TBD** | "TBD", "need input from design", "@mention pending decision" | Signals for the Ambiguities section — don't silently resolve these |
| **Out of scope** | "We are explicitly not doing X in this phase" | As important as in-scope — prevents inventing scenarios for things deliberately excluded |
| **Examples / mockups / user stories** | "As a user, I want to...", embedded screenshots, walkthroughs | Best source for happy path steps — often more concrete than the requirements prose |

A PRD with no explicit "Requirements" heading still has requirements-shaped
sentences scattered in the vision section — look for modal verbs (must,
should, can, will) attached to a concrete subject and action.

---

## Extracting scope (UI / API / both)

PRDs frequently describe a feature end-to-end without distinguishing
frontend from backend concerns, since that's an implementation detail the
document doesn't care about. To recover scope:

- Look for mentions of specific UI elements (buttons, screens, forms) → UI
  is in scope.
- Look for mentions of "the system should expose", "other services can
  call", "webhook", "integration" → API is in scope.
- If the document only describes user-facing outcomes with no hint of how
  they're delivered, mark scope as `unknown` and let `test-planning` resolve
  it against what's actually being implemented, rather than guessing.
- A PRD describing a feature "for internal tools" or "for the mobile app"
  when the project being tested is a web UI or a backend service is a signal
  to flag scope mismatch explicitly, not silently exclude it.

---

## Extracting acceptance criteria from prose

This is the core extraction task. PRD prose rarely says "Acceptance
criteria" — it says things like:

> "When a user submits the form without a phone number, they should see an
> inline error and the form should not submit. Admins are exempt from this
> requirement since they can add phone numbers later."

This single paragraph contains at least three separable criteria:

1. Submitting without a phone number blocks submission (for non-admins)
2. An inline error is shown in that case
3. Admins are exempt from the phone number requirement

Do not compress a paragraph like this into one vague criterion ("form
validates phone number correctly"). Each independently-verifiable clause
should become its own line in Acceptance criteria, because each is a
separate thing that can pass or fail independently.

### Heuristics for splitting a paragraph into criteria

- **Split on "and"/"but" that join independent claims**, not just
  grammatical conjunctions. "The button is disabled and shows a tooltip"
  is two criteria (disabled state + tooltip content).
- **Split conditionals into their own criterion.** "X happens, except for
  role Y" is not a footnote on criterion X — it's a second, independently
  testable criterion (the exception case).
- **Numbers and thresholds are always their own criterion**, even if
  embedded in a sentence about something else. "The list can show up to 200
  items before pagination kicks in" — that number (200) needs to survive
  into the analysis verbatim; don't paraphrase it into "shows items with
  pagination."
- **Don't invent criteria that aren't there.** If the prose describes a
  behavior once with no stated edge case, that's a candidate for Step 5's
  domain-reasoning inference, marked `[inferred-domain]` — it is not a
  literal criterion just because it seems obviously necessary.

---

## Handling multiple features in one PRD

Long PRDs frequently describe several related-but-separable capabilities
(e.g. a PRD for "Team Workspaces" might cover creating a workspace, inviting
members, and setting permissions, all in one document). `navigate-reqs`
produces one analysis file per issue/ticket
(`.qa/.tmp/<ID>/analysis.md`), not per PRD, so:

- If the PRD is attached to a single ticket that represents the whole
  initiative, note in the analysis that multiple sub-capabilities exist and
  list them, but flag in Ambiguities whether all of them are in scope for
  this particular ticket or only a subset.
- If it's genuinely unclear which slice of the PRD the current ticket
  covers, this is a blocking gap under Step 4's "issue describes multiple
  features without separating them" — don't guess which slice to analyze.
- If the PRD clearly scopes a phase ("Phase 1 covers creation and invites
  only; permissions are Phase 2"), respect that scoping and only analyze
  what's in the current phase, noting the rest under Regression/context as
  future work, not as criteria to test now.

---

## Non-functional requirements are easy to lose — don't lose them

PRDs often bury the most concrete, testable criteria in a "Requirements"
or "Constraints" appendix that's easy to skim past because it doesn't read
like a user story:

- Performance numbers ("p95 latency under 300ms")
- Accessibility requirements ("must meet WCAG 2.1 AA")
- Browser/device support matrices
- Data volume limits ("must support up to 10,000 rows without degradation")
- Localization/i18n requirements

These translate directly into Acceptance criteria and often into their own
unhappy path or edge-case rows (e.g. a stated volume limit of 10,000 rows
implies a boundary test at 10,000 and at 10,001). Treat a numbered
constraint in an appendix with the same weight as a requirement in the main
body — PRD authors frequently under-emphasize these sections relative to
how testable they actually are.

---

## When the PRD contradicts itself

Long documents written over time by multiple contributors sometimes contain
contradictions (an early section says one role, a later section implies
another). When found:

- Don't silently pick one version and discard the other.
- Record it explicitly as an ambiguity: "Section 2 says only admins can
  archive a workspace; Section 5's example shows a regular member archiving
  one. `[assume — confirm]`"
- If the contradiction is central to the acceptance criteria (as opposed to
  incidental), this can be a blocking gap rather than a minor ambiguity —
  use judgment based on how much of the analysis depends on resolving it.

---

## Output expectations

The output of extracting from a PRD is the same `analysis.md` template
(`.qa/.tmp/<ID>/analysis.md`) used for any other issue — this reference doesn't introduce a different output
format. What differs is only the extraction process: expect to spend more of
the analysis in Ambiguities and in noting `[inferred-domain]` /
`[assume — confirm]` markers, since long-form prose is inherently less
precise than a well-written short ticket. A thorough PRD-derived analysis
often has *more* flagged assumptions than a short ticket, not fewer — that's
a sign the extraction was done carefully, not a sign of a bad PRD. When a
criterion comes verbatim from the PRD, you can mark its origin with `[prd]`.
