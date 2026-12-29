# Step 1 — Detect

Single responsibility: understand the repo and the environment without asking what can be seen. Writes no files.

## 1a — AI tool and responsible human

- `<ai-dir>`: `.claude/` or `.cursor/` (see SKILL.md).
- Package installation: `plugin`, `copy` or `both` (see SKILL.md).
- Human who decides in this session: `git config user.name` (and email only to display it). If there is none, ask. Confirm it: it will sign the setup decisions.

## 1b — Frameworks and surfaces

| Signal | Framework |
|---|---|
| `playwright.config.ts` / `.js` | playwright-ts / playwright-js |
| `cypress.config.*` | cypress (with `@badeball/cypress-cucumber-preprocessor` or similar → cypress-cucumber) |
| `.maestro/` or `.yaml` flows with `appId:` | maestro |
| `behave.ini`, or `features/` + `steps/` in Python | behave |
| `pytest.ini` / `conftest.py` + `pytest-bdd` | pytest-bdd |
| `@cucumber/cucumber` in `package.json` | cucumber-js |
| `io.cucumber` in `pom.xml` / `build.gradle` | cucumber-jvm |
| `wdio.conf.*` | webdriverio |
| `detox` in `package.json` | detox |
| Nothing | gherkin-only |

Record the version if it is in `package.json`, `pyproject.toml` or equivalent.

If there is a Playwright config **and** `@cucumber/cucumber`, check which one the test script runs. Playwright may be only the driver (`cucumber-js` + `chromium.launch` or `_electron.launch` in the support files): then the framework is `cucumber-js` and the Playwright config's browser projects do not apply. `_electron` means a desktop app.

A repo can have several surfaces (e.g. mobile UI with Maestro and API with Playwright). Detect each one separately: they will be different rows of "Test layout".

## 1c — Existing structure

Per surface, map what already exists (path or "not found"):

```
features:      automatable .feature files
manual:        manual .feature files
specs / flows: test code
pages:         page / screen objects or locator modules
fixtures:      data and fixtures
helpers:       helpers and HTTP clients
```

Read 1–2 representative files of each type to infer, without asking: suffixes, class names, how scenario IDs are written in tests, selector pattern, data pattern, tags in use, whether there are fixed waits.

## 1d — Runner, environments and reports

- Scripts in `package.json`, `Makefile`, `tox.ini`, etc. → commands to run each surface and whether they filter by tag.
- `.env.example`, per-environment configs → environment names and variables (never values).
- Existing report folders.

## 1e — Tracker and sources

- Hints in the repo: templates in `.github/`, mentions of Jira/Linear/Azure in the README, ticket prefixes in commits (`git log --oneline -50`).
- Tools connected in this session: list the available MCP servers and their tools (tracker, wiki, design, test manager). Write down the exact names: Step 3 uses them for the agents.
- **Device drivers:** connected MCP servers that drive a browser, an emulator or a device; the repo's `.mcp.json` / `.cursor/mcp.json`; installed CLIs (`maestro`, `appium`, `adb`, `xcrun`). List the connected devices (`adb devices`, `xcrun simctl list devices booted`) without picking any.
- **Test manager:** MCP server, CLI, variables in `.env.example`, reporters in the runner's config, case keys in the `.feature` files or in the code.

## 1f — State of `.qa/`

- Does `.qa/` exist? `CONFIG.md`, `DECISIONS.md`, `INDEX.md`?
- Is there an old layout (e.g. `.qa/domains/*.md`, `.qa/PLANS-INDEX.md`, `.qa/plans/`)? If so, note it: Step 3 proposes the migration (see "Migration" in `steps/3-generate.md`).
- Is `.qa/.tmp/` in `.gitignore`?

## 1g — Installer proposal

If `.qa/SETUP-PROPOSAL.md` exists, read it now. It is a pre-study left by whoever installed the package: detected facts with their evidence, a proposal per Step 2 block and the conflicts the team must settle. Its facts are detection to confirm in the report; its proposals are Step 2 options. **None of it is a decision** until the human confirms it. Do not re-scan what it already proves with a path or commit; check only what may have changed.

## 1h — Report

Show a summary before asking anything:

```
Detection — step 1
AI tool: .claude · package {{VERSION}} as plugin | copy
Decision owner: <name>

Surfaces:
  Mobile UI — maestro 2.x — flows in mobile/.maestro/flows/, features in mobile/features/
  API       — playwright-ts 1.5x — specs in api/tests/, features in api/features/
Runner: npm run mobile:test (filters by tag), npm run api:test:<env>
Environments: local, test (TEST_ENV)
Tracker: Jira (probable prefix PROJ, from commits) — Atlassian MCP connected
Connected sources: Confluence (yes), Figma (no)
Devices: Playwright MCP connected; maestro installed without MCP; 1 active emulator
Test manager: case keys in the tags (@TC-120); no MCP or CLI
.qa/: does not exist | exists with old layout | exists

Inferred from files:
  Scenario IDs in the test title ("RU-01 — …")
  Selectors by native id
  No fixed waits

Could not detect: <list>
```

Ask for confirmation of the report (or corrections) before Step 2.
