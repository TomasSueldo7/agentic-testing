# Documentation destinations

Tool names change depending on the connected MCP, CLI or API. Use the operations, not fixed names. If there's no write access, the destination becomes `file`.

## Tracker (Jira, GitHub, Linear, Azure DevOps)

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

## Test manager (Xray, Zephyr, TestRail)

| Action | Content |
|---|---|
| `test case` | One case per scenario (not per Example). Stable key: the scenario ID (`AB-01`). Link to the issue or requirement via the traceability tag (`@<issue-ID>` or the form in CONFIG → Gherkin tags). Steps = Given/When/Then from the `.feature` |
| `test execution` | Result of a run: one record per case with status and evidence (error excerpt, link to the report) |

- **Xray:** usually imports `.feature` files directly (that's why issue tags go first). If there's an API or CLI, import; if not, generate the `.feature` or the zip for manual upload.
- **Zephyr / TestRail:** if there's no integration, export a CSV with columns ID, title, precondition, steps, expected result, issue.
- When uploading scenarios, warn that those IDs become "uploaded" (not reused).

## Wiki (Confluence, Notion)

| Action | Content |
|---|---|
| `page` | Regression result, coverage summary for a domain |

One page per run or per domain, with a stable title so it can be updated. Technical content in a section separate from the business content.

## File (`file:<path>`)

Local export for manual upload or to attach: `.qa/.tmp/<ID>/export/` (gitignored) unless the team declares another path. Formats: markdown, CSV, `.feature`, HTML.
