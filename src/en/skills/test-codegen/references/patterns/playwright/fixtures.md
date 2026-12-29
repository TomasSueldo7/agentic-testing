# Playwright Fixtures Guide

> Reference patterns for `test-codegen`. Load them only when the repo has no house convention that covers the case. The rules in `.qa/conventions/` and `.qa/CONFIG.md` always win over this file.

Reference for extending the UI fixtures file (for example
`ui.fixtures.ts`) and composing fixtures. The paths in this file are
examples: use the ones the repo declares in `.qa/conventions/folders.md`.

Related: [ui-patterns.md](ui-patterns.md) · [api-test-data.md](api-test-data.md)

---

## Example fixture model

A common layout is two fixture files separated by scope:

```
src/fixtures/
├── ui.fixtures.ts    ← UI tests (Playwright browser)
└── api.fixtures.ts   ← API tests (HTTP client)
```

Always import from the corresponding fixture, never from `@playwright/test`
directly in the specs:

```typescript
// ✅ Correct — uses the project's fixtures
import { test, expect } from '../../src/fixtures/ui.fixtures'

// ❌ Avoid in specs — bypasses the project's fixtures
import { test, expect } from '@playwright/test'
```

---

## Fixture extension pattern

Each new fixture is added by extending the previous base. The pattern is
cumulative:

```typescript
import { test as base, expect } from '@playwright/test'
import { LoginPage } from '../pages/login.page'
import { DashboardPage } from '../pages/dashboard.page'

// Define the type of all UI fixtures
type UIFixtures = {
  // Pages
  loginPage: LoginPage
  dashboardPage: DashboardPage
  // Add new Page Objects here when extending

  // Auth states
  authenticatedPage: Page
}

export const test = base.extend<UIFixtures>({

  // ── Page Objects ──────────────────────────────────────
  // Each PO receives the page and is instantiated fresh per test
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page))
  },

  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page))
  },

  // ── Auth: full login through the UI ───────────────────
  // Background that runs the login flow through the UI
  // Use in specs that require an active session
  authenticatedPage: async ({ page, loginPage }, use) => {
    await loginPage.goto()
    await loginPage.loginWith(
      process.env.TEST_USER_EMAIL!,
      process.env.TEST_USER_PASSWORD!
    )
    await page.waitForURL('/dashboard')
    await use(page)
  },

})

export { expect } from '@playwright/test'
```

---

## How to add a new fixture

When generating code for a new feature that introduces a new Page Object:

### 1. Add the type

```typescript
type UIFixtures = {
  loginPage: LoginPage
  dashboardPage: DashboardPage
  newFeaturePage: NewFeaturePage  // ← add here
}
```

### 2. Add the implementation

```typescript
export const test = base.extend<UIFixtures>({
  // ... existing fixtures ...

  newFeaturePage: async ({ page }, use) => {
    await use(new NewFeaturePage(page))
  },
})
```

### 3. Never delete existing fixtures

If a fixture ends up unused, leave it commented with the reason:
```typescript
// dashboardPage: deprecated in PROJ-2089 — use homePage
```

---

## Fixtures with complex setup

For fixtures that need to prepare state in the database or via API before
the UI tests:

```typescript
type UIFixtures = {
  // ...
  pageWithExistingProject: { page: Page; projectId: string }
}

export const test = base.extend<UIFixtures>({
  // ...

  // Creates a project via API and then navigates to it in the UI
  pageWithExistingProject: async ({ page, request }, use) => {
    // Setup via API (faster than doing it in the UI)
    const response = await request.post('/api/projects', {
      data: { name: 'Test Project', status: 'active' }
    })
    const { id: projectId } = await response.json()

    // Navigate to the UI with the resource already created
    await page.goto(`/projects/${projectId}`)

    await use({ page, projectId })

    // Teardown — clean up the created data
    await request.delete(`/api/projects/${projectId}`)
  },
})
```

**Setup/teardown pattern in fixtures:**
- Code before `await use(...)` → setup (runs before the test)
- Code after `await use(...)` → teardown (runs after the test)

---

## Multiple-role fixtures

For tests that need two simultaneous users (e.g. real-time collaboration):

```typescript
type UIFixtures = {
  // ...
  editorPage: Page
  viewerPage: Page
}

export const test = base.extend<UIFixtures>({
  // ...

  editorPage: async ({ browser }, use) => {
    const context = await browser.newContext()
    const page = await context.newPage()
    // login as editor...
    await use(page)
    await context.close()
  },

  viewerPage: async ({ browser }, use) => {
    const context = await browser.newContext()
    const page = await context.newPage()
    // login as viewer...
    await use(page)
    await context.close()
  },
})
```

---

## Worker-scoped fixtures

By default fixtures have `test` scope (they're recreated for each test).
For expensive fixtures that can be shared across tests in the same worker:

```typescript
// Worker scope — created once per worker, not per test
// ONLY for resources that are genuinely read-only
seedData: [async ({}, use) => {
  const data = await loadStaticSeedData()
  await use(data)
}, { scope: 'worker' }],
```

**Use with great care.** If the test modifies the fixture's state, the
following tests in the same worker will see dirty data.

---

## Debugging fixtures

If a fixture isn't available in a test:

```typescript
// Common error: importing from @playwright/test instead of the project fixture
import { test } from '@playwright/test'  // ← loginPage won't be available
// Fix:
import { test } from '../../src/fixtures/ui.fixtures'  // ← correct
```

If the fixture fails in setup:
```typescript
authenticatedPage: async ({ page, loginPage }, use) => {
  await loginPage.goto()
  await loginPage.loginWith(...)  // if this fails, the test is marked as failed in setup
  await page.waitForURL('/dashboard', { timeout: 10_000 })  // explicit timeout
  await use(page)
},
```
