# Adapter — Cypress

## Dónde va cada cosa

- Specs en `cypress/e2e/` (o la carpeta del repo).
- Page objects en `cypress/support/pages/`, o los custom commands que el repo ya use. Si el repo ya tiene page objects, no agregues `Cypress.Commands.add` nuevos para lo mismo.

## Reglas

- `cy.session` para el inicio de sesión.
- `cy.intercept` solo cuando el plan pide mock o el entorno no tiene backend.
- `data-testid` o roles. Nunca `cy.wait(2000)`: espera alias de `intercept` o aserciones con reintento.
- Un `it` por Scenario, con el ID en el título.
- Con Cucumber (`cypress-cucumber`): el `.feature` es ejecutable; ver también `generic-bdd.md`.

## Comando típico

```
npx cypress run --spec <ruta/al/spec>
```

Patrones profundos: `patterns/cypress/` o `patterns/cypress-cucumber/`.
