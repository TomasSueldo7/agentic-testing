# Playwright API Testing Patterns — Advanced Reference

> Reference patterns for `test-codegen`. Load them only when the repo has no house convention that covers the case. The rules in `.qa/conventions/` and `.qa/CONFIG.md` always win over this file.

Patterns for situations that go beyond the basic request/response flow.

Related: [api-test-data.md](api-test-data.md) · [fixtures.md](fixtures.md)

---

## Retry on flaky requests

For endpoints that can fail due to timing (async jobs, webhooks, polling):

```typescript
import { expect } from '@playwright/test'

// Wait for a resource to exist after an async action
async function waitForResource<T>(
  fetcher: () => Promise<T | null>,
  options = { timeout: 10_000, interval: 500 }
): Promise<T> {
  const deadline = Date.now() + options.timeout
  while (Date.now() < deadline) {
    const result = await fetcher()
    if (result !== null) return result
    await new Promise(r => setTimeout(r, options.interval))
  }
  throw new Error(`Resource not available after ${options.timeout}ms`)
}

// In the spec
apiTest('export job completes within 10 seconds', async ({ authenticatedRequest }) => {
  const jobsClient = new ExportJobsClient(authenticatedRequest)

  const job = await jobsClient.create({ format: 'csv', resourceId: '123' })

  const completedJob = await waitForResource(
    () => jobsClient.getById(job.id).then(j => j.status === 'completed' ? j : null),
    { timeout: 10_000, interval: 1_000 }
  )

  expect(completedJob.status).toBe('completed')
  expect(completedJob.downloadUrl).toMatch(/^https:\/\//)
})
```

---

## Tests with multiple roles

To verify that access control works correctly:

```typescript
type APIFixtures = {
  adminRequest: APIRequestContext
  editorRequest: APIRequestContext
  viewerRequest: APIRequestContext
}

// In api.fixtures.ts
adminRequest: async ({ playwright }, use) => {
  const ctx = await createAuthenticatedContext(playwright, {
    email: process.env.TEST_ADMIN_EMAIL!,
    password: process.env.TEST_ADMIN_PASSWORD!,
  })
  await use(ctx)
  await ctx.dispose()
},

// In the spec — verify each role sees the right thing
apiTest('viewer cannot delete resources', async ({ viewerRequest }) => {
  const client = new UsersClient(viewerRequest)
  const response = await client.deleteRaw('some-id')
  expect(response.status()).toBe(403)
})

apiTest('admin can delete resources', async ({ adminRequest }) => {
  const client = new UsersClient(adminRequest)
  // create and then delete with the admin role
  const created = await client.create(validUser)
  const response = await client.deleteRaw(created.id)
  expect(response.status()).toBe(204)
})
```

---

## Intercepting and mocking requests within APIRequestContext

Playwright doesn't have `route()` for `APIRequestContext` (only for `Page`).
To mock in API tests, use a mock server or inject responses via intercepted
`fetch`:

```typescript
// Option A: use MSW (Mock Service Worker) if the project has it configured
// Option B: test against a mock server in CI (WireMock, json-server)
// Option C: create a test endpoint in the backend that returns controlled data

// What you CAN do: verify that the client handles errors correctly
apiTest('client handles 503 gracefully', async ({ playwright }) => {
  const ctx = await playwright.request.newContext({
    baseURL: 'http://localhost:9999', // a port that doesn't exist → connection refused
  })
  const client = new UsersClient(ctx)

  await expect(client.getAll()).rejects.toThrow()
  await ctx.dispose()
})
```

---

## Pagination

```typescript
apiTest('GET /users supports pagination', async ({ usersClient }) => {
  const page1 = await usersClient.getAll({ page: 1, limit: 5 })
  const page2 = await usersClient.getAll({ page: 2, limit: 5 })

  expect(page1.data).toHaveLength(5)
  expect(page2.data).toHaveLength(5)
  // The items on page 1 and 2 don't overlap
  const page1Ids = page1.data.map(u => u.id)
  const page2Ids = page2.data.map(u => u.id)
  expect(page1Ids.some(id => page2Ids.includes(id))).toBe(false)

  // Pagination metadata
  expect(page1.meta).toMatchObject({
    total: expect.any(Number),
    page: 1,
    limit: 5,
    totalPages: expect.any(Number),
  })
})
```

---

## Sorting and filters

```typescript
apiTest('GET /users?sort=email returns sorted list', async ({ usersClient }) => {
  const users = await usersClient.getAll({ sort: 'email', order: 'asc' })

  const emails = users.map(u => u.email)
  const sorted = [...emails].sort()
  expect(emails).toEqual(sorted)
})

apiTest('GET /users?role=admin returns only admins', async ({ usersClient }) => {
  const users = await usersClient.getAll({ role: 'admin' })

  expect(users.every(u => u.role === 'admin')).toBe(true)
})
```

---

## Idempotency

To verify that idempotent operations behave correctly:

```typescript
apiTest('PUT /users/:id is idempotent', async ({ usersClient }) => {
  const created = await usersClient.create(validUser)
  const payload = { name: 'Updated Name' }

  const firstUpdate = await usersClient.update(created.id, payload)
  const secondUpdate = await usersClient.update(created.id, payload)

  // Same result on both calls
  expect(firstUpdate.name).toBe('Updated Name')
  expect(secondUpdate.name).toBe('Updated Name')
  expect(firstUpdate.updatedAt).toBe(secondUpdate.updatedAt) // or allow a minimal difference

  await usersClient.delete(created.id)
})
```

---

## Schema validation with TypeScript types

If the project uses Zod or another schema validation library:

```typescript
import { z } from 'zod'

const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  role: z.enum(['admin', 'editor', 'viewer']),
  createdAt: z.string().datetime(),
})

apiTest('GET /users/:id response matches schema', async ({ usersClient }) => {
  const user = await usersClient.getById(knownUserId)

  // Throws if the schema doesn't match
  const parsed = UserSchema.parse(user)
  expect(parsed.id).toBe(knownUserId)
})
```

Without Zod, validate the most critical fields with Jest/Playwright matchers:

```typescript
apiTest('response has expected shape', async ({ usersClient }) => {
  const user = await usersClient.getById(knownUserId)

  // Check presence and types of critical fields
  expect(typeof user.id).toBe('string')
  expect(user.id).toMatch(/^[0-9a-f-]{36}$/)
  expect(typeof user.email).toBe('string')
  expect(user.email).toContain('@')
  expect(['admin', 'editor', 'viewer']).toContain(user.role)
})
```

---

## Rate limiting

```typescript
apiTest('API enforces rate limiting after N requests', async ({ authenticatedRequest }) => {
  const client = new UsersClient(authenticatedRequest)

  // Make requests up to the limit
  const responses: number[] = []
  for (let i = 0; i < 101; i++) {
    const resp = await client.getAllRaw()
    responses.push(resp.status())
    if (resp.status() === 429) break
  }

  expect(responses).toContain(429)
})
```

---

## Concurrency

To verify behavior under simultaneous requests:

```typescript
apiTest('concurrent creates do not produce duplicates', async ({ usersClient }) => {
  const payload = { email: `concurrent-${Date.now()}@test.com`, role: 'editor', name: 'Test' }

  // Send 3 simultaneous creates of the same resource
  const results = await Promise.allSettled([
    usersClient.createRaw(payload),
    usersClient.createRaw(payload),
    usersClient.createRaw(payload),
  ])

  const statuses = results
    .filter(r => r.status === 'fulfilled')
    .map(r => (r as PromiseFulfilledResult<any>).value.status())

  // Exactly one should succeed, the rest 409 Conflict
  expect(statuses.filter(s => s === 201)).toHaveLength(1)
  expect(statuses.filter(s => s === 409)).toHaveLength(2)
})
```
