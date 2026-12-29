# Cucumber Patterns — Cypress (UI)

> Reference patterns for `test-codegen`. Load them only when the repo has no house convention that covers the case. The rules in `.qa/conventions/` and `.qa/CONFIG.md` always win over this file.

Patterns for situations that go beyond the basic flow.

Related: [setup.md](setup.md) · [api-patterns.md](api-patterns.md) · [api-setup.md](api-setup.md)

---

## Passing state between steps of the same scenario

In Cypress Cucumber there's no `world` object like in other runners.
State is passed using Cypress aliases (`cy.as()`):

```typescript
// Step that creates a resource and saves the ID
Given('a test user exists', () => {
  cy.request('POST', '/api/users', {
    email: `qa-${Date.now()}@test.com`,
    role: 'editor',
    name: 'QA User',
  })
  .its('body.id')
  .as('userId')  // available in later steps of the same scenario
})

// Step that uses the saved ID
Then('the user appears in the list', function() {
  // Use function() to access this.userId
  cy.get('@userId').then(userId => {
    cy.get(`[data-testid="user-${userId}"]`).should('be.visible')
  })
})

// Cleanup using the ID
After(function() {
  if (this.userId) {
    cy.request('DELETE', `/api/users/${this.userId}`)
  }
})
```

---

## Data Tables in steps

For steps that receive tables from the `.feature`:

```gherkin
Given the following products exist in the system:
  | name            | price | stock |
  | Laptop Pro      | 1500  | 10    |
  | Wireless Mouse  | 25    | 50    |
```

```typescript
Given('the following products exist in the system',
  (dataTable: DataTable) => {
    // badeball exports DataTable
    const products = dataTable.hashes()
    // hashes() converts the table into an array of objects using the first row as keys
    // [{ name: 'Laptop Pro', price: '1500', stock: '10' }, ...]

    products.forEach(product => {
      cy.request('POST', '/api/products', {
        name: product.name,
        price: parseFloat(product.price),
        stock: parseInt(product.stock),
      })
    })
  }
)
```

For tables without a header (raw):
```typescript
Given('the user IDs are:', (dataTable: DataTable) => {
  const ids = dataTable.raw().flat() // ['id-1', 'id-2', ...]
})
```

---

## cy.intercept in steps

```typescript
// Step that sets up a mock before the action
Given('the server responds with an error when creating a user', () => {
  cy.intercept('POST', '/api/users', { statusCode: 500 }).as('createUser')
})

// Step that verifies the request
Then('the request was sent with the correct data', () => {
  cy.wait('@createUser').its('request.body').should('deep.include', {
    email: 'test@test.com',
    role: 'editor',
  })
})

// Step that verifies the call was made
Then('the users endpoint was called', () => {
  cy.wait('@createUser')
})
```

---

## Tag-conditional hooks

The tags in the examples are illustrative: use the ones defined in
`.qa/conventions/naming.md`.

```typescript
// badeball
import { Before, After } from '@badeball/cypress-cucumber-preprocessor'

// Auth by role
Before({ tags: '@auth or @auth.editor' }, () => {
  cy.visit('/login')
  cy.getByLabel('Email').type(Cypress.env('EDITOR_EMAIL'))
  cy.getByLabel('Password').type(Cypress.env('EDITOR_PASSWORD'))
  cy.contains('button', 'Log in').click()
  cy.url().should('include', '/dashboard')
})

Before({ tags: '@auth.admin' }, () => {
  cy.visit('/login')
  cy.getByLabel('Email').type(Cypress.env('ADMIN_EMAIL'))
  cy.getByLabel('Password').type(Cypress.env('ADMIN_PASSWORD'))
  cy.contains('button', 'Log in').click()
  cy.url().should('include', '/dashboard')
})

// Seed data before the scenario
Before({ tags: '@seed.products' }, () => {
  cy.request('POST', '/api/test/seed/products')
})

// Cleanup after the scenario
After({ tags: '@cleanup' }, function() {
  if (this.createdResourceId) {
    cy.request('DELETE', `/api/resources/${this.createdResourceId}`)
  }
})
```

---

## Scenario Outline — verify all cases

```gherkin
Scenario Outline: Form field validation
  Given the user is on the registration form
  When they enter "<value>" in the "<field>" field
  And they submit the form
  Then they see the error "<message>"

  Examples:
    | field    | value | message              |
    | email    |       | Email is required    |
    | email    | bad   | Invalid email format |
    | password |       | Password is required |
```

```typescript
When('they enter {string} in the {string} field', (value: string, field: string) => {
  // Map the field name to a selector
  const fieldSelectors: Record<string, string> = {
    'email':    'Email',
    'password': 'Password',
    'name':     'Full name',
  }
  const label = fieldSelectors[field] ?? field
  cy.getByLabel(label).clear()
  if (value) cy.getByLabel(label).type(value)
})
```

---

## Steps shared between features

Create a common steps file that loads automatically:

```typescript
// badeball: cypress/support/step_definitions/common.steps.ts
// (register it in .cypress-cucumber-preprocessorrc.json)

// bahmutov: cypress/support/step_definitions/common.steps.ts
// (loads automatically)

import { Given, When, Then } from '@badeball/cypress-cucumber-preprocessor'

Given('the user is on the {string} page', (pageName: string) => {
  const routes: Record<string, string> = {
    'login':      '/login',
    'dashboard':  '/dashboard',
    'profile':    '/profile',
    'users':      '/users',
  }
  cy.visit(routes[pageName.toLowerCase()] ?? `/${pageName.toLowerCase()}`)
})

Then('the URL contains {string}', (path: string) => {
  cy.url().should('include', path)
})

Then('they see the text {string}', (text: string) => {
  cy.contains(text).should('be.visible')
})

Then('they do not see the text {string}', (text: string) => {
  cy.contains(text).should('not.exist')
})

When('they click {string}', (text: string) => {
  cy.contains('button, a, [role="button"]', text).click()
})
```

---

## Checking accessibility in steps

```bash
npm install --save-dev cypress-axe
```

```typescript
// cypress/support/e2e.ts
import 'cypress-axe'

// Reusable accessibility step
Then('the page has no accessibility errors', () => {
  cy.injectAxe()
  cy.checkA11y(undefined, {
    runOnly: ['wcag2a', 'wcag2aa'],
  })
})
```

---

## Debugging steps not found

When Cypress can't find a step definition, it shows:

```
Step implementation missing for:
  Given the user is on the login page
```

Check:
1. The preprocessor import is correct (`@badeball` vs `bahmutov`)
2. The steps file is in the correct location for the preprocessor
3. The step text in the `.feature` matches the step definition pattern
   exactly (including spaces and capitalization)
4. For badeball: the file is in `stepDefinitions` of `.cypress-cucumber-preprocessorrc.json`

To list all implemented steps:
```bash
npx cypress run --env grepFilterSpecs=true,grepDryRun=true
```
