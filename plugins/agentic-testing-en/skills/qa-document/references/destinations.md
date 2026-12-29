# Documentation destinations

Tool names change depending on the connected MCP, CLI or API. Use the operations, not fixed names. If there's no write access, the destination becomes `file`.

## Tracker (Jira, GitHub, Linear, Azure DevOps)

If `.qa/integrations/tracker.md` exists, follow its procedure: exact tools, subtask type and the names the team uses.

| Action | When it fits | Notes |
|---|---|---|
| `comment` | Leave a record on the issue without creating structure | The least invasive option. Start with a fixed title so it can be updated ("QA — Analysis", "QA — Scenarios") |
| `subtask:<name>` | The team works with QA subtasks | Use the **name the team already uses**. Before creating, check whether a QA subtask already exists (even with another name, e.g. "QA - Validate") and ask whether to use that one |
| `linked issue` | Validation lives in an issue separate from the development one | Find the validation issue through the link type the team uses |
| `field:<name>` | The team has a custom field (e.g. "Test cases") | Update only that field |
| `bug` | A confirmed `system-defect` group | One per cause. Title with the layer and the symptom; sections: where (endpoint or screen), how to reproduce, observed, expected, impact on the suite ("the test stays red, without relaxing the assertion"). Reproduce before writing. Unassigned, unless the team says otherwise |

Per-tracker details:

- **Jira:** resolve the site / cloudId once per session. Subtask type: resolve it from the project metadata (the name varies: `Subtask`, `Sub-task`, `Subtarea`). Content in markdown if the MCP supports it.
- **GitHub:** comments or sub-issues. Don't open PRs.
- **Linear:** comment or sub-issue.
- **Azure DevOps:** comment or child work item.

## Test manager (any)

The how is in `.qa/integrations/test-manager.md`: tool, command, endpoint or file format per capability, fields and statuses. Here, the what. If a capability is listed as `not available`, use its alternative and say so in the preview.

| Action | Content |
|---|---|
| `test case` | One case per scenario (not per Example). Stable key: the scenario ID (`AB-01`). Link to the issue or requirement via the traceability tag (`@<issue-ID>` or the form in CONFIG → Gherkin tags). Steps = Given/When/Then from the `.feature` |
| `test execution` | One execution per run, with environment, version, device and who did it. Inside, one result per case: status according to the "Statuses" table, evidence, and for failures expected, observed and bug if any |

Order for reporting an execution:

1. Resolve the case of each ID: the plan's "Case" column → search by scenario ID → does not exist.
2. If cases are missing, the preview includes creating them as separate payloads. The human can approve the execution without them: those IDs stay only in the report.
3. Open the new execution, or use the one the team indicated (cycle, run, plan, version).
4. Report one result per case and attach the evidence.

- **The first publication in a newly connected tool is a single case.** It is the first one if no plan has a value in the "Case" column. The preview carries everything, but asks for OK only for payload 1: it is written, the human looks at how it turned out in the tool, and only then is the rest offered. If the human would rather publish everything at once, that is their call.
- **Many cases:** the preview shows the full table of IDs and statuses, and one complete payload as an example.
- **If something fails halfway:** stop and return what was written and what was not. Don't retry blindly: it can duplicate.
- **No write access or `import` level:** generate the file with the profile's columns. Without a profile, a CSV with ID, title, precondition, steps, expected result, issue and, if it is an execution, result, environment, version, date and evidence. Many tools also import `.feature` or JUnit XML: use it if the profile says so.
- When uploading scenarios, warn that those IDs become "uploaded" (not reused).

## Wiki (Confluence, Notion)

| Action | Content |
|---|---|
| `page` | Regression result, coverage summary for a domain |

One page per run or per domain, with a stable title so it can be updated. Technical content in a section separate from the business content.

## File (`file:<path>`)

Local export for manual upload or to attach: `.qa/.tmp/<ID>/export/` (gitignored) unless the team declares another path. Formats: markdown, CSV, `.feature`, HTML.
