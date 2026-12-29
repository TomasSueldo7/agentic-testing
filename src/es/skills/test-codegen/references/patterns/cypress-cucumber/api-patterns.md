# Patrones de API con Cypress + Cucumber — Referencia avanzada

> Patrones de referencia para `test-codegen`. Se cargan solo cuando el repo no tiene una convención propia que cubra el caso. Las reglas de `.qa/conventions/` y de `.qa/CONFIG.md` siempre ganan sobre este archivo.

Patrones para situaciones más complejas en el patrón MVC (capa `api/` +
`controllers/` + steps) con Cypress.

Relacionado: [api-setup.md](api-setup.md) · [ui-patterns.md](ui-patterns.md) · [setup.md](setup.md)

---

## Encadenamiento de llamadas en el controller

Cuando un scenario requiere crear un recurso dependiente antes del test principal:

```typescript
// cypress/controllers/orders.controller.ts
import { UsersApi } from '../api/users.api'
import { OrdersApi } from '../api/orders.api'

export const OrdersController = {

  createOrderForNewUser(token: string): void {
    // Primero crear el usuario, luego crear la orden con su ID
    UsersApi.create(
      { email: `qa-${Date.now()}@test.com`, role: 'editor', name: 'QA' },
      token
    ).then(userResponse => {
      const userId = userResponse.body.id
      cy.wrap(userId).as('createdUserId')

      OrdersApi.create(
        { userId, product: 'item-001', quantity: 1 },
        token
      ).as('response')

      // Guardar el ID de la orden para el cleanup
      cy.get('@response').then((orderResponse: any) => {
        if (orderResponse.status === 201) {
          cy.wrap(orderResponse.body.id).as('createdOrderId')
        }
      })
    })
  },
}
```

Steps correspondientes:

```typescript
When('crea una orden para un usuario nuevo', function() {
  cy.get('@token').then(token => {
    OrdersController.createOrderForNewUser(token as string)
  })
})
```

---

## Paginación en el controller y los steps

```typescript
// cypress/api/users.api.ts (extensión)
export const UsersApi = {
  // ...existente...

  getAllPaginated(token: string, page: number, limit: number) {
    return cy.request({
      method:  'GET',
      url:     `${Cypress.env('API_BASE_URL')}/users`,
      qs:      { page, limit },
      headers: { Authorization: `Bearer ${token}` },
      failOnStatusCode: false,
    })
  },
}

// cypress/controllers/users.controller.ts (extensión)
export const UsersController = {
  // ...existente...

  listUsersPage(page: number, limit: number, token: string): void {
    UsersApi.getAllPaginated(token, page, limit).as('response')
  },
}
```

```typescript
// Steps de paginación
When('solicita la página {int} con {int} elementos por página',
  (page: number, limit: number) => {
    cy.get('@token').then(token => {
      UsersController.listUsersPage(page, limit, token as string)
    })
  }
)

Then('la respuesta tiene metadatos de paginación', () => {
  cy.get('@response').its('body').then(body => {
    // Adaptar según cómo la API devuelve la paginación
    const meta = body.meta ?? body.pagination ?? body
    expect(meta).to.have.any.keys('total', 'page', 'limit', 'totalPages')
  })
})

Then('la página tiene {int} elemento(s)', (count: number) => {
  cy.get('@response').its('body').then(body => {
    const items = body.data ?? body.items ?? body
    expect(items).to.have.length(count)
  })
})

Then('los elementos están ordenados por {string} de forma {string}',
  (field: string, order: string) => {
    cy.get('@response').its('body').then(body => {
      const items = (body.data ?? body.items ?? body) as Record<string, unknown>[]
      const values = items.map(i => i[field])
      const sorted = [...values].sort()
      if (order === 'desc') sorted.reverse()
      expect(values).to.deep.eq(sorted)
    })
  }
)
```

---

## Tests de permisos por rol

```typescript
// cypress/controllers/users.controller.ts (extensión)
export const UsersController = {
  // ...existente...

  deleteUserAs(userId: string, role: 'admin' | 'editor' | 'viewer', token: string): void {
    UsersApi.delete(userId, token).as(`${role}DeleteResponse`)
  },
}
```

```gherkin
@api @permissions
Scenario: Solo admin puede eliminar usuarios
  Given existe un usuario de prueba
  When el viewer intenta eliminar el usuario
  Then el status code es 403
  When el editor intenta eliminar el usuario
  Then el status code es 403
  When el admin elimina el usuario
  Then el status code es 204
```

```typescript
// En el archivo de steps — tokens por rol obtenidos en Before hooks separados
Before({ tags: '@permissions' }, () => {
  const roles = ['admin', 'editor', 'viewer'] as const
  roles.forEach(role => {
    cy.request({
      method: 'POST',
      url:    `${Cypress.env('API_BASE_URL')}/auth/token`,
      body:   {
        email:    Cypress.env(`${role.toUpperCase()}_EMAIL`),
        password: Cypress.env(`${role.toUpperCase()}_PASSWORD`),
      },
      failOnStatusCode: false,
    }).then(res => {
      cy.wrap(res.body.token).as(`${role}Token`)
    })
  })
})

Given('existe un usuario de prueba', function() {
  cy.get('@adminToken').then(token => {
    UsersController.createUserWithRole('editor', token as string)
    cy.get('@response').its('body.id').as('targetUserId')
  })
})

When('el {string} intenta eliminar el usuario', function(role: string) {
  cy.get('@targetUserId').then(userId => {
    cy.get(`@${role}Token`).then(token => {
      UsersApi.delete(userId as string, token as string).as('response')
    })
  })
})
```

---

## Retry en el controller para recursos async

```typescript
// cypress/controllers/jobs.controller.ts
import { JobsApi } from '../api/jobs.api'

export const JobsController = {

  waitForJobCompletion(jobId: string, token: string, maxAttempts = 20): void {
    // Polling hasta que el job termine o falle
    let attempt = 0

    const poll = (): void => {
      JobsApi.getStatus(jobId, token).then((response: any) => {
        const status = response.body.status
        if (status === 'completed' || status === 'failed') {
          cy.wrap(response).as('response')
        } else if (attempt < maxAttempts) {
          attempt++
          cy.wait(500).then(poll)
        } else {
          cy.wrap(response).as('response') // timeout — el step verifica el status
        }
      })
    }

    poll()
  },
}
```

```typescript
When('espera a que el job complete', function() {
  cy.get('@token').then(token => {
    cy.get('@jobId').then(jobId => {
      JobsController.waitForJobCompletion(jobId as string, token as string)
    })
  })
})

Then('el job completó exitosamente', () => {
  cy.get('@response').its('body.status').should('eq', 'completed')
})
```

---

## Validación de schema en steps

```typescript
// Sin librería externa — validar con el expect de Chai

Then('la respuesta tiene el schema de usuario', () => {
  cy.get('@response').its('body').then(user => {
    // Campos requeridos
    expect(user).to.have.all.keys(['id', 'email', 'role', 'name', 'createdAt'])

    // Tipos
    expect(user.id).to.be.a('string')
    expect(user.email).to.be.a('string').and.include('@')
    expect(['admin', 'editor', 'viewer']).to.include(user.role)

    // UUID válido
    expect(user.id).to.match(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    )

    // ISO datetime
    expect(user.createdAt).to.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
  })
})
```

---

## Interceptar requests para tests de contrato

Útil para verificar que el frontend envía el payload correcto:

```typescript
// En la capa de API — usar intercept en lugar de request para tests de contrato
export const UsersApiSpy = {
  interceptCreate() {
    cy.intercept('POST', `${Cypress.env('API_BASE_URL')}/users`).as('createRequest')
  },

  waitAndVerifyPayload(expectedPayload: Record<string, unknown>) {
    cy.wait('@createRequest').its('request.body').should('deep.include', expectedPayload)
  },
}

// En el controller
export const UsersController = {
  // ...existente...

  spyOnCreate(): void {
    UsersApiSpy.interceptCreate()
  },

  verifyCreatePayload(expectedPayload: Record<string, unknown>): void {
    UsersApiSpy.waitAndVerifyPayload(expectedPayload)
  },
}
```

```typescript
Then('se envió el payload correcto al crear el usuario', () => {
  UsersController.verifyCreatePayload({
    role: 'editor',
    // el email no se verifica — cambia por el timestamp
  })
})
```

---

## Cleanup robusto con múltiples recursos

```typescript
// After hook que limpia múltiples tipos de recursos
After({ tags: '@api' }, function() {
  // Limpiar en orden inverso a la creación

  // Órdenes
  cy.get('@createdOrderId', { log: false }).then(orderId => {
    if (orderId) {
      cy.get('@token').then(token => {
        cy.request({
          method:           'DELETE',
          url:              `${Cypress.env('API_BASE_URL')}/orders/${orderId}`,
          headers:          { Authorization: `Bearer ${token}` },
          failOnStatusCode: false,
        })
      })
    }
  }).catch(() => {})

  // Usuarios
  cy.get('@createdUserId', { log: false }).then(userId => {
    if (userId) {
      cy.get('@token').then(token => {
        cy.request({
          method:           'DELETE',
          url:              `${Cypress.env('API_BASE_URL')}/users/${userId}`,
          headers:          { Authorization: `Bearer ${token}` },
          failOnStatusCode: false,
        })
      })
    }
  }).catch(() => {})
})
```
