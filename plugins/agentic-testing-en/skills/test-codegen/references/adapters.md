# Adapters — index

Load **only one** adapter. It is short on purpose: where each thing goes, non-negotiable rules and the typical command. The detail lives in `patterns/<framework>/` and is loaded only when needed (see SKILL.md, Step 1).

| CONFIG key / signal | Adapter | Deep patterns |
|---|---|---|
| playwright-ts / playwright-js | `adapters/playwright.md` | `patterns/playwright/` |
| cypress | `adapters/cypress.md` | `patterns/cypress/` |
| cypress-cucumber | `adapters/cypress.md` + `adapters/generic-bdd.md` | `patterns/cypress-cucumber/` |
| maestro | `adapters/maestro.md` | — |
| behave / pytest-bdd | `adapters/python-bdd.md` | `patterns/behave/` |
| cucumber-js (Playwright as the driver, web or Electron) | `adapters/cucumber-js.md` + `adapters/generic-bdd.md` | `patterns/playwright/` (page objects only) |
| cucumber-jvm / webdriverio / detox | `adapters/generic-bdd.md` | — |

If your runner is not listed, use `adapters/generic-bdd.md` and put the repo's real conventions above the adapter.

The conventions of *this* repo do not go here: they go in `.qa/conventions/` and they win.
