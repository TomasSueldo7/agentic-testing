# Playwright Patterns (UI) — Advanced Reference

> Reference patterns for `test-codegen`. Load them only when the repo has no house convention that covers the case. The rules in `.qa/conventions/` and `.qa/CONFIG.md` always win over this file.

Patterns for situations that go beyond the basic flow.
Read when the scenario to implement involves timing, shared state, network
mocks, or race conditions.

Related: [fixtures.md](fixtures.md) · [api-patterns.md](api-patterns.md)

---

## Auto-waiting and assertions

Playwright auto-waits on most actions. Don't add manual waits unless strictly
necessary.

```typescript
// ✅ Playwright automatically waits for the button to be clickable
await page.getByRole('button', { name: 'Save' }).click()

// ❌ Unnecessary manual wait
await page.waitForTimeout(2000)
await page.getByRole('button', { name: 'Save' }).click()
```

### When to actually use waitFor

```typescript
// Wait for a specific network state
await page.waitForURL('/dashboard')
await page.waitForLoadState('networkidle')  // only if truly necessary

// Wait for an element to disappear
await expect(page.getByTestId('loading-spinner')).toBeHidden()

// Wait for an API response during a UI action
const responsePromise = page.waitForResponse('**/api/users')
await page.getByRole('button', { name: 'Load users' }).click()
const response = await responsePromise
```

---

## Intercepting and mocking network requests

For scenarios that require simulating API responses without depending on the
backend:

```typescript
// Mock a successful response
await page.route('**/api/v1/users', async route => {
  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ users: [...] }),
  })
})

// Mock a network error
await page.route('**/api/v1/users', async route => {
  await route.fulfill({ status: 500 })
})

// Mock only the first call, let the following ones through
let intercepted = false
await page.route('**/api/v1/users', async route => {
  if (!intercepted) {
    intercepted = true
    await route.fulfill({ status: 503 })
  } else {
    await route.continue()
  }
})
```

**When to use network mocks:**
- Error scenarios that are hard to reproduce on the test backend
- Loading-state tests that need a slow response
- Scenarios with very specific data that is hard to seed

**When NOT to use network mocks:**
- The main happy path — always against the real test backend
- E2E integration tests — the value is in testing the full stack

---

## Handling modals and dialogs

```typescript
// Native browser dialog (alert, confirm, prompt)
page.on('dialog', dialog => dialog.accept())
page.on('dialog', dialog => dialog.dismiss())
page.on('dialog', async dialog => {
  expect(dialog.message()).toContain('Are you sure?')
  await dialog.accept()
})

// Application modal (UI component)
const modal = page.getByRole('dialog')
await expect(modal).toBeVisible()
await modal.getByRole('button', { name: 'Confirm' }).click()
await expect(modal).toBeHidden()
```

---

## File uploads

```typescript
// File-type input
await page.getByLabel('Upload document').setInputFiles('test-data/ui/sample.pdf')

// Drag and drop
await page.getByTestId('drop-zone').dispatchEvent('drop', {
  dataTransfer: await page.evaluateHandle(() => {
    const dt = new DataTransfer()
    // add files to the DataTransfer
    return dt
  })
})

// Multiple files
await page.getByLabel('Attachments').setInputFiles([
  'test-data/ui/file1.pdf',
  'test-data/ui/file2.pdf',
])
```

---

## Multiple tabs or contexts

```typescript
// Wait for a new tab to open
const [newPage] = await Promise.all([
  page.context().waitForEvent('page'),
  page.getByRole('link', { name: 'Open in new tab' }).click(),
])
await newPage.waitForLoadState()
await expect(newPage).toHaveURL(/\/document\/\d+/)

// Separate context for a different user (e.g. multi-user test)
const adminContext = await browser.newContext({
  storageState: 'test-data/ui/admin-storage-state.json'
})
const adminPage = await adminContext.newPage()
```

---

## Polling and race conditions

```typescript
// Wait for a value to change (e.g. a counter that updates async)
await expect(async () => {
  const count = await page.getByTestId('item-count').textContent()
  expect(parseInt(count!)).toBeGreaterThan(0)
}).toPass({ timeout: 10_000 })

// Retry until the action is available
await expect(page.getByRole('button', { name: 'Sync' })).toBeEnabled({
  timeout: 15_000
})
```

---

## Screenshots and videos on failure

Configured in `playwright.config.ts` — `test-codegen` doesn't modify the config, but
it can document what to expect:

```typescript
// In playwright.config.ts (reference, do not modify from test-codegen)
use: {
  screenshot: 'only-on-failure',
  video: 'retain-on-failure',
  trace: 'on-first-retry',
}
```

To capture screenshots manually in a test (debugging):
```typescript
await page.screenshot({ path: 'debug-screenshot.png', fullPage: true })
```

---

## Accessibility assertions

```typescript
// Verify that an element is keyboard-accessible
await page.getByRole('button', { name: 'Save' }).focus()
await expect(page.getByRole('button', { name: 'Save' })).toBeFocused()

// Verify ARIA attributes
await expect(page.getByRole('textbox', { name: 'Email' })).toHaveAttribute(
  'aria-invalid', 'true'
)

// Verify the error is associated with the input
await expect(page.getByRole('textbox', { name: 'Email' })).toHaveAttribute(
  'aria-describedby', /error/
)
```

---

## Soft assertions — don't stop the test on the first failure

```typescript
// Useful for verifying multiple conditions of the same state
await expect.soft(page.getByTestId('user-name')).toHaveText('Juan García')
await expect.soft(page.getByTestId('user-role')).toHaveText('Editor')
await expect.soft(page.getByTestId('user-plan')).toHaveText('Pro')
// If any fails, the test continues and reports all failures at the end
```

Use sparingly — most tests should fail fast on the first incorrect assertion.

---

## Components with shadow DOM

```typescript
// For components with a shadow root
const shadowHost = page.locator('custom-element')
const shadowContent = shadowHost.locator(':host-context(button)')

// Or using a pierce selector (last resort)
const innerButton = page.locator('custom-element >> button')
```

---

## Pattern for dynamic tables and lists

```typescript
// Page Object method to interact with table rows
async getRowByText(text: string): Promise<Locator> {
  return this.page.getByRole('row').filter({ hasText: text })
}

async clickActionInRow(rowText: string, action: string): Promise<void> {
  const row = await this.getRowByText(rowText)
  await row.getByRole('button', { name: action }).click()
}

// In the spec
await usersPage.clickActionInRow('Juan García', 'Delete')
await expect(page.getByRole('dialog')).toBeVisible()
```
