# Custom Commands Guide — Cypress

> Reference patterns for `test-codegen`. Load them only when the repo has no house convention that covers the case. The rules in `.qa/conventions/` and `.qa/CONFIG.md` always win over this file.

Reference for organizing, typing, and composing custom commands in Cypress
projects.

Related: [ui-patterns.md](ui-patterns.md)

---

## Organizing commands by domain

In large projects, split commands by domain instead of a single monolithic
file:

```
cypress/support/
├── commands/
│   ├── auth.commands.ts      ← login, logout, session
│   ├── ui.commands.ts        ← getByLabel, getByRole, shouldShowError
│   ├── api.commands.ts       ← request helpers, seed data
│   └── index.ts              ← imports all of them
├── e2e.ts                    ← imports commands/index.ts
└── index.d.ts                ← type declarations
```

```typescript
// cypress/support/commands/index.ts
import './auth.commands'
import './ui.commands'
import './api.commands'

// cypress/support/e2e.ts
import './commands'
```

---

## Full TypeScript typing

```typescript
// cypress/support/index.d.ts

declare global {
  namespace Cypress {
    interface Chainable {
      // Auth
      loginAs(role: UserRole): Chainable<void>
      logout(): Chainable<void>

      // UI helpers
      getByLabel(label: string): Chainable<JQuery<HTMLElement>>
      getByTestId(testId: string): Chainable<JQuery<HTMLElement>>
      shouldShowError(message: string): Chainable<void>
      shouldShowSuccess(message: string): Chainable<void>

      // API helpers
      createUser(overrides?: Partial<User>): Chainable<User>
      deleteUser(id: string): Chainable<void>
    }
  }
}

// Domain types
type UserRole = 'admin' | 'editor' | 'viewer'

interface User {
  id: string
  email: string
  role: UserRole
  name: string
}
```

---

## UI helper commands

```typescript
// cypress/support/commands/ui.commands.ts

// Select by label — base for accessible inputs
Cypress.Commands.add('getByLabel', (label: string) => {
  return cy.contains('label', label)
    .invoke('attr', 'for')
    .then(id => {
      if (id) return cy.get(`#${id}`)
      // Fallback: label wrapping the input
      return cy.contains('label', label).find('input, textarea, select')
    })
})

// Select by data-testid
Cypress.Commands.add('getByTestId', (testId: string) => {
  return cy.get(`[data-testid="${testId}"]`)
})

// Feedback assertions
Cypress.Commands.add('shouldShowError', (message: string) => {
  cy.get('[role="alert"]')
    .should('be.visible')
    .and('contain.text', message)
})

Cypress.Commands.add('shouldShowSuccess', (message: string) => {
  cy.get('[role="status"]')
    .should('be.visible')
    .and('contain.text', message)
})
```

---

## Auth commands by role

```typescript
// cypress/support/commands/auth.commands.ts

type UserRole = 'admin' | 'editor' | 'viewer'

const roleCredentials: Record<UserRole, { emailEnv: string; passwordEnv: string }> = {
  admin:  { emailEnv: 'ADMIN_EMAIL',  passwordEnv: 'ADMIN_PASSWORD' },
  editor: { emailEnv: 'EDITOR_EMAIL', passwordEnv: 'EDITOR_PASSWORD' },
  viewer: { emailEnv: 'VIEWER_EMAIL', passwordEnv: 'VIEWER_PASSWORD' },
}

Cypress.Commands.add('loginAs', (role: UserRole) => {
  const { emailEnv, passwordEnv } = roleCredentials[role]

  cy.visit('/login')
  cy.getByLabel('Email').type(Cypress.env(emailEnv))
  cy.getByLabel('Password').type(Cypress.env(passwordEnv))
  cy.contains('button', 'Login').click()
  cy.url().should('include', '/dashboard')
})

Cypress.Commands.add('logout', () => {
  cy.contains('button', 'Log out').click()
  cy.url().should('include', '/login')
})
```

---

## API commands for setup/teardown

```typescript
// cypress/support/commands/api.commands.ts

// Create data via API (faster than doing it through the UI)
Cypress.Commands.add('createUser', (overrides = {}) => {
  const user = {
    email: `qa-${Date.now()}@test.com`,
    role: 'editor',
    name: 'QA Test User',
    ...overrides,
  }

  return cy.request({
    method: 'POST',
    url: `${Cypress.env('API_BASE_URL')}/users`,
    body: user,
    headers: {
      Authorization: `Bearer ${Cypress.env('API_TOKEN')}`,
    },
  }).its('body')
})

Cypress.Commands.add('deleteUser', (id: string) => {
  cy.request({
    method: 'DELETE',
    url: `${Cypress.env('API_BASE_URL')}/users/${id}`,
    headers: {
      Authorization: `Bearer ${Cypress.env('API_TOKEN')}`,
    },
    failOnStatusCode: false, // don't fail if it was already deleted
  })
})

// Usage in the spec
it('displays created user in the list', () => {
  cy.createUser({ name: 'Test User' }).then((user) => {
    cy.visit('/users')
    cy.contains(user.name).should('be.visible')
    cy.deleteUser(user.id) // cleanup
  })
})
```

---

## Table / dynamic list commands

```typescript
Cypress.Commands.add('getRowByText', (text: string) => {
  return cy.contains('tr', text)
})

// Usage
cy.getRowByText('Juan García')
  .contains('button', 'Edit')
  .click()
```

---

## Avoiding common mistakes in custom commands

**Don't use arrow functions in commands that use `this`:**
```typescript
// ❌ Arrow function loses the Cypress context
Cypress.Commands.add('loginAs', (role) => {
  this.someProperty // undefined — arrow function doesn't have Cypress's this
})

// ✅ Function declaration keeps the context
Cypress.Commands.add('loginAs', function(role) {
  // this is available if you need to access the context
})
```

**Don't chain commands after cy.session incorrectly:**
```typescript
// ❌ cy.session doesn't return a Chainable of the user
cy.session('editor', () => { ... }).then(user => { ... }) // error

// ✅ cy.session only manages the session — the rest goes after
cy.session('editor', () => { ... })
cy.visit('/dashboard') // continue normally
```

**Assert commands must handle the missing-element case:**
```typescript
// ✅ Wait for visibility before checking text
Cypress.Commands.add('shouldShowError', (message: string) => {
  cy.get('[role="alert"]', { timeout: 5000 }) // wait for it to appear
    .should('be.visible')
    .and('contain.text', message)
})
```
