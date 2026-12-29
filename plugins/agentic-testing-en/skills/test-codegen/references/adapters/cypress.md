# Adapter — Cypress

## Where each thing goes

- Specs in `cypress/e2e/` (or the repo's folder).
- Page objects in `cypress/support/pages/`, or the custom commands the repo already uses. If the repo already has page objects, do not add new `Cypress.Commands.add` for the same thing.

## Rules

- `cy.session` for login.
- `cy.intercept` only when the plan asks for a mock or the environment has no backend.
- `data-testid` or roles. Never `cy.wait(2000)`: wait on `intercept` aliases or retrying assertions.
- One `it` per Scenario, with the ID in the title.
- With Cucumber (`cypress-cucumber`): the `.feature` is executable; see also `generic-bdd.md`.

## Typical command

```
npx cypress run --spec <path/to/spec>
```

Deep patterns: `patterns/cypress/` or `patterns/cypress-cucumber/`.
