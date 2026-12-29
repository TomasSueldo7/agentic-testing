---
name: qa-document
description: Documents QA artifacts outside the repo (analysis, scenarios, run results, bugs) in the destination the team chose — tracker, test manager such as Xray, Zephyr or TestRail, wiki, or exportable file. Activate with "document this in Jira", "upload the scenarios to Xray", "publish the regression result", "create the bug", or when qa-documenter receives a dispatch. Always in two steps — payload preview and, with explicit OK, writing. Optional in the flow.
---

# qa-document

Documenting outside the repo is **optional** and the team decides it. This skill doesn't decide what gets documented: it executes what CONFIG → "External documentation" declares or what the human asks for at the moment, always with their OK.

Read `.qa/CONFIG.md` → "External documentation" and → "Tracker". Load only the artifact to document.

## Two steps, always

| Step | Dispatch | What it does | Writes outside |
|---|---|---|---|
| Preview | `document-preview` | Builds the exact payload per destination and leaves it in the handoff | No |
| Execution | `document-run` | Writes **only** what was approved, identical to the preview | Yes |

Never execute with a payload different from the approved one. If something changed between preview and execution (the issue already has that subtask, the case already exists), stop and go back to preview.

## Step 1 — Resolve what and where

1. **What:** analysis (`analysis.md`), scenarios (Traceability rows with `@<ID>` + `.feature` paths), run result (`## Groups` section of `handoff-diagnose.md` + totals), bug (a `system-defect` group).
2. **Where and how:** the matching CONFIG row, or what the human asked for. If there's no row and the human didn't name a destination, ask. Don't propose a destination on your own.
3. **Access:** whatever CONFIG declares (MCP, CLI, API). If there's no write access, the destination becomes `file` (export for manual upload) and you warn about it.

Procedure per destination: `references/destinations.md`.

## Step 2 — Preview

Reading, without asking permission: check whether what you're about to create already exists (previous comment, subtask with that name, test case with that ID, page with that title). If it exists, the action is **update**, not create.

Build the handoff `handoff-document.md`:

```markdown
# Handoff — Documenter — document — <ID>

**Status:** preview
**Source:** <artifact(s)>

| # | Destination | Action | Where | Create / update | Assigned to |
|---|---|---|---|---|---|
| 1 | jira | comment | PROJ-123 | create | — |

## Payload 1
<exact content, or summary + path to the full file in .qa/.tmp/<ID>/export/>

## Risks
- <e.g. the issue already has a "QA - Validate" subtask created by the team; do we use that one?>

## Questions for the human
- [ ] Do I write payloads 1..N? (can approve by number)
```

## Step 3 — Execution (only with OK)

1. Execute each approved payload, in order.
2. If one fails, stop: don't continue with the rest without reporting.
3. Identity: if the destination assigns or signs, use the session's human (resolved with the tracker or confirmed by the coordinator), never a fixed user.
4. Return keys and links of what was created or updated.

## Step 4 — Record

- In `.qa/<domain>/CONTEXT.md` → "Analyzed issues", "Documented in" column: destination + key.
- If scenarios were uploaded to a test manager and CONFIG → "Scenario IDs" defines that this counts as "uploaded", note in `.qa/<domain>/INDEX.md` that those IDs are no longer reused.

## Rules

- Always optional. If the human says no, don't insist.
- An OK applies to the payload that was shown, not to "documenting in general".
- Never document a blocked analysis (`gaps.md`) or a plan without scenarios for the issue.
- Never delete or overwrite content written by humans in the destination: add or update only what this skill created before.
- No secrets, credentials or personal data in the payload.
