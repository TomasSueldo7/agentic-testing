# Patrones de Playwright (UI) — Referencia avanzada

> Patrones de referencia para `test-codegen`. Se cargan solo cuando el repo no tiene una convención propia que cubra el caso. Las reglas de `.qa/conventions/` y de `.qa/CONFIG.md` siempre ganan sobre este archivo.

Patrones para situaciones que van más allá del flujo básico.
Léelo cuando el escenario a implementar involucra timing, estado compartido,
mocks de red o condiciones de carrera.

Relacionado: [fixtures.md](fixtures.md) · [api-patterns.md](api-patterns.md)

---

## Auto-waiting y assertions

Playwright hace auto-wait en la mayoría de las acciones. No agregues waits
manuales a menos que sea estrictamente necesario.

```typescript
// ✅ Playwright espera automáticamente a que el botón sea clickeable
await page.getByRole('button', { name: 'Guardar' }).click()

// ❌ Wait manual innecesario
await page.waitForTimeout(2000)
await page.getByRole('button', { name: 'Guardar' }).click()
```

### Cuándo sí usar waitFor

```typescript
// Esperar un estado de red específico
await page.waitForURL('/dashboard')
await page.waitForLoadState('networkidle')  // solo si realmente es necesario

// Esperar a que un elemento desaparezca
await expect(page.getByTestId('loading-spinner')).toBeHidden()

// Esperar la respuesta de la API durante una acción de UI
const responsePromise = page.waitForResponse('**/api/users')
await page.getByRole('button', { name: 'Cargar usuarios' }).click()
const response = await responsePromise
```

---

## Interceptar y mockear requests de red

Para escenarios que requieren simular respuestas de la API sin depender del backend:

```typescript
// Mockear respuesta exitosa
await page.route('**/api/v1/users', async route => {
  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ users: [...] }),
  })
})

// Mockear error de red
await page.route('**/api/v1/users', async route => {
  await route.fulfill({ status: 500 })
})

// Mockear solo la primera llamada, dejar pasar las siguientes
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

**Cuándo usar mocks de red:**
- Escenarios de error difíciles de reproducir en el backend de test
- Tests de loading states que necesitan una respuesta lenta
- Escenarios con datos muy específicos que son difíciles de seedear

**Cuándo NO usar mocks de red:**
- Happy path principal — siempre contra el backend real de test
- Tests de integración E2E — el valor está en probar el stack completo

---

## Manejo de modales y diálogos

```typescript
// Dialog nativo del browser (alert, confirm, prompt)
page.on('dialog', dialog => dialog.accept())
page.on('dialog', dialog => dialog.dismiss())
page.on('dialog', async dialog => {
  expect(dialog.message()).toContain('¿Estás seguro?')
  await dialog.accept()
})

// Modal de la aplicación (componente UI)
const modal = page.getByRole('dialog')
await expect(modal).toBeVisible()
await modal.getByRole('button', { name: 'Confirmar' }).click()
await expect(modal).toBeHidden()
```

---

## Uploads de archivos

```typescript
// Input de tipo file
await page.getByLabel('Subir documento').setInputFiles('test-data/ui/sample.pdf')

// Drag and drop
await page.getByTestId('drop-zone').dispatchEvent('drop', {
  dataTransfer: await page.evaluateHandle(() => {
    const dt = new DataTransfer()
    // agregar archivos al DataTransfer
    return dt
  })
})

// Múltiples archivos
await page.getByLabel('Adjuntos').setInputFiles([
  'test-data/ui/file1.pdf',
  'test-data/ui/file2.pdf',
])
```

---

## Múltiples pestañas o contextos

```typescript
// Esperar a que se abra una nueva pestaña
const [newPage] = await Promise.all([
  page.context().waitForEvent('page'),
  page.getByRole('link', { name: 'Abrir en nueva pestaña' }).click(),
])
await newPage.waitForLoadState()
await expect(newPage).toHaveURL(/\/documento\/\d+/)

// Contexto separado para un usuario diferente (ej: test multiusuario)
const adminContext = await browser.newContext({
  storageState: 'test-data/ui/admin-storage-state.json'
})
const adminPage = await adminContext.newPage()
```

---

## Polling y condiciones de carrera

```typescript
// Esperar a que un valor cambie (ej: contador que se actualiza de forma async)
await expect(async () => {
  const count = await page.getByTestId('item-count').textContent()
  expect(parseInt(count!)).toBeGreaterThan(0)
}).toPass({ timeout: 10_000 })

// Reintentar hasta que la acción esté disponible
await expect(page.getByRole('button', { name: 'Sync' })).toBeEnabled({
  timeout: 15_000
})
```

---

## Screenshots y videos en fallas

Se configuran en `playwright.config.ts` — `test-codegen` no modifica la
config, pero puede documentar qué esperar:

```typescript
// En playwright.config.ts (referencia, no modificar desde test-codegen)
use: {
  screenshot: 'only-on-failure',
  video: 'retain-on-failure',
  trace: 'on-first-retry',
}
```

Para capturar screenshots manualmente en un test (debugging):
```typescript
await page.screenshot({ path: 'debug-screenshot.png', fullPage: true })
```

---

## Assertions de accesibilidad

```typescript
// Verificar que un elemento es accesible por teclado
await page.getByRole('button', { name: 'Guardar' }).focus()
await expect(page.getByRole('button', { name: 'Guardar' })).toBeFocused()

// Verificar atributos ARIA
await expect(page.getByRole('textbox', { name: 'Email' })).toHaveAttribute(
  'aria-invalid', 'true'
)

// Verificar que el error está asociado al input
await expect(page.getByRole('textbox', { name: 'Email' })).toHaveAttribute(
  'aria-describedby', /error/
)
```

---

## Soft assertions — no detener el test en la primera falla

```typescript
// Útil para verificar múltiples condiciones del mismo estado
await expect.soft(page.getByTestId('user-name')).toHaveText('Juan García')
await expect.soft(page.getByTestId('user-role')).toHaveText('Editor')
await expect.soft(page.getByTestId('user-plan')).toHaveText('Pro')
// Si alguna falla, el test continúa y reporta todas las fallas al final
```

Úsalas con moderación — la mayoría de los tests deben fallar rápido en la
primera assertion incorrecta.

---

## Componentes con shadow DOM

```typescript
// Para componentes con shadow root
const shadowHost = page.locator('custom-element')
const shadowContent = shadowHost.locator(':host-context(button)')

// O usando pierce selector (último recurso)
const innerButton = page.locator('custom-element >> button')
```

---

## Patrón para tablas y listas dinámicas

```typescript
// Método del Page Object para interactuar con filas de una tabla
async getRowByText(text: string): Promise<Locator> {
  return this.page.getByRole('row').filter({ hasText: text })
}

async clickActionInRow(rowText: string, action: string): Promise<void> {
  const row = await this.getRowByText(rowText)
  await row.getByRole('button', { name: action }).click()
}

// En el spec
await usersPage.clickActionInRow('Juan García', 'Eliminar')
await expect(page.getByRole('dialog')).toBeVisible()
```
