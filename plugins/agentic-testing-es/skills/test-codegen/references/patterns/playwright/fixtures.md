# Guía de fixtures de Playwright

> Patrones de referencia para `test-codegen`. Se cargan solo cuando el repo no tiene una convención propia que cubra el caso. Las reglas de `.qa/conventions/` y de `.qa/CONFIG.md` siempre ganan sobre este archivo.

Referencia para extender el archivo de fixtures de UI (por ejemplo
`ui.fixtures.ts`) y componer fixtures. Las rutas de este archivo son de
ejemplo: usa las que el repo declara en `.qa/conventions/folders.md`.

Relacionado: [ui-patterns.md](ui-patterns.md) · [api-test-data.md](api-test-data.md)

---

## Modelo de fixtures de ejemplo

Un esquema habitual es tener dos archivos de fixtures separados por scope:

```
src/fixtures/
├── ui.fixtures.ts    ← tests de UI (Playwright browser)
└── api.fixtures.ts   ← tests de API (HTTP client)
```

Importa siempre desde el fixture correspondiente, nunca desde `@playwright/test`
directamente en los specs:

```typescript
// ✅ Correcto — usa las fixtures del proyecto
import { test, expect } from '../../src/fixtures/ui.fixtures'

// ❌ Evitar en specs — saltea las fixtures del proyecto
import { test, expect } from '@playwright/test'
```

---

## Patrón de extensión de fixtures

Cada nueva fixture se agrega extendiendo la base anterior. El patrón es acumulativo:

```typescript
import { test as base, expect } from '@playwright/test'
import { LoginPage } from '../pages/login.page'
import { DashboardPage } from '../pages/dashboard.page'

// Definir el tipo de todas las fixtures de UI
type UIFixtures = {
  // Pages
  loginPage: LoginPage
  dashboardPage: DashboardPage
  // Agrega aquí los nuevos Page Objects al extender

  // Auth states
  authenticatedPage: Page
}

export const test = base.extend<UIFixtures>({

  // ── Page Objects ──────────────────────────────────────
  // Cada PO recibe la page y se instancia de cero por test
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page))
  },

  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page))
  },

  // ── Auth: login completo en UI ────────────────────────
  // Background que ejecuta el flujo de login en la UI
  // Usar en specs que requieren sesión activa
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

## Cómo agregar una fixture nueva

Al generar código para una feature nueva que introduce un Page Object nuevo:

### 1. Agrega el tipo

```typescript
type UIFixtures = {
  loginPage: LoginPage
  dashboardPage: DashboardPage
  newFeaturePage: NewFeaturePage  // ← agregar aquí
}
```

### 2. Agrega la implementación

```typescript
export const test = base.extend<UIFixtures>({
  // ... fixtures existentes ...

  newFeaturePage: async ({ page }, use) => {
    await use(new NewFeaturePage(page))
  },
})
```

### 3. Nunca elimines fixtures existentes

Si una fixture queda sin uso, déjala comentada con el motivo:
```typescript
// dashboardPage: deprecated en PROJ-2089 — usar homePage
```

---

## Fixtures con setup complejo

Para fixtures que requieren preparar estado en la base de datos o vía API
antes de los tests de UI:

```typescript
type UIFixtures = {
  // ...
  pageWithExistingProject: { page: Page; projectId: string }
}

export const test = base.extend<UIFixtures>({
  // ...

  // Crea un proyecto vía API y luego navega a él en la UI
  pageWithExistingProject: async ({ page, request }, use) => {
    // Setup vía API (más rápido que hacerlo en la UI)
    const response = await request.post('/api/projects', {
      data: { name: 'Test Project', status: 'active' }
    })
    const { id: projectId } = await response.json()

    // Navegar a la UI con el recurso ya creado
    await page.goto(`/projects/${projectId}`)

    await use({ page, projectId })

    // Teardown — limpiar el dato creado
    await request.delete(`/api/projects/${projectId}`)
  },
})
```

**Patrón setup/teardown en fixtures:**
- El código antes de `await use(...)` → setup (se ejecuta antes del test)
- El código después de `await use(...)` → teardown (se ejecuta después del test)

---

## Fixtures de múltiples roles

Para tests que necesitan dos usuarios simultáneos (ej: colaboración en tiempo real):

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
    // login como editor...
    await use(page)
    await context.close()
  },

  viewerPage: async ({ browser }, use) => {
    const context = await browser.newContext()
    const page = await context.newPage()
    // login como viewer...
    await use(page)
    await context.close()
  },
})
```

---

## Fixtures con scope de worker

Por defecto las fixtures tienen scope `test` (se recrean en cada test).
Para fixtures costosas que pueden compartirse entre tests del mismo worker:

```typescript
// Scope worker — se crea una vez por worker, no por test
// SOLO para recursos que son verdaderamente de solo lectura
seedData: [async ({}, use) => {
  const data = await loadStaticSeedData()
  await use(data)
}, { scope: 'worker' }],
```

**Úsalas con mucho cuidado.** Si el test modifica el estado de la fixture, los
tests siguientes en el mismo worker verán datos sucios.

---

## Debugging de fixtures

Si una fixture no está disponible en un test:

```typescript
// Error común: importar desde @playwright/test en lugar del fixture del proyecto
import { test } from '@playwright/test'  // ← loginPage no va a estar disponible
// Fix:
import { test } from '../../src/fixtures/ui.fixtures'  // ← correcto
```

Si la fixture falla en el setup:
```typescript
authenticatedPage: async ({ page, loginPage }, use) => {
  await loginPage.goto()
  await loginPage.loginWith(...)  // si esto falla, el test se marca como failed en setup
  await page.waitForURL('/dashboard', { timeout: 10_000 })  // timeout explícito
  await use(page)
},
```
