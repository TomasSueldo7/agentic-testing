# Patrones de testing de API con Playwright — Referencia avanzada

> Patrones de referencia para `test-codegen`. Se cargan solo cuando el repo no tiene una convención propia que cubra el caso. Las reglas de `.qa/conventions/` y de `.qa/CONFIG.md` siempre ganan sobre este archivo.

Patrones para situaciones que van más allá del flujo básico request/response.

Relacionado: [api-test-data.md](api-test-data.md) · [fixtures.md](fixtures.md)

---

## Retry en requests flaky

Para endpoints que pueden fallar por timing (jobs async, webhooks, polling):

```typescript
import { expect } from '@playwright/test'

// Esperar a que un recurso exista después de una acción async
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

// En el spec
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

## Tests con múltiples roles

Para verificar que el control de acceso funciona correctamente:

```typescript
type APIFixtures = {
  adminRequest: APIRequestContext
  editorRequest: APIRequestContext
  viewerRequest: APIRequestContext
}

// En api.fixtures.ts
adminRequest: async ({ playwright }, use) => {
  const ctx = await createAuthenticatedContext(playwright, {
    email: process.env.TEST_ADMIN_EMAIL!,
    password: process.env.TEST_ADMIN_PASSWORD!,
  })
  await use(ctx)
  await ctx.dispose()
},

// En el spec — verificar que cada rol ve lo correcto
apiTest('viewer cannot delete resources', async ({ viewerRequest }) => {
  const client = new UsersClient(viewerRequest)
  const response = await client.deleteRaw('some-id')
  expect(response.status()).toBe(403)
})

apiTest('admin can delete resources', async ({ adminRequest }) => {
  const client = new UsersClient(adminRequest)
  // crear y luego eliminar con rol admin
  const created = await client.create(validUser)
  const response = await client.deleteRaw(created.id)
  expect(response.status()).toBe(204)
})
```

---

## Interceptar y mockear requests dentro de APIRequestContext

Playwright no tiene `route()` para `APIRequestContext` (solo para `Page`).
Para mockear en tests de API, usa un servidor de mocks o inyecta
respuestas vía `fetch` interceptado:

```typescript
// Opción A: usar MSW (Mock Service Worker) si el proyecto lo tiene configurado
// Opción B: test contra un servidor de mocks en CI (WireMock, json-server)
// Opción C: crear un endpoint de test en el backend que devuelva datos controlados

// Lo que SÍ se puede hacer: verificar que el cliente maneja errores correctamente
apiTest('client handles 503 gracefully', async ({ playwright }) => {
  const ctx = await playwright.request.newContext({
    baseURL: 'http://localhost:9999', // puerto que no existe → connection refused
  })
  const client = new UsersClient(ctx)

  await expect(client.getAll()).rejects.toThrow()
  await ctx.dispose()
})
```

---

## Paginación

```typescript
apiTest('GET /users supports pagination', async ({ usersClient }) => {
  const page1 = await usersClient.getAll({ page: 1, limit: 5 })
  const page2 = await usersClient.getAll({ page: 2, limit: 5 })

  expect(page1.data).toHaveLength(5)
  expect(page2.data).toHaveLength(5)
  // Los items de la página 1 y 2 no se solapan
  const page1Ids = page1.data.map(u => u.id)
  const page2Ids = page2.data.map(u => u.id)
  expect(page1Ids.some(id => page2Ids.includes(id))).toBe(false)

  // Metadata de paginación
  expect(page1.meta).toMatchObject({
    total: expect.any(Number),
    page: 1,
    limit: 5,
    totalPages: expect.any(Number),
  })
})
```

---

## Ordenamiento y filtros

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

## Idempotencia

Para verificar que las operaciones idempotentes se comportan correctamente:

```typescript
apiTest('PUT /users/:id is idempotent', async ({ usersClient }) => {
  const created = await usersClient.create(validUser)
  const payload = { name: 'Updated Name' }

  const firstUpdate = await usersClient.update(created.id, payload)
  const secondUpdate = await usersClient.update(created.id, payload)

  // Mismo resultado en ambas llamadas
  expect(firstUpdate.name).toBe('Updated Name')
  expect(secondUpdate.name).toBe('Updated Name')
  expect(firstUpdate.updatedAt).toBe(secondUpdate.updatedAt) // o permitir una diferencia mínima

  await usersClient.delete(created.id)
})
```

---

## Validación de schema con tipos TypeScript

Si el proyecto usa Zod u otra librería de validación de schema:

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

  // Lanza si el schema no coincide
  const parsed = UserSchema.parse(user)
  expect(parsed.id).toBe(knownUserId)
})
```

Sin Zod, valida los campos más críticos con matchers de Jest/Playwright:

```typescript
apiTest('response has expected shape', async ({ usersClient }) => {
  const user = await usersClient.getById(knownUserId)

  // Verificar presencia y tipos de los campos críticos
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

  // Hacer requests hasta el límite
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

## Concurrencia

Para verificar el comportamiento bajo requests simultáneos:

```typescript
apiTest('concurrent creates do not produce duplicates', async ({ usersClient }) => {
  const payload = { email: `concurrent-${Date.now()}@test.com`, role: 'editor', name: 'Test' }

  // Enviar 3 creates simultáneos del mismo recurso
  const results = await Promise.allSettled([
    usersClient.createRaw(payload),
    usersClient.createRaw(payload),
    usersClient.createRaw(payload),
  ])

  const statuses = results
    .filter(r => r.status === 'fulfilled')
    .map(r => (r as PromiseFulfilledResult<any>).value.status())

  // Exactamente uno debe tener éxito, los demás 409 Conflict
  expect(statuses.filter(s => s === 201)).toHaveLength(1)
  expect(statuses.filter(s => s === 409)).toHaveLength(2)
})
```
