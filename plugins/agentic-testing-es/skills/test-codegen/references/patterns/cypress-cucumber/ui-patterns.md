# Patrones de Cucumber — Cypress (UI)

> Patrones de referencia para `test-codegen`. Se cargan solo cuando el repo no tiene una convención propia que cubra el caso. Las reglas de `.qa/conventions/` y de `.qa/CONFIG.md` siempre ganan sobre este archivo.

Patrones para situaciones que van más allá del flujo básico.

Relacionado: [setup.md](setup.md) · [api-patterns.md](api-patterns.md) · [api-setup.md](api-setup.md)

---

## Pasar estado entre steps del mismo scenario

En Cypress Cucumber no hay un objeto `world` como en otros runners.
El estado se pasa usando aliases de Cypress (`cy.as()`):

```typescript
// Step que crea un recurso y guarda el ID
Given('existe un usuario de prueba', () => {
  cy.request('POST', '/api/users', {
    email: `qa-${Date.now()}@test.com`,
    role: 'editor',
    name: 'QA User',
  })
  .its('body.id')
  .as('userId')  // disponible en los steps siguientes del mismo scenario
})

// Step que usa el ID guardado
Then('el usuario aparece en la lista', function() {
  // Usar function() para acceder a this.userId
  cy.get('@userId').then(userId => {
    cy.get(`[data-testid="user-${userId}"]`).should('be.visible')
  })
})

// Cleanup usando el ID
After(function() {
  if (this.userId) {
    cy.request('DELETE', `/api/users/${this.userId}`)
  }
})
```

---

## Data Tables en steps

Para steps que reciben tablas del `.feature`:

```gherkin
Given los siguientes productos existen en el sistema:
  | nombre       | precio | stock |
  | Laptop Pro   | 1500   | 10    |
  | Mouse Inalámbrico | 25 | 50    |
```

```typescript
Given('los siguientes productos existen en el sistema',
  (dataTable: DataTable) => {
    // badeball exporta DataTable
    const products = dataTable.hashes()
    // hashes() convierte la tabla en un array de objetos usando la primera fila como keys
    // [{ nombre: 'Laptop Pro', precio: '1500', stock: '10' }, ...]

    products.forEach(product => {
      cy.request('POST', '/api/products', {
        name: product.nombre,
        price: parseFloat(product.precio),
        stock: parseInt(product.stock),
      })
    })
  }
)
```

Para tablas sin header (raw):
```typescript
Given('los IDs de los usuarios son:', (dataTable: DataTable) => {
  const ids = dataTable.raw().flat() // ['id-1', 'id-2', ...]
})
```

---

## cy.intercept en steps

```typescript
// Step que configura un mock antes de la acción
Given('el servidor responde con error al crear usuario', () => {
  cy.intercept('POST', '/api/users', { statusCode: 500 }).as('createUser')
})

// Step que verifica el request
Then('se envió el request con los datos correctos', () => {
  cy.wait('@createUser').its('request.body').should('deep.include', {
    email: 'test@test.com',
    role: 'editor',
  })
})

// Step que verifica que se hizo la llamada
Then('se llamó al endpoint de usuarios', () => {
  cy.wait('@createUser')
})
```

---

## Hooks condicionales por tag

Los tags de los ejemplos son ilustrativos: usa los que define
`.qa/conventions/naming.md`.

```typescript
// badeball
import { Before, After } from '@badeball/cypress-cucumber-preprocessor'

// Auth por rol
Before({ tags: '@auth or @auth.editor' }, () => {
  cy.visit('/login')
  cy.getByLabel('Email').type(Cypress.env('EDITOR_EMAIL'))
  cy.getByLabel('Password').type(Cypress.env('EDITOR_PASSWORD'))
  cy.contains('button', 'Iniciar sesión').click()
  cy.url().should('include', '/dashboard')
})

Before({ tags: '@auth.admin' }, () => {
  cy.visit('/login')
  cy.getByLabel('Email').type(Cypress.env('ADMIN_EMAIL'))
  cy.getByLabel('Password').type(Cypress.env('ADMIN_PASSWORD'))
  cy.contains('button', 'Iniciar sesión').click()
  cy.url().should('include', '/dashboard')
})

// Seed de datos antes del scenario
Before({ tags: '@seed.products' }, () => {
  cy.request('POST', '/api/test/seed/products')
})

// Cleanup después del scenario
After({ tags: '@cleanup' }, function() {
  if (this.createdResourceId) {
    cy.request('DELETE', `/api/resources/${this.createdResourceId}`)
  }
})
```

---

## Scenario Outline — verificar todos los casos

```gherkin
Scenario Outline: Validación de campos del formulario
  Given el usuario está en el formulario de registro
  When ingresa "<valor>" en el campo "<campo>"
  And envía el formulario
  Then ve el error "<mensaje>"

  Examples:
    | campo    | valor | mensaje                    |
    | email    |       | El email es obligatorio    |
    | email    | bad   | Formato de email inválido  |
    | password |       | La contraseña es obligatoria |
```

```typescript
When('ingresa {string} en el campo {string}', (value: string, field: string) => {
  // Mapear el nombre del campo a su label
  const fieldSelectors: Record<string, string> = {
    'email':    'Email',
    'password': 'Contraseña',
    'nombre':   'Nombre completo',
  }
  const label = fieldSelectors[field] ?? field
  cy.getByLabel(label).clear()
  if (value) cy.getByLabel(label).type(value)
})
```

---

## Steps compartidos entre features

Crea un archivo de steps comunes que se cargue automáticamente:

```typescript
// badeball: cypress/support/step_definitions/common.steps.ts
// (registrar en .cypress-cucumber-preprocessorrc.json)

// bahmutov: cypress/support/step_definitions/common.steps.ts
// (se carga automáticamente)

import { Given, When, Then } from '@badeball/cypress-cucumber-preprocessor'

Given('el usuario está en la página {string}', (pageName: string) => {
  const routes: Record<string, string> = {
    'login':      '/login',
    'dashboard':  '/dashboard',
    'perfil':     '/profile',
    'usuarios':   '/users',
  }
  cy.visit(routes[pageName.toLowerCase()] ?? `/${pageName.toLowerCase()}`)
})

Then('la URL contiene {string}', (path: string) => {
  cy.url().should('include', path)
})

Then('ve el texto {string}', (text: string) => {
  cy.contains(text).should('be.visible')
})

Then('no ve el texto {string}', (text: string) => {
  cy.contains(text).should('not.exist')
})

When('hace clic en {string}', (text: string) => {
  cy.contains('button, a, [role="button"]', text).click()
})
```

---

## Verificar accesibilidad en steps

```bash
npm install --save-dev cypress-axe
```

```typescript
// cypress/support/e2e.ts
import 'cypress-axe'

// Step de accesibilidad reutilizable
Then('la página no tiene errores de accesibilidad', () => {
  cy.injectAxe()
  cy.checkA11y(undefined, {
    runOnly: ['wcag2a', 'wcag2aa'],
  })
})
```

---

## Debug de steps no encontrados

Cuando Cypress no encuentra un step definition, muestra:

```
Step implementation missing for:
  Given el usuario está en la página de login
```

Verifica:
1. Que el import del preprocessor sea el correcto (`@badeball` vs `bahmutov`)
2. Que el archivo de steps esté en la ubicación correcta para el preprocessor
3. Que el texto del step en el `.feature` coincida exactamente con el pattern
   del step definition (incluyendo espacios y mayúsculas)
4. Para badeball: que el archivo esté en `stepDefinitions` de `.cypress-cucumber-preprocessorrc.json`

Para listar todos los steps implementados:
```bash
npx cypress run --env grepFilterSpecs=true,grepDryRun=true
```
