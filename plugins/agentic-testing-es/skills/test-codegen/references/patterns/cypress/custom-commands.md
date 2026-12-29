# Guía de custom commands — Cypress

> Patrones de referencia para `test-codegen`. Se cargan solo cuando el repo no tiene una convención propia que cubra el caso. Las reglas de `.qa/conventions/` y de `.qa/CONFIG.md` siempre ganan sobre este archivo.

Referencia para organizar, tipar y componer custom commands en proyectos Cypress.

Relacionado: [ui-patterns.md](ui-patterns.md)

---

## Organización de commands por dominio

En proyectos grandes, divide los commands por dominio en lugar de usar un
único archivo monolítico:

```
cypress/support/
├── commands/
│   ├── auth.commands.ts      ← login, logout, session
│   ├── ui.commands.ts        ← getByLabel, getByRole, shouldShowError
│   ├── api.commands.ts       ← request helpers, seed data
│   └── index.ts              ← importa todos
├── e2e.ts                    ← importa commands/index.ts
└── index.d.ts                ← declaraciones de tipos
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

## Tipado TypeScript completo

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

// Tipos del dominio
type UserRole = 'admin' | 'editor' | 'viewer'

interface User {
  id: string
  email: string
  role: UserRole
  name: string
}
```

---

## Commands de UI helpers

```typescript
// cypress/support/commands/ui.commands.ts

// Selector por label — base para inputs accesibles
Cypress.Commands.add('getByLabel', (label: string) => {
  return cy.contains('label', label)
    .invoke('attr', 'for')
    .then(id => {
      if (id) return cy.get(`#${id}`)
      // Fallback: label que envuelve al input
      return cy.contains('label', label).find('input, textarea, select')
    })
})

// Selector por data-testid
Cypress.Commands.add('getByTestId', (testId: string) => {
  return cy.get(`[data-testid="${testId}"]`)
})

// Assertions de feedback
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

## Commands de auth por rol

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
  cy.contains('button', 'Cerrar sesión').click()
  cy.url().should('include', '/login')
})
```

---

## Commands de API para setup/teardown

```typescript
// cypress/support/commands/api.commands.ts

// Crear datos vía API (más rápido que hacerlo por la UI)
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
    failOnStatusCode: false, // no fallar si ya fue eliminado
  })
})

// Uso en el spec
it('displays created user in the list', () => {
  cy.createUser({ name: 'Test User' }).then((user) => {
    cy.visit('/users')
    cy.contains(user.name).should('be.visible')
    cy.deleteUser(user.id) // cleanup
  })
})
```

---

## Commands de tablas / listas dinámicas

```typescript
Cypress.Commands.add('getRowByText', (text: string) => {
  return cy.contains('tr', text)
})

// Uso
cy.getRowByText('Juan García')
  .contains('button', 'Editar')
  .click()
```

---

## Evitar errores comunes en custom commands

**No uses arrow functions en commands que usan `this`:**
```typescript
// ❌ La arrow function pierde el contexto de Cypress
Cypress.Commands.add('loginAs', (role) => {
  this.someProperty // undefined — la arrow function no tiene el this de Cypress
})

// ✅ Una function declaration mantiene el contexto
Cypress.Commands.add('loginAs', function(role) {
  // this está disponible si necesitas acceder al contexto
})
```

**No encadenes commands después de cy.session de forma incorrecta:**
```typescript
// ❌ cy.session no devuelve un Chainable del usuario
cy.session('editor', () => { ... }).then(user => { ... }) // error

// ✅ cy.session solo maneja la sesión — el resto va después
cy.session('editor', () => { ... })
cy.visit('/dashboard') // continuar normalmente
```

**Los commands de assert deben manejar el caso de elemento ausente:**
```typescript
// ✅ Esperar la visibilidad antes de verificar el texto
Cypress.Commands.add('shouldShowError', (message: string) => {
  cy.get('[role="alert"]', { timeout: 5000 }) // esperar a que aparezca
    .should('be.visible')
    .and('contain.text', message)
})
```
