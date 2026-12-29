# Cypress Patterns (UI) — Advanced Reference

> Reference patterns for `test-codegen`. Load them only when the repo has no house convention that covers the case. The rules in `.qa/conventions/` and `.qa/CONFIG.md` always win over this file.

Patterns for situations that go beyond the basic flow.

Related: [custom-commands.md](custom-commands.md)

---

## cy.intercept — Mocking and spying on requests

```typescript
// Mock an API response
cy.intercept('GET', '/api/users', { fixture: 'users.json' }).as('getUsers')
cy.visit('/users')
cy.wait('@getUsers')

// Mock an error
cy.intercept('POST', '/api/users', { statusCode: 500 }).as('createUserFail')

// Modify the real response (spy + transform)
cy.intercept('GET', '/api/users', (req) => {
  req.reply((res) => {
    res.body.users = res.body.users.slice(0, 3) // only the first 3
  })
})

// Wait for and verify the request
cy.intercept('POST', '/api/login').as('loginRequest')
cy.contains('button', 'Login').click()
cy.wait('@loginRequest').its('request.body').should('deep.equal', {
  email: 'qa@test.com',
  password: '***'
})
```

When to use `cy.intercept`:
- Error scenarios that are hard to reproduce on the backend
- Loading-state tests (simulating a slow response)
- Verifying that the frontend sends the correct payload

When NOT to use it:
- The main happy path — always against the real backend
- E2E tests that verify the full stack

---

## cy.session — Caching authentication

To reduce execution time on large suites:

```typescript
// In commands.ts
Cypress.Commands.add('loginWithSession', (role: string) => {
  cy.session(
    role, // cache key — one session per role
    () => {
      // This block only runs if the session isn't cached
      cy.visit('/login')
      cy.getByLabel('Email').type(Cypress.env(`${role.toUpperCase()}_EMAIL`))
      cy.getByLabel('Password').type(Cypress.env(`${role.toUpperCase()}_PASSWORD`))
      cy.contains('button', 'Login').click()
      cy.url().should('include', '/dashboard')
    },
    {
      validate() {
        // Verify the session is still valid
        cy.request('/api/me').its('status').should('eq', 200)
      }
    }
  )
})
```

`cy.session` vs `beforeEach` with login:
- `cy.session` → faster (login once per role per suite)
- `beforeEach` with login → simpler, more predictable
- Use `cy.session` when login is slow (MFA, OAuth, etc.)

---

## Handling iframes

Cypress doesn't support iframes natively. Options:

```typescript
// Option A: cypress-iframe plugin
import 'cypress-iframe'
cy.frameLoaded('#iframe-id')
cy.iframe('#iframe-id').find('button').click()

// Option B: manual access with .its()
cy.get('#iframe-id')
  .its('0.contentDocument.body')
  .should('not.be.empty')
  .then(cy.wrap)
  .find('button')
  .click()
```

---

## File upload

Requires the `cypress-file-upload` plugin or Cypress 9.3+:

```typescript
// Cypress 9.3+ native
cy.get('input[type="file"]').selectFile('cypress/fixtures/sample.pdf')

// Multiple files
cy.get('input[type="file"]').selectFile([
  'cypress/fixtures/file1.pdf',
  'cypress/fixtures/file2.pdf'
])

// Drag and drop
cy.get('[data-testid="drop-zone"]').selectFile('cypress/fixtures/sample.pdf', {
  action: 'drag-drop'
})
```

---

## Navigation and URL states

```typescript
// Verify a URL with parameters
cy.url().should('include', '/users?page=2&sort=email')

// Navigate with query params
cy.visit('/users', { qs: { page: 2, sort: 'email' } })

// Browser history
cy.go('back')
cy.go('forward')
cy.reload()
```

---

## Handling windows and tabs

Cypress doesn't support multiple tabs natively.
For links that open in a new tab:

```typescript
// Verify the target attribute without opening the tab
cy.contains('a', 'Open document')
  .should('have.attr', 'target', '_blank')
  .should('have.attr', 'href')
  .and('include', '/docs/')

// Force the link to open in the same tab
cy.contains('a', 'Open document').invoke('removeAttr', 'target').click()
```

---

## Timeouts and retry

```typescript
// Custom timeout for slow elements
cy.get('[data-testid="async-result"]', { timeout: 15000 }).should('be.visible')

// Automatic assertion retry
cy.get('[data-testid="counter"]').should('have.text', '3') // retries until true

// Wait for a business condition
cy.get('[data-testid="status"]').should('not.have.text', 'Processing')
```

---

## Soft assertions with should callbacks

```typescript
// Verify multiple conditions without stopping on the first failure
cy.get('[data-testid="user-card"]').should(($card) => {
  expect($card.find('[data-testid="name"]')).to.contain('Juan García')
  expect($card.find('[data-testid="role"]')).to.contain('Editor')
  expect($card.find('[data-testid="status"]')).to.contain('Active')
})
```

---

## Test data with dynamic fixtures

```typescript
// Generate unique data to avoid collisions
const uniqueEmail = `qa-${Date.now()}@test.com`

// Load a fixture and modify it
cy.fixture('users').then((users) => {
  const testUser = { ...users.validUser, email: uniqueEmail }
  cy.request('POST', '/api/users', testUser)
})
```

---

## Accessibility

```typescript
// With cypress-axe
import 'cypress-axe'

cy.visit('/login')
cy.injectAxe()
cy.checkA11y()

// Check only specific elements
cy.checkA11y('[data-testid="login-form"]')

// Exclude specific rules
cy.checkA11y(null, {
  rules: { 'color-contrast': { enabled: false } }
})
```
