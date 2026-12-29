# Patrones de Cypress (UI) — Referencia avanzada

> Patrones de referencia para `test-codegen`. Se cargan solo cuando el repo no tiene una convención propia que cubra el caso. Las reglas de `.qa/conventions/` y de `.qa/CONFIG.md` siempre ganan sobre este archivo.

Patrones para situaciones que van más allá del flujo básico.

Relacionado: [custom-commands.md](custom-commands.md)

---

## cy.intercept — Mockear y espiar requests

```typescript
// Mockear respuesta de API
cy.intercept('GET', '/api/users', { fixture: 'users.json' }).as('getUsers')
cy.visit('/users')
cy.wait('@getUsers')

// Mockear error
cy.intercept('POST', '/api/users', { statusCode: 500 }).as('createUserFail')

// Modificar la respuesta real (spy + transform)
cy.intercept('GET', '/api/users', (req) => {
  req.reply((res) => {
    res.body.users = res.body.users.slice(0, 3) // solo los primeros 3
  })
})

// Esperar y verificar el request
cy.intercept('POST', '/api/login').as('loginRequest')
cy.contains('button', 'Login').click()
cy.wait('@loginRequest').its('request.body').should('deep.equal', {
  email: 'qa@test.com',
  password: '***'
})
```

Cuándo usar `cy.intercept`:
- Escenarios de error difíciles de reproducir en el backend
- Tests de loading states (simular una respuesta lenta)
- Verificar que el frontend envía el payload correcto

Cuándo NO usarlo:
- Happy path principal — siempre contra el backend real
- Tests E2E que verifican el stack completo

---

## cy.session — Cachear la autenticación

Para reducir el tiempo de ejecución en suites grandes:

```typescript
// En commands.ts
Cypress.Commands.add('loginWithSession', (role: string) => {
  cy.session(
    role, // cache key — una sesión por rol
    () => {
      // Este bloque solo corre si la sesión no está cacheada
      cy.visit('/login')
      cy.getByLabel('Email').type(Cypress.env(`${role.toUpperCase()}_EMAIL`))
      cy.getByLabel('Password').type(Cypress.env(`${role.toUpperCase()}_PASSWORD`))
      cy.contains('button', 'Login').click()
      cy.url().should('include', '/dashboard')
    },
    {
      validate() {
        // Verificar que la sesión sigue siendo válida
        cy.request('/api/me').its('status').should('eq', 200)
      }
    }
  )
})
```

`cy.session` vs `beforeEach` con login:
- `cy.session` → más rápido (login una vez por rol por suite)
- `beforeEach` con login → más simple, más predecible
- Usa `cy.session` cuando el login es lento (MFA, OAuth, etc.)

---

## Manejo de iframes

Cypress no soporta iframes de forma nativa. Opciones:

```typescript
// Opción A: plugin cypress-iframe
import 'cypress-iframe'
cy.frameLoaded('#iframe-id')
cy.iframe('#iframe-id').find('button').click()

// Opción B: acceso manual con .its()
cy.get('#iframe-id')
  .its('0.contentDocument.body')
  .should('not.be.empty')
  .then(cy.wrap)
  .find('button')
  .click()
```

---

## Upload de archivos

Requiere el plugin `cypress-file-upload` o Cypress 9.3+:

```typescript
// Cypress 9.3+ nativo
cy.get('input[type="file"]').selectFile('cypress/fixtures/sample.pdf')

// Múltiples archivos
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

## Navegación y estados de URL

```typescript
// Verificar URL con parámetros
cy.url().should('include', '/users?page=2&sort=email')

// Navegar con query params
cy.visit('/users', { qs: { page: 2, sort: 'email' } })

// Historial del browser
cy.go('back')
cy.go('forward')
cy.reload()
```

---

## Manejo de ventanas y pestañas

Cypress no soporta múltiples pestañas de forma nativa.
Para links que abren en una pestaña nueva:

```typescript
// Verificar el atributo target sin abrir la pestaña
cy.contains('a', 'Abrir documento')
  .should('have.attr', 'target', '_blank')
  .should('have.attr', 'href')
  .and('include', '/docs/')

// Forzar que el link abra en la misma pestaña
cy.contains('a', 'Abrir documento').invoke('removeAttr', 'target').click()
```

---

## Timeouts y retry

```typescript
// Timeout personalizado para elementos lentos
cy.get('[data-testid="async-result"]', { timeout: 15000 }).should('be.visible')

// Retry automático de assertions
cy.get('[data-testid="counter"]').should('have.text', '3') // reintenta hasta que se cumpla

// Esperar una condición de negocio
cy.get('[data-testid="status"]').should('not.have.text', 'Procesando')
```

---

## Soft assertions con callbacks de should

```typescript
// Verificar múltiples condiciones sin detenerse en la primera falla
cy.get('[data-testid="user-card"]').should(($card) => {
  expect($card.find('[data-testid="name"]')).to.contain('Juan García')
  expect($card.find('[data-testid="role"]')).to.contain('Editor')
  expect($card.find('[data-testid="status"]')).to.contain('Activo')
})
```

---

## Datos de prueba con fixtures dinámicas

```typescript
// Generar datos únicos para evitar colisiones
const uniqueEmail = `qa-${Date.now()}@test.com`

// Cargar la fixture y modificarla
cy.fixture('users').then((users) => {
  const testUser = { ...users.validUser, email: uniqueEmail }
  cy.request('POST', '/api/users', testUser)
})
```

---

## Accesibilidad

```typescript
// Con cypress-axe
import 'cypress-axe'

cy.visit('/login')
cy.injectAxe()
cy.checkA11y()

// Solo verificar elementos específicos
cy.checkA11y('[data-testid="login-form"]')

// Excluir reglas específicas
cy.checkA11y(null, {
  rules: { 'color-contrast': { enabled: false } }
})
```
