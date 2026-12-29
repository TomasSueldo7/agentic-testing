---
name: navigate-reqs
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
description: >
  Activate whenever the input is an issue, ticket, user story, PRD, design or
  any feature description that needs analysis before generating tests.
  Triggers: tracker URLs, pasted ticket text, "analyze this issue", "what needs
  testing in", "review this ticket", "we need to cover this feature", an ID
  like "PROJ-123" or "GH-142". Produces `.qa/.tmp/<ID>/analysis.md` and updates
  the domain context. Does not generate Gherkin or code. Run before
  test-planning.
---

# navigate-reqs

Turns a requirement into `.qa/.tmp/<ID>/analysis.md` for `test-planning` to consume.

Read `.qa/INDEX.md` and `.qa/CONFIG.md` first. If CONFIG doesn't exist or has `TODO` in language or tracker, stop and ask.

Artifacts of a successful run:

1. `.qa/.tmp/<ID>/analysis.md` — snapshot of the issue at analysis time. **Temporary and gitignored**: the ticket may change tomorrow.
2. `.qa/<domain>/CONTEXT.md` and `.qa/<domain>/INDEX.md` — accumulated context and domain index (versioned).

Documenting the analysis outside the repo **is not part of this skill**: if the team decided to, the coordinator offers it when closing the gate and `qa-document` does it.

**Mandatory quality gate:** if the issue has critical gaps, only `gaps.md` is produced. Never a partial analysis the planner could consume by mistake.

Templates for `analysis.md` and `gaps.md`: `references/templates.md` (load it only when writing).

---

## Step 1 — Read the source

| Input | Action |
|---|---|
| Tracker ID or URL | Resolve the ID (`references/tracker-adapters.md`) and read it with the access in CONFIG → Tracker |
| Pasted text | Process inline |
| Long PRD (> ~500 words) | Read `references/prd-extraction.md` before continuing |
| Wiki (if CONFIG declares one) | By epic or parent, never by the individual issue. Step 1b |
| Design (if CONFIG declares one) | Step 1c |
| Local file | Read it |

If the source is not accessible, ask for the content. Do not invent the ticket body.

### Step 1b — Domain wiki

Only if CONFIG → Sources declares a wiki in use. Procedure in `references/sources.md`:

1. Resolve the epic / parent.
2. Reuse the pages already registered in `.qa/<domain>/INDEX.md` → "Reference documentation".
3. If there are none, search via the parent's links and then by key + title. Ambiguous results → list them and ask.
4. Mark what you extract as `[prd]` and register the pages in the domain index (Step 9).

### Step 1c — Design

According to CONFIG → Sources → Design (`references/sources.md`):

- **With an active MCP:** read the frames from the link (screenshot + metadata). Mark `[design]`.
- **With screenshots:** ask for screenshots of the relevant frames, read them, mark `[design-screenshot]`.
- **Not declared:** don't look for design.

In every case: if there is no design, note it under Ambiguities. Don't block on this alone, unless the scope is impossible to determine without it.

### Step 1d — Issues split by layer

Only if CONFIG defines layer tags in the title. Details: `references/split-issues.md`.

- Tag scoped to this repo → literal scope in Metadata (not `[inferred]`).
- Tag scoped outside this repo → stop and ask: `full` or `light` analysis. No default.

### Step 1e — Current app (optional)

Only if `.qa/integrations/device.md` has a verified driver **and** the issue changes a screen that already exists. Open that screen and note how it behaves today: states, texts, validations. Mark it `[app]`.

What you see is the **current** behavior, not the required one: it is useful for the regression and to spot ambiguities, never to invent an acceptance criterion. If the app contradicts the issue, it is a question for the human. Don't go through more screens than the issue's.

---

## Step 2 — Artifact name

```
1. Native tracker ID          → as is (PROJ-123)
2. Bare number + prefix       → PROJ-123 (CONFIG → Default prefix)
3. GitHub issue               → GH-142
4. No tracker                 → kebab slug of the title, at most 5 words
```

File: `.qa/.tmp/<ID>/analysis.md`. Re-analyzing overwrites it.

---

## Step 3 — Extract fields

Required (if any is missing → gate):

- Title
- Type: `bug | feature | enhancement | refactor | spike` (`references/issue-patterns.md`)
- Functional description
- Scope: `UI | API | both | unknown` (or the one fixed by the layer tag)
- At least one acceptance criterion, explicit or inferable

Optional: parent / epic, role, preconditions, mentioned data, edge cases, links to design or docs, priority, labels.

**Traceability target.** If CONFIG → Tracker → Traceability target is not `issue`, resolve it the way CONFIG says (parent, link type) and write its key and title in the analysis header. If it cannot be found, it is a question for the human in the handoff: never invent a key and never fall back to the issue itself.

---

## Step 4 — Quality gate

Exception: a non-testable `spike` or an out-of-repo issue in light mode → don't apply the gate. Document what is known and jump to Metadata + Notes for test-planning.

| Blocking gap | Example |
|---|---|
| It's unclear what the system does | "Improve the experience" with no detail |
| Scope completely unknown | UI, API, both? |
| No inferable AC | Business context only |
| Several features not separated | Impossible to prioritize coverage |
| Non-existent technical dependency | An endpoint that doesn't exist yet |

- **Critical gap** → create `.qa/.tmp/<ID>/gaps.md`, notify `⛔ Issue blocked — see .qa/.tmp/<ID>/gaps.md` and stop.
- **Minor gaps** → continue and mark `[inferred]` or `[assume — confirm]`.

---

## Step 5 — Expand with inferences

- **Source A — domain.** Per flow: limits and empties, concurrency and state (back, reload, expired session), permissions and roles, network (mid-flow failures, timeouts), characters and encoding. Mark `[inferred-domain]`.
- **Source B — the human's prompt.** Business constraints, technical context, previous failures. Mark `[inferred-prompt]`.

An inference never becomes a fact of the issue.

---

## Step 6 — Flows

- Happy path: one per independent main flow.
- Unhappy: literal ones from the issue + inferences from Step 5.
- Regression: what can break if the issue modifies something existing.

---

## Step 7 — Test data

Specific: not "a valid user", but "user with role `editor` and at least one draft". If not available: `[pending — define]`.

---

## Step 8 — Functional domain

Business area, not technical (`checkout`, not `api-orders`).

1. Check the Domains table in `.qa/INDEX.md`. If needed, `grep -rln "<ID>\|<title words>" .qa/*/CONTEXT.md`.
2. If no domain applies, propose one in kebab-case, 1–2 words. If there are several similar candidates, ask: don't silently create a new domain.
3. Load `.qa/<domain>/INDEX.md` and `.qa/<domain>/CONTEXT.md` before writing the analysis. Don't load plans or features: you don't need them to analyze.

---

## Step 9 — Update the domain

**New domain:** create `.qa/<domain>/INDEX.md` and `.qa/<domain>/CONTEXT.md` from the templates in `project-setup/assets/qa-skeleton/domain/` and add the domain row to `.qa/INDEX.md` (one line).

**Always:**

- `CONTEXT.md` → row in "Analyzed issues". If the issue adds an E2E flow, a crossover with another domain, fixtures, or changes the main flow, update that section.
- Domain `INDEX.md` → "Reference documentation" with the new pages or frames, by epic, without duplicates.
- Respect the budgets (CONTEXT ≤ 300 lines, domain index ≤ 150). If you go over, compact: what is no longer current goes to `HISTORY.md` with date and reason, and CONTEXT keeps a one-line pointer. Never delete without moving.

---

## Step 10 — Close

1. Write `analysis.md` from the template.
2. If the team has an active documentation destination for the analysis, leave the line `Offerable documentation: <destination>` in the handoff. Don't write anything outside the repo.
3. If you run as `qa-explorer`, your output is the handoff (`handoff-analysis.md`).

---

## Quality rules

- **The domain is the main context.** Load it before analyzing; don't load anything else from `.qa/`.
- **The wiki is searched by epic**, never by the individual issue.
- **Literal over general:** "the save button doesn't work in Safari" is not generalized to "browser incompatibility".
- **Separate knowing from assuming:** every inference carries its origin marker.
- **Temporary analysis, persistent domain.**
- **Block before generating garbage.**
- **Never write to a tracker or a wiki** from this skill.

---

## References

- ID resolution and reading per tracker → `references/tracker-adapters.md`
- Wiki and design → `references/sources.md`
- Issues split by layer → `references/split-issues.md`
- Issue types → `references/issue-patterns.md`
- Long PRDs → `references/prd-extraction.md`
- `analysis.md` and `gaps.md` templates → `references/templates.md`
