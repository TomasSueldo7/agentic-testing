# QA Project Config

> Read this file at the start of any skill in the flow. If a value says `TODO`, stop and ask: do not invent.
> Describes **only the current state**. The history and the reason behind each value live in `DECISIONS.md` (`D-NNN` column or note).
> Budget: 250 lines. If a cell needs more than one line, the detail goes to a convention or to DECISIONS.md.

## Identity

| Field | Value | Decision |
|---|---|---|
| Package version | {{VERSION}} (`plugin` / `copy`) | |
| Scenario language | TODO (es / en / …) | |
| Product name | TODO | |
| Default ticket prefix | TODO (empty = do not expand bare IDs) | |

## Tracker (read)

| Field | Value | Decision |
|---|---|---|
| Type | none (`jira` / `github` / `linear` / `azure-devops` / `none`) | |
| Project / space | — | |
| Access | — (MCP and server name, CLI or "pasted text") | |
| Does the diagnosis read the tracker? | no (yes = `qa-diagnostic` cross-checks open bugs, read only) | |
| Traceability target | issue (`issue` = the analyzed issue; `parent-requirement` = the requirement the issue covers, and how it is found: parent, link type) | |

If `Type` is `none`, the input is pasted text, a PRD or a local file. Never try to create issues.

## Sources

The team declares which sources it uses. A declared source with access is used; an undeclared one is not searched.

| Source | Used? | Access | Notes |
|---|---|---|---|
| Wiki (Confluence, Notion, …) | no | — | Searched by epic / parent, never by the individual issue |
| Design (Figma, …) | no | — (MCP / screenshots) | With MCP: read by the coordinator and qa-explorer. Without MCP: screenshots. Do not block only because design is missing |
| Product repo | no | — | For code context outside this repo |
| API contracts (OpenAPI/Swagger) | no | — | Path or URL |

## QA artifact layout

| Artifact | Path |
|---|---|
| Root index | `.qa/INDEX.md` |
| Decisions | `.qa/DECISIONS.md` |
| Domain index | `.qa/<domain>/INDEX.md` |
| Domain context | `.qa/<domain>/CONTEXT.md` |
| Plan | `.qa/<domain>/<capability>.md` |
| Attack plan (only on request) | `.qa/<domain>/attack-plan.md` |
| Analysis, gaps, handoffs (temporary, gitignored) | `.qa/.tmp/<ID>/` |

## Test layout

One row per surface this repo automates.

| Scope | Framework | Features (.feature) | Code | Command | Detection signals |
|---|---|---|---|---|---|
| UI | TODO | TODO (e.g. `features/ui/<epic>/<story>.feature`) | TODO | TODO | TODO |
| API | TODO | TODO | TODO | TODO | TODO |

Frameworks with an adapter in `test-codegen`: `playwright-ts`, `playwright-js`, `cypress`, `cypress-cucumber`, `maestro`, `behave`, `pytest-bdd`, `cucumber-js`, `cucumber-jvm`, `webdriverio`, `detox`, `gherkin-only`.

### `.feature` routing (automation × scope × level)

Level: `—` if the team does not split folders by test level (e.g. component vs E2E). If it does, one row per level.

| Automation | Scope | Level | Root folder |
|---|---|---|---|
| `@auto-candidate` / `@possible-auto` | UI | — | TODO |
| `@auto-candidate` / `@possible-auto` | API | — | TODO |
| `@manual` | UI | — | TODO |
| `@manual` | API | — | TODO |

## Surfaces the framework cannot drive (optional)

Parts of the product the framework cannot interact with or assert on (a game-engine or WebGL canvas, native OS dialogs, hardware). A scenario whose When or Then depends on one of them is `@manual`.

| Surface | How it is recognized in a requirement | Decision |
|---|---|---|

## Issues split by layer (optional)

Empty if the team does not split a feature into several tickets by layer.

| Tag in the title | Means | Scope | Where it is tested | This repo? |
|---|---|---|---|---|

## Environments and execution

| Field | Value | Decision |
|---|---|---|
| Environments | TODO (e.g. `local`, `test`) | |
| Can the agent's environment run tests? | TODO (yes / no / with preconditions) | |
| Preconditions to run | TODO (VPN, device, seed, …) | |
| Run the slice in codegen | yes | |
| Run the slice in review | yes | |

## Manual execution and devices

Whatever is not automated is run by `qa-tester` on the real app, or by a human with a checklist. Tool, environments, accounts and rules: `.qa/integrations/device.md`.

| Field | Value | Decision |
|---|---|---|
| Can the agent run scenarios on the app? | TODO (yes / no) | |
| Surfaces with a driver | TODO (e.g. `web: playwright`, `mobile: maestro`) | |
| Default route for what can be automated | automate (`automate` / `manual-agent` / `manual-human`) | |
| Evidence | `.qa/.tmp/<ID>/evidence/` | |
| Execution report | `.qa/<domain>/executions/<YYYY-MM-DD>-<slug>.md` | |
| Replay scripts | offer (`offer` / `always` / `no`), in `.qa/<domain>/replays/` | |

## Code conventions (codegen)

| Field | Value | Decision |
|---|---|---|
| Page / screen pattern | TODO (page-object / screen-object / locator modules / —) | |
| Data pattern | TODO (`fixtures` / `factories` / `api-setup` / `db-seed` / `mix`) | |
| Code language | TODO | |
| Lint / format | TODO | |
| Preferred selectors | TODO | |
| Forbidden in tests | fixed sleeps, hardcoded secrets, production users | |

## House conventions

Files in `.qa/conventions/` read by `test-codegen`, `test-review` and `test-diagnose`. On conflict, they win over the generic adapter. The team decides them in the setup and can change them whenever it wants (with its entry in DECISIONS.md).

| File | Mandatory? | Decision |
|---|---|---|
| `naming.md` | no | |
| `folders.md` | no | |
| `selectors.md` | no | |
| `data.md` | no | |
| `waits.md` | no | |
| `comments.md` | no | |

## Gherkin tags

Default scheme: `@<issue-ID> @<PREFIX>-<NN> @<domain>-<capability> @<type> @<scope> @<automation>`.
If the repo already uses other tag forms, map each role here: this table wins over the default scheme in `test-planning`. A role marked "no" is not written.

| Role | Tag form in this repo | Level (feature / scenario) | Mandatory? | Decision |
|---|---|---|---|---|
| Traceability | `@<issue-ID>` (or the target from Tracker → Traceability target) | scenario | yes | |
| Scenario ID | `@<PREFIX>-<NN>` | scenario | yes | |
| Plan | `@<domain>-<capability>` | scenario | yes | |
| Type | `@smoke` / `@regression` / `@e2e` / `@api` / `@ui` | scenario | yes | |
| Scope | `@happy-path` / `@edge-case` / `@unhappy-path` | scenario | yes | |
| Automation | `@auto-candidate` / `@possible-auto` / `@manual` | scenario | yes | |
<!-- | Other (team) | e.g. `@priority:P1` | scenario | yes | D-0NN | -->

| Automation tag | Means |
|---|---|
| `@auto-candidate` | Deterministic with the current data and environment |
| `@possible-auto` | Deterministic if the data or mock is prepared. Do not assume manual |
| `@manual` | Not automatable: hardware, native permissions or non-simulable preconditions. The agent can run it if the driver reaches it |

The tag says whether it **can be** automated. How it is covered in practice is the **route**, a column in the plan: `automate` / `manual-agent` / `manual-human`.

Look & Feel ("looks like the design") **does not generate a scenario**.

## Scenario IDs

| Field | Value | Decision |
|---|---|---|
| Prefix | 2–3 letters per story | |
| Numbering | sequential; a number never uploaded is reused; an uploaded ID is retired | |
| What counts as "uploaded"? | TODO (e.g. imported into Xray, published in the tracker) | |

## Defects and maintenance

| Field | Value |
|---|---|
| Classes | `system-defect` / `scenario-defect` / `test-defect` / `infra` / `undetermined` (nothing is acted on: the human decides with the evidence) |
| Automatic self-heal | no |
| Maintenance flow | `qa-diagnostic` → human gate → heal only if `test-defect` |

Never change a `.feature` to turn a `system-defect` green.

## Test manager (optional)

| Field | Value | Decision |
|---|---|---|
| Tool | none | |
| Profile | `.qa/integrations/test-manager.md` (exists only if it is connected) | |

## External documentation (optional)

What the team documents, where and when it is offered. Empty = the agent offers nothing unless the human asks. Every write asks for explicit OK at that moment.

| What | Destination | Action | When to offer it | Active | Decision |
|---|---|---|---|---|---|
<!-- | Analysis | jira | comment on the issue | when closing GATE_ANALYSIS | yes | D-005 | -->
<!-- | Scenarios | test manager | test case | when closing GATE_PLAN | no | | -->
<!-- | Manual execution | test manager | test execution | when closing GATE_EXECUTION | yes | | -->
<!-- | Automated run | test manager | test execution | when closing GATE_REVIEW | no | | -->
<!-- | Run result | confluence | page per regression | on request | yes | | -->

Possible actions: `comment`, `subtask:<name>`, `linked issue`, `field:<name>`, `test case`, `test execution`, `page`, `file:<path>`.

## Local tools

| Tool | Required? | What for |
|---|---|---|
