# Setup de API con Cypress + Cucumber (patrón MVC)

> Patrones de referencia para `test-codegen`. Se cargan solo cuando el repo no tiene una convención propia que cubra el caso. Las reglas de `.qa/conventions/` y de `.qa/CONFIG.md` siempre ganan sobre este archivo.

Configuración para proyectos que usan Cypress + Gherkin para testing de API
con patrón MVC (capa `api/` + `controllers/` + steps). Si el repo ya tiene
esta configuración, `test-codegen` la respeta y no la modifica sin pedirlo.

Relacionado: [api-patterns.md](api-patterns.md) · [setup.md](setup.md)

---

## cypress.config.ts — badeball

```typescript
import { defineConfig } from 'cypress'
import { addCucumberPreprocessorPlugin } from '@badeball/cypress-cucumber-preprocessor'
import { createEsbuildPlugin } from '@badeball/cypress-cucumber-preprocessor/esbuild'
import createBundler from '@bahmutov/cypress-esbuild-preprocessor'

export default defineConfig({
  e2e: {
    // Features de UI y API separadas
    specPattern: [
      'cypress/e2e/ui/**/*.feature',   // UI — si el repo tiene UI y API juntas
      'cypress/e2e/api/**/*.feature',  // API
    ],

    async setupNodeEvents(on, config) {
      await addCucumberPreprocessorPlugin(on, config)
      on('file:preprocessor', createBundler({
        plugins: [createEsbuildPlugin(config)],
      }))
      return config
    },
  },
  env: {
    // Variables con fallback para desarrollo local
    API_BASE_URL: 'http://localhost:3000/api',
  },
})
```

## cypress.config.ts — bahmutov

```typescript
import { defineConfig } from 'cypress'
const cucumber = require('cypress-cucumber-preprocessor').default

export default defineConfig({
  e2e: {
    specPattern: [
      'cypress/integration/ui/**/*.feature',
      'cypress/integration/api/**/*.feature',
    ],
    setupNodeEvents(on) {
      on('file:preprocessor', cucumber())
    },
  },
})
```

---

## cypress/support/e2e.ts

```typescript
import '@badeball/cypress-cucumber-preprocessor/support'  // solo badeball
import './commands'

// Configuración global antes de cada test
beforeEach(() => {
  // Limpiar aliases entre scenarios
  // Cypress limpia el estado automáticamente entre tests,
  // pero si usas variables globales, límpialas aquí
})
```

---

## cypress/support/commands.ts

```typescript
// Custom command de auth reutilizable fuera de los hooks
Cypress.Commands.add('getAuthToken', (role = 'user') => {
  const credentials: Record<string, { email: string; password: string }> = {
    admin:  { email: Cypress.env('ADMIN_EMAIL'),  password: Cypress.env('ADMIN_PASSWORD') },
    editor: { email: Cypress.env('EDITOR_EMAIL'), password: Cypress.env('EDITOR_PASSWORD') },
    user:   { email: Cypress.env('TEST_USER_EMAIL'), password: Cypress.env('TEST_USER_PASSWORD') },
  }
  const creds = credentials[role] ?? credentials['user']

  return cy.request({
    method:           'POST',
    url:              `${Cypress.env('API_BASE_URL')}/auth/token`,
    body:             creds,
    failOnStatusCode: false,
  }).its('body.token')
})

// Tipado TypeScript
declare global {
  namespace Cypress {
    interface Chainable {
      getAuthToken(role?: string): Chainable<string>
    }
  }
}
```

---

## cypress.env.json (local, en .gitignore)

```json
{
  "API_BASE_URL":        "http://localhost:3000/api",
  "TEST_USER_EMAIL":     "qa@test.com",
  "TEST_USER_PASSWORD":  "TestPass123!",
  "ADMIN_EMAIL":         "admin@test.com",
  "ADMIN_PASSWORD":      "AdminPass123!",
  "EDITOR_EMAIL":        "editor@test.com",
  "EDITOR_PASSWORD":     "EditorPass123!"
}
```

---

## .cypress-cucumber-preprocessorrc.json (badeball)

```json
{
  "stepDefinitions": [
    "cypress/e2e/**/*.steps.ts",
    "cypress/e2e/**/common*.steps.ts"
  ],
  "html": {
    "enabled": true,
    "output": "reports/cucumber-api-report.html"
  },
  "json": {
    "enabled": true,
    "output": "reports/cucumber-api-report.json"
  }
}
```

---

## Correr los tests

```bash
# Solo tests de API
npx cypress run --spec "cypress/e2e/api/**/*.feature"  # badeball
npx cypress run --spec "cypress/integration/api/**/*.feature"  # bahmutov

# Por tag
npx cypress run --env grepTags="@api"          # badeball
TAGS="@api" npx cypress run                    # bahmutov

# Por ticket
npx cypress run --env grepTags="@PROJ-2029"    # badeball

# Feature específica
npx cypress run --spec "cypress/e2e/api/users.feature"

# Modo interactivo (debug)
npx cypress open
```

---

## GitHub Actions — solo API

```yaml
name: Cypress API Tests

on: [push, pull_request]

jobs:
  api-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Run API tests
        uses: cypress-io/github-action@v6
        with:
          # badeball:
          command: npx cypress run --spec "cypress/e2e/api/**/*.feature" --env grepTags="not @wip"
          # bahmutov:
          # command: TAGS="not @wip" npx cypress run --spec "cypress/integration/api/**/*.feature"
        env:
          CYPRESS_API_BASE_URL:       ${{ secrets.API_BASE_URL }}
          CYPRESS_TEST_USER_EMAIL:    ${{ secrets.TEST_USER_EMAIL }}
          CYPRESS_TEST_USER_PASSWORD: ${{ secrets.TEST_USER_PASSWORD }}
          CYPRESS_ADMIN_EMAIL:        ${{ secrets.ADMIN_EMAIL }}
          CYPRESS_ADMIN_PASSWORD:     ${{ secrets.ADMIN_PASSWORD }}

      - name: Upload reports
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: api-test-reports
          path: reports/
```

---

## Repo con tests de UI y de API

```yaml
# GitHub Actions — UI y API en jobs separados
jobs:
  ui-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - uses: cypress-io/github-action@v6
        with:
          start: npm run dev
          wait-on: 'http://localhost:3000'
          command: npx cypress run --env grepTags="@ui and not @wip"
        env:
          CYPRESS_BASE_URL: ${{ secrets.BASE_URL }}
          CYPRESS_TEST_USER_EMAIL: ${{ secrets.TEST_USER_EMAIL }}
          CYPRESS_TEST_USER_PASSWORD: ${{ secrets.TEST_USER_PASSWORD }}

  api-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - uses: cypress-io/github-action@v6
        with:
          command: npx cypress run --env grepTags="@api and not @wip"
        env:
          CYPRESS_API_BASE_URL: ${{ secrets.API_BASE_URL }}
          CYPRESS_TEST_USER_EMAIL: ${{ secrets.TEST_USER_EMAIL }}
          CYPRESS_TEST_USER_PASSWORD: ${{ secrets.TEST_USER_PASSWORD }}
```

---

## tsconfig.json (si se usa TypeScript)

```json
{
  "compilerOptions": {
    "target":    "ES2020",
    "lib":       ["ES2020", "DOM"],
    "types":     ["cypress", "node"],
    "strict":    true,
    "esModuleInterop": true,
    "baseUrl":   ".",
    "paths": {
      "@api/*":         ["cypress/api/*"],
      "@controllers/*": ["cypress/controllers/*"]
    }
  },
  "include": ["cypress/**/*.ts"]
}
```

Con los paths configurados, los imports quedan más limpios:
```typescript
import { UsersApi } from '@api/users.api'
import { UsersController } from '@controllers/users.controller'
```
