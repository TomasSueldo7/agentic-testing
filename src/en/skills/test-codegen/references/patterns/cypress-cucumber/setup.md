# Cucumber Setup — Cypress

> Reference patterns for `test-codegen`. Load them only when the repo has no house convention that covers the case. The rules in `.qa/conventions/` and `.qa/CONFIG.md` always win over this file.

Reference for configuring preprocessors, reporters, and CI pipelines. If the
repo already has this configuration, `test-codegen` follows it and does not
change it unless asked.

Related: [ui-patterns.md](ui-patterns.md) · [api-setup.md](api-setup.md)

---

## @badeball/cypress-cucumber-preprocessor (modern)

### Installation

```bash
npm install --save-dev @badeball/cypress-cucumber-preprocessor
npm install --save-dev @bahmutov/cypress-esbuild-preprocessor
npm install --save-dev esbuild
```

### Full cypress.config.ts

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
      // Register the plugin — required for Cypress to process the .feature files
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

### .cypress-cucumber-preprocessorrc.json (optional)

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

### Running with tags (badeball)

```bash
# Single tag
npx cypress run --env grepTags="@smoke"
npx cypress run --env grepTags="@PROJ-2029"

# Multiple tags (AND)
npx cypress run --env grepTags="@smoke @regression"

# Tags OR
npx cypress run --env grepTags="@smoke,@sanity"

# Exclude a tag
npx cypress run --env grepTags="not @wip"

# Specific feature
npx cypress run --spec "cypress/e2e/authentication/authentication.feature"
```

---

## cypress-cucumber-preprocessor bahmutov (legacy)

### Installation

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

### package.json — step definitions configuration

```json
{
  "cypress-cucumber-preprocessor": {
    "nonGlobalStepDefinitions": false,
    "stepDefinitions": "cypress/support/step_definitions"
  }
}
```

### Running with tags (bahmutov)

```bash
# TAGS environment variable
TAGS="@smoke" npx cypress run
TAGS="@smoke and @regression" npx cypress run
TAGS="not @wip" npx cypress run
```

---

## Project structure by preprocessor

Example structures. The repo's real structure is in
`.qa/conventions/folders.md`.

### badeball

```
cypress/
├── e2e/
│   ├── authentication/
│   │   ├── authentication.feature      ← feature + steps together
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
    └── step_definitions/          ← optional global steps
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
    └── step_definitions/          ← ALL steps go here
        ├── common.steps.ts
        ├── authentication.steps.ts
        └── checkout.steps.ts
```

---

## TypeScript — type declarations for custom commands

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

## Reports

### Native HTML with badeball

Configure in `.cypress-cucumber-preprocessorrc.json`:
```json
{
  "html": { "enabled": true, "output": "reports/cucumber-report.html" }
}
```

### Allure (badeball and bahmutov)

```bash
npm install --save-dev allure-commandline @shelex/cypress-allure-plugin
```

```typescript
// cypress/support/e2e.ts
import '@shelex/cypress-allure-plugin'
```

```bash
# Generate and open the report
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

## Environment variables — convention

In Cypress, environment variables have the `CYPRESS_` prefix in CI and are
read with `Cypress.env('NAME')` (without the prefix):

```bash
# In CI / .env
CYPRESS_TEST_USER_EMAIL=qa@test.com
CYPRESS_TEST_USER_PASSWORD=secret

# In the code
Cypress.env('TEST_USER_EMAIL')    # ✅
Cypress.env('CYPRESS_TEST_USER_EMAIL')  # ❌ double prefix
```

For `cypress.env.json` (local, gitignored):
```json
{
  "TEST_USER_EMAIL": "qa@test.com",
  "TEST_USER_PASSWORD": "secret",
  "BASE_URL": "http://localhost:3000"
}
```
