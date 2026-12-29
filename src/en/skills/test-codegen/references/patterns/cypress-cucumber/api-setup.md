# API Setup with Cypress + Cucumber (MVC pattern)

> Reference patterns for `test-codegen`. Load them only when the repo has no house convention that covers the case. The rules in `.qa/conventions/` and `.qa/CONFIG.md` always win over this file.

Configuration for projects using Cypress + Gherkin for API testing with the
MVC pattern (`api/` layer + `controllers/` + steps). If the repo already has
this configuration, `test-codegen` follows it and does not change it unless
asked.

Related: [api-patterns.md](api-patterns.md) · [setup.md](setup.md)

---

## cypress.config.ts — badeball

```typescript
import { defineConfig } from 'cypress'
import { addCucumberPreprocessorPlugin } from '@badeball/cypress-cucumber-preprocessor'
import { createEsbuildPlugin } from '@badeball/cypress-cucumber-preprocessor/esbuild'
import createBundler from '@bahmutov/cypress-esbuild-preprocessor'

export default defineConfig({
  e2e: {
    // UI and API features separated
    specPattern: [
      'cypress/e2e/ui/**/*.feature',   // UI — if the repo has UI and API together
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
    // Variables with a fallback for local development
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
import '@badeball/cypress-cucumber-preprocessor/support'  // badeball only
import './commands'

// Global configuration before each test
beforeEach(() => {
  // Clear aliases between scenarios
  // Cypress clears the state automatically between tests,
  // but if you use global variables, clear them here
})
```

---

## cypress/support/commands.ts

```typescript
// Custom command for reusable auth outside the hooks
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

// TypeScript typing
declare global {
  namespace Cypress {
    interface Chainable {
      getAuthToken(role?: string): Chainable<string>
    }
  }
}
```

---

## cypress.env.json (local, gitignored)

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

## Running the tests

```bash
# API tests only
npx cypress run --spec "cypress/e2e/api/**/*.feature"  # badeball
npx cypress run --spec "cypress/integration/api/**/*.feature"  # bahmutov

# By tag
npx cypress run --env grepTags="@api"          # badeball
TAGS="@api" npx cypress run                    # bahmutov

# By ticket
npx cypress run --env grepTags="@PROJ-2029"    # badeball

# Specific feature
npx cypress run --spec "cypress/e2e/api/users.feature"

# Headless off (debug)
npx cypress open
```

---

## GitHub Actions — API only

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

## Repo with UI and API tests

```yaml
# GitHub Actions — UI and API in separate jobs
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

## tsconfig.json (if TypeScript)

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

With paths configured, the imports are cleaner:
```typescript
import { UsersApi } from '@api/users.api'
import { UsersController } from '@controllers/users.controller'
```
