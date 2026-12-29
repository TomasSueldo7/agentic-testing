# Setup de Cucumber — Cypress

> Patrones de referencia para `test-codegen`. Se cargan solo cuando el repo no tiene una convención propia que cubra el caso. Las reglas de `.qa/conventions/` y de `.qa/CONFIG.md` siempre ganan sobre este archivo.

Referencia para configurar preprocessors, reporters y pipelines de CI. Si el
repo ya tiene esta configuración, `test-codegen` la respeta y no la modifica
sin pedirlo.

Relacionado: [ui-patterns.md](ui-patterns.md) · [api-setup.md](api-setup.md)

---

## @badeball/cypress-cucumber-preprocessor (moderno)

### Instalación

```bash
npm install --save-dev @badeball/cypress-cucumber-preprocessor
npm install --save-dev @bahmutov/cypress-esbuild-preprocessor
npm install --save-dev esbuild
```

### cypress.config.ts completo

```typescript
import { defineConfig } from 'cypress'
import { addCucumberPreprocessorPlugin } from '@badeball/cypress-cucumber-preprocessor'
import { createEsbuildPlugin } from '@badeball/cypress-cucumber-preprocessor/esbuild'
import createBundler from '@bahmutov/cypress-esbuild-preprocessor'

export default defineConfig({
  e2e: {
    specPattern: 'cypress/e2e/**/*.feature',
    supportFile: 'cypress/support/e2e.ts',

    async setupNodeEvents(on, config) {
      // Registrar el plugin — requerido para que Cypress procese los .feature
      await addCucumberPreprocessorPlugin(on, config)

      on('file:preprocessor', createBundler({
        plugins: [createEsbuildPlugin(config)],
      }))

      return config
    },
  },
})
```

### cypress/support/e2e.ts

```typescript
import '@badeball/cypress-cucumber-preprocessor/support'
import './commands'
```

### .cypress-cucumber-preprocessorrc.json (opcional)

```json
{
  "stepDefinitions": [
    "cypress/e2e/**/*.steps.ts",
    "cypress/support/step_definitions/**/*.steps.ts"
  ],
  "messages": {
    "enabled": true,
    "output": "cucumber-messages.ndjson"
  },
  "html": {
    "enabled": true,
    "output": "reports/cucumber-report.html"
  },
  "json": {
    "enabled": true,
    "output": "reports/cucumber-report.json"
  }
}
```

### Correr con tags (badeball)

```bash
# Tag simple
npx cypress run --env grepTags="@smoke"
npx cypress run --env grepTags="@PROJ-2029"

# Múltiples tags (AND)
npx cypress run --env grepTags="@smoke @regression"

# Tags OR
npx cypress run --env grepTags="@smoke,@sanity"

# Excluir un tag
npx cypress run --env grepTags="not @wip"

# Feature específica
npx cypress run --spec "cypress/e2e/authentication/authentication.feature"
```

---

## cypress-cucumber-preprocessor de bahmutov (legacy)

### Instalación

```bash
npm install --save-dev cypress-cucumber-preprocessor
```

### cypress.config.ts

```typescript
import { defineConfig } from 'cypress'
const cucumber = require('cypress-cucumber-preprocessor').default

export default defineConfig({
  e2e: {
    specPattern: 'cypress/integration/**/*.feature',
    supportFile: 'cypress/support/index.ts',

    setupNodeEvents(on) {
      on('file:preprocessor', cucumber())
    },
  },
})
```

### package.json — configuración de step definitions

```json
{
  "cypress-cucumber-preprocessor": {
    "nonGlobalStepDefinitions": false,
    "stepDefinitions": "cypress/support/step_definitions"
  }
}
```

### Correr con tags (bahmutov)

```bash
# Variable de entorno TAGS
TAGS="@smoke" npx cypress run
TAGS="@smoke and @regression" npx cypress run
TAGS="not @wip" npx cypress run
```

---

## Estructura de proyecto por preprocessor

Estructuras de ejemplo. La estructura real del repo está en
`.qa/conventions/folders.md`.

### badeball

```
cypress/
├── e2e/
│   ├── authentication/
│   │   ├── authentication.feature      ← feature + steps juntos
│   │   └── authentication.steps.ts
│   └── checkout/
│       ├── checkout.feature
│       └── checkout.steps.ts
├── pages/
│   ├── login.page.ts
│   └── checkout.page.ts
├── helpers/
│   ├── auth.helper.ts
│   └── data.helper.ts
└── support/
    ├── commands.ts
    ├── e2e.ts
    └── step_definitions/          ← steps globales opcionales
        └── common.steps.ts
```

### bahmutov

```
cypress/
├── integration/
│   ├── authentication.feature
│   └── checkout.feature
├── pages/
│   ├── login.page.ts
│   └── checkout.page.ts
├── helpers/
│   ├── auth.helper.ts
│   └── data.helper.ts
└── support/
    ├── commands.ts
    ├── index.ts
    └── step_definitions/          ← TODOS los steps van aquí
        ├── common.steps.ts
        ├── authentication.steps.ts
        └── checkout.steps.ts
```

---

## TypeScript — declaración de tipos para custom commands

```typescript
// cypress/support/index.d.ts
declare global {
  namespace Cypress {
    interface Chainable {
      getByLabel(label: string): Chainable<JQuery<HTMLElement>>
      getByTestId(testId: string): Chainable<JQuery<HTMLElement>>
    }
  }
}
```

---

## Reportes

### HTML nativo con badeball

Configúralo en `.cypress-cucumber-preprocessorrc.json`:
```json
{
  "html": { "enabled": true, "output": "reports/cucumber-report.html" }
}
```

### Allure (badeball y bahmutov)

```bash
npm install --save-dev allure-commandline @shelex/cypress-allure-plugin
```

```typescript
// cypress/support/e2e.ts
import '@shelex/cypress-allure-plugin'
```

```bash
# Generar y abrir el reporte
npx allure generate allure-results --clean
npx allure open
```

---

## GitHub Actions

```yaml
name: Cypress Cucumber Tests

on: [push, pull_request]

jobs:
  test:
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

      - name: Run Cypress tests
        uses: cypress-io/github-action@v6
        with:
          # badeball:
          command: npx cypress run --env grepTags="not @wip"
          # bahmutov:
          # command: TAGS="not @wip" npx cypress run
        env:
          CYPRESS_TEST_USER_EMAIL: ${{ secrets.TEST_USER_EMAIL }}
          CYPRESS_TEST_USER_PASSWORD: ${{ secrets.TEST_USER_PASSWORD }}
          CYPRESS_BASE_URL: ${{ secrets.BASE_URL }}

      - name: Upload reports
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: cucumber-reports
          path: reports/

      - name: Upload screenshots on failure
        if: failure()
        uses: actions/upload-artifact@v3
        with:
          name: screenshots
          path: cypress/screenshots/
```

---

## Variables de entorno — convención

En Cypress, las variables de entorno llevan el prefijo `CYPRESS_` en CI y se
leen con `Cypress.env('NOMBRE')` (sin el prefijo):

```bash
# En CI / .env
CYPRESS_TEST_USER_EMAIL=qa@test.com
CYPRESS_TEST_USER_PASSWORD=secret

# En el código
Cypress.env('TEST_USER_EMAIL')    # ✅
Cypress.env('CYPRESS_TEST_USER_EMAIL')  # ❌ doble prefijo
```

Para `cypress.env.json` (local, en .gitignore):
```json
{
  "TEST_USER_EMAIL": "qa@test.com",
  "TEST_USER_PASSWORD": "secret",
  "BASE_URL": "http://localhost:3000"
}
```
