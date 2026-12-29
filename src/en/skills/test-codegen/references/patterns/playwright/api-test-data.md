# Test Data for API Tests (Playwright) — Strategies

> Reference patterns for `test-codegen`. Load them only when the repo has no house convention that covers the case. The rules in `.qa/conventions/` and `.qa/CONFIG.md` always win over this file.

Guide for handling test data in API tests so that tests are independent,
reproducible, and don't contaminate each other. If the repo defines its own
strategy in `.qa/conventions/data.md`, follow that.

Related: [api-patterns.md](api-patterns.md) · [fixtures.md](fixtures.md)

---

## Principle: each test owns its data

The test creates what it needs, uses it, and cleans it up. It doesn't depend
on pre-existing data that another test may have modified.

```typescript
// ✅ Autonomous test
apiTest('update user name', async ({ usersClient }) => {
  // Creates its own resource
  const user = await usersClient.create({ email: `test-${Date.now()}@test.com`, role: 'editor', name: 'Original' })

  await usersClient.update(user.id, { name: 'Updated' })
  const fetched = await usersClient.getById(user.id)

  expect(fetched.name).toBe('Updated')

  // Cleans up
  await usersClient.delete(user.id)
})

// ❌ Test dependent on external data
apiTest('update user name', async ({ usersClient }) => {
  // Assumes this ID exists — can fail if the environment was reset
  await usersClient.update('known-hardcoded-id', { name: 'Updated' })
  const fetched = await usersClient.getById('known-hardcoded-id')
  expect(fetched.name).toBe('Updated')
})
```

---

## Unique emails to avoid collisions

When the API doesn't allow duplicate emails, use a timestamp or UUID:

```typescript
// ✅ Unique per run
const uniqueEmail = `qa-${Date.now()}@test.com`
const uniqueEmailV2 = `qa-${crypto.randomUUID()}@test.com`

// ❌ Can collide if tests run in parallel or if the data wasn't cleaned up
const staticEmail = 'qa-editor@test.com'
```

In the test data file, generate dynamically:

```typescript
// test-data/api/users.data.ts
export const generateUser = (overrides = {}) => ({
  email: `qa-${Date.now()}-${Math.random().toString(36).slice(2)}@test.com`,
  role: 'editor' as const,
  name: 'QA Test User',
  ...overrides,
})
```

---

## Setup/teardown with Playwright fixtures

For expensive setup that can be shared across tests in the same describe:

```typescript
// Scope 'test' (default): recreate for each test — more isolated
userFixture: async ({ usersClient }, use) => {
  const user = await usersClient.create(generateUser())
  await use(user)
  await usersClient.delete(user.id)   // automatic teardown
},

// In the spec
apiTest('read user', async ({ userFixture, usersClient }) => {
  const fetched = await usersClient.getById(userFixture.id)
  expect(fetched.email).toBe(userFixture.email)
})
```

This is cleaner than the manual `beforeEach`/`afterEach` pattern because the
teardown always runs even if the test fails.

---

## When to use static data (seeds)

Seeds make sense for data that:
- Is read-only (catalogs, configurations)
- Is expensive to create and doesn't get modified
- Represents domain states that can't be created via the API (e.g. system users)

```typescript
// test-data/api/seeds.ts
// IDs of resources that exist in the test environment and aren't touched
export const seeds = {
  adminUserId: process.env.SEED_ADMIN_USER_ID ?? 'seed-admin-001',
  defaultCatalogId: process.env.SEED_CATALOG_ID ?? 'seed-catalog-001',
}

// In the spec — read-only, don't modify
apiTest('admin user has admin role', async ({ usersClient }) => {
  const admin = await usersClient.getById(seeds.adminUserId)
  expect(admin.role).toBe('admin')
})
```

---

## Robust cleanup: guarantee teardown even if the test fails

```typescript
apiTest('create and delete user', async ({ usersClient }) => {
  let createdId: string | undefined

  try {
    const user = await usersClient.create(generateUser())
    createdId = user.id

    // test logic
    const fetched = await usersClient.getById(createdId)
    expect(fetched.email).toBe(user.email)

  } finally {
    // Always clean up, even if the test failed
    if (createdId) {
      await usersClient.delete(createdId).catch(() => {
        // Ignore the delete error in cleanup — the resource may no longer exist
      })
    }
  }
})
```

Or better: use Playwright fixtures that do the teardown automatically:

```typescript
// The fixture guarantees cleanup
createdUser: async ({ usersClient }, use) => {
  const user = await usersClient.create(generateUser())
  await use(user)
  await usersClient.delete(user.id).catch(() => {})  // guaranteed cleanup
},
```

---

## Test data for Scenario Outline

When the plan (`.qa/<domain>/<capability>.md`) and the `.feature` files have a
`Scenario Outline`, the test data file defines the cases:

```typescript
// test-data/api/users.data.ts

export const createUserCases = {
  valid: [
    { email: 'editor@test.com', role: 'editor', name: 'Editor User' },
    { email: 'viewer@test.com', role: 'viewer', name: 'Viewer User' },
    { email: 'admin@test.com',  role: 'admin',  name: 'Admin User'  },
  ],

  invalid: [
    {
      payload:         { email: '',              role: 'editor', name: 'Test' },
      expectedStatus:  422,
      expectedError:   'email',
      description:     'empty email',
    },
    {
      payload:         { email: 'not-an-email',  role: 'editor', name: 'Test' },
      expectedStatus:  422,
      expectedError:   'invalid email',
      description:     'malformed email',
    },
    {
      payload:         { email: 'a@b.com',       role: 'superadmin', name: 'Test' },
      expectedStatus:  422,
      expectedError:   'role',
      description:     'invalid role',
    },
    {
      payload:         { email: 'a@b.com',       role: 'editor', name: '' },
      expectedStatus:  422,
      expectedError:   'name',
      description:     'empty name',
    },
  ],
} as const
```

In the spec:

```typescript
for (const { payload, expectedStatus, expectedError, description } of createUserCases.invalid) {
  apiTest(`POST /users fails — ${description}`, {
    tag: ['@api', '@unhappy-path', '@PROJ-2029']
  }, async ({ usersClient }) => {
    const response = await usersClient.createRaw(payload)
    expect(response.status()).toBe(expectedStatus)
    const body = await response.json()
    expect(body.error).toContain(expectedError)
  })
}
```

The tags in the example are illustrative: use the ones defined in `.qa/conventions/naming.md`.

---

## Data for tests of related resources

When a resource depends on another (e.g. `Order` requires `User` and
`Product`):

```typescript
// Fixture that creates the dependency tree
orderWithDependencies: async ({ usersClient, productsClient, ordersClient }, use) => {
  // Create in the correct order
  const user    = await usersClient.create(generateUser())
  const product = await productsClient.create(generateProduct())
  const order   = await ordersClient.create({ userId: user.id, productId: product.id, quantity: 1 })

  await use({ user, product, order })

  // Clean up in reverse order
  await ordersClient.delete(order.id).catch(() => {})
  await productsClient.delete(product.id).catch(() => {})
  await usersClient.delete(user.id).catch(() => {})
},
```

---

## Environment variables for test data

Document in `.qa/CONFIG.md` which variables are used for data (names only,
never the values):

```
TEST_USER_EMAIL         → main test user email
TEST_USER_PASSWORD      → main test user password
TEST_ADMIN_EMAIL        → test admin user email
TEST_ADMIN_PASSWORD     → test admin password
SEED_ADMIN_USER_ID      → seed admin user ID (read-only)
SEED_CATALOG_ID         → seed catalog ID (read-only)
API_BASE_URL            → base URL of the test API
```

Never hardcode these values in the code — always `process.env`.
