# Datos de prueba para tests de API (Playwright) — Estrategias

> Patrones de referencia para `test-codegen`. Se cargan solo cuando el repo no tiene una convención propia que cubra el caso. Las reglas de `.qa/conventions/` y de `.qa/CONFIG.md` siempre ganan sobre este archivo.

Guía para manejar datos de prueba en tests de API de forma que los tests
sean independientes, reproducibles y no se contaminen entre sí. Si el repo
define su propia estrategia en `.qa/conventions/data.md`, sigue esa.

Relacionado: [api-patterns.md](api-patterns.md) · [fixtures.md](fixtures.md)

---

## Principio: cada test es dueño de sus datos

El test crea lo que necesita, lo usa y lo limpia. No depende de datos
preexistentes que otro test puede haber modificado.

```typescript
// ✅ Test autónomo
apiTest('update user name', async ({ usersClient }) => {
  // Crea su propio recurso
  const user = await usersClient.create({ email: `test-${Date.now()}@test.com`, role: 'editor', name: 'Original' })

  await usersClient.update(user.id, { name: 'Updated' })
  const fetched = await usersClient.getById(user.id)

  expect(fetched.name).toBe('Updated')

  // Limpia
  await usersClient.delete(user.id)
})

// ❌ Test dependiente de datos externos
apiTest('update user name', async ({ usersClient }) => {
  // Asume que este ID existe — puede fallar si el ambiente se reinició
  await usersClient.update('known-hardcoded-id', { name: 'Updated' })
  const fetched = await usersClient.getById('known-hardcoded-id')
  expect(fetched.name).toBe('Updated')
})
```

---

## Emails únicos para evitar colisiones

Cuando la API no permite emails duplicados, usa un timestamp o un UUID:

```typescript
// ✅ Único por ejecución
const uniqueEmail = `qa-${Date.now()}@test.com`
const uniqueEmailV2 = `qa-${crypto.randomUUID()}@test.com`

// ❌ Puede colisionar si los tests corren en paralelo o si el dato no se limpió
const staticEmail = 'qa-editor@test.com'
```

En el archivo de test data, genera los datos dinámicamente:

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

## Setup/teardown con fixtures de Playwright

Para setup costoso que puede compartirse entre tests del mismo describe:

```typescript
// Scope 'test' (default): se recrea en cada test — más aislado
userFixture: async ({ usersClient }, use) => {
  const user = await usersClient.create(generateUser())
  await use(user)
  await usersClient.delete(user.id)   // teardown automático
},

// En el spec
apiTest('read user', async ({ userFixture, usersClient }) => {
  const fetched = await usersClient.getById(userFixture.id)
  expect(fetched.email).toBe(userFixture.email)
})
```

Esto es más limpio que el patrón manual `beforeEach`/`afterEach` porque
el teardown siempre corre aunque el test falle.

---

## Cuándo usar datos estáticos (seeds)

Los seeds tienen sentido para datos que:
- Son de solo lectura (catálogos, configuraciones)
- Son costosos de crear y no se modifican
- Representan estados del dominio que no pueden crearse vía API (ej: usuarios de sistema)

```typescript
// test-data/api/seeds.ts
// IDs de recursos que existen en el ambiente de test y no se tocan
export const seeds = {
  adminUserId: process.env.SEED_ADMIN_USER_ID ?? 'seed-admin-001',
  defaultCatalogId: process.env.SEED_CATALOG_ID ?? 'seed-catalog-001',
}

// En el spec — solo lectura, no modificar
apiTest('admin user has admin role', async ({ usersClient }) => {
  const admin = await usersClient.getById(seeds.adminUserId)
  expect(admin.role).toBe('admin')
})
```

---

## Cleanup robusto: garantizar el teardown aunque el test falle

```typescript
apiTest('create and delete user', async ({ usersClient }) => {
  let createdId: string | undefined

  try {
    const user = await usersClient.create(generateUser())
    createdId = user.id

    // lógica del test
    const fetched = await usersClient.getById(createdId)
    expect(fetched.email).toBe(user.email)

  } finally {
    // Siempre limpiar, incluso si el test falló
    if (createdId) {
      await usersClient.delete(createdId).catch(() => {
        // Ignorar el error de delete en el cleanup — el recurso puede ya no existir
      })
    }
  }
})
```

O mejor: usa fixtures de Playwright, que hacen el teardown automáticamente:

```typescript
// La fixture garantiza el cleanup
createdUser: async ({ usersClient }, use) => {
  const user = await usersClient.create(generateUser())
  await use(user)
  await usersClient.delete(user.id).catch(() => {})  // cleanup garantizado
},
```

---

## Test data para Scenario Outline

Cuando el plan (`.qa/<dominio>/<capacidad>.md`) y los `.feature` tienen un
`Scenario Outline`, el archivo de test data define los casos:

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
      expectedError:   'email inválido',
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

En el spec:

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

Los tags del ejemplo son ilustrativos: usa los que define `.qa/conventions/naming.md`.

---

## Datos para tests de recursos relacionados

Cuando un recurso depende de otro (ej: `Order` requiere `User` y `Product`):

```typescript
// Fixture que crea el árbol de dependencias
orderWithDependencies: async ({ usersClient, productsClient, ordersClient }, use) => {
  // Crear en el orden correcto
  const user    = await usersClient.create(generateUser())
  const product = await productsClient.create(generateProduct())
  const order   = await ordersClient.create({ userId: user.id, productId: product.id, quantity: 1 })

  await use({ user, product, order })

  // Limpiar en orden inverso
  await ordersClient.delete(order.id).catch(() => {})
  await productsClient.delete(product.id).catch(() => {})
  await usersClient.delete(user.id).catch(() => {})
},
```

---

## Variables de entorno para datos de prueba

Documenta en `.qa/CONFIG.md` qué variables se usan para los datos (solo los
nombres, nunca los valores):

```
TEST_USER_EMAIL         → email del usuario de prueba principal
TEST_USER_PASSWORD      → password del usuario de prueba principal
TEST_ADMIN_EMAIL        → email del usuario admin de prueba
TEST_ADMIN_PASSWORD     → password del admin de prueba
SEED_ADMIN_USER_ID      → ID del usuario admin de seed (solo lectura)
SEED_CATALOG_ID         → ID del catálogo de seed (solo lectura)
API_BASE_URL            → URL base de la API de test
```

Nunca hardcodees estos valores en el código — siempre `process.env`.
