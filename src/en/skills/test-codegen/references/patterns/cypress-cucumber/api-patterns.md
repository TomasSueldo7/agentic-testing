# API Patterns with Cypress + Cucumber — Advanced Reference

> Reference patterns for `test-codegen`. Load them only when the repo has no house convention that covers the case. The rules in `.qa/conventions/` and `.qa/CONFIG.md` always win over this file.

Patterns for more complex situations in the MVC pattern (`api/` layer +
`controllers/` + steps) with Cypress.

Related: [api-setup.md](api-setup.md) · [ui-patterns.md](ui-patterns.md) · [setup.md](setup.md)

---

## Chaining calls in the controller

When a scenario requires creating a dependent resource before the main test:

```typescript
// cypress/controllers/orders.controller.ts
import { UsersApi } from '../api/users.api'
import { OrdersApi } from '../api/orders.api'

export const OrdersController = {

  createOrderForNewUser(token: string): void {
    // First create the user, then create the order with its ID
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

      // Save the order ID for cleanup
      cy.get('@response').then((orderResponse: any) => {
        if (orderResponse.status === 201) {
          cy.wrap(orderResponse.body.id).as('createdOrderId')
        }
      })
    })
  },
}
```

Corresponding steps:

```typescript
When('it creates an order for a new user', function() {
  cy.get('@token').then(token => {
    OrdersController.createOrderForNewUser(token as string)
  })
})
```

---

## Pagination in the controller and steps

```typescript
// cypress/api/users.api.ts (extension)
export const UsersApi = {
  // ...existing...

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

// cypress/controllers/users.controller.ts (extension)
export const UsersController = {
  // ...existing...

  listUsersPage(page: number, limit: number, token: string): void {
    UsersApi.getAllPaginated(token, page, limit).as('response')
  },
}
```

```typescript
// Pagination steps
When('it requests page {int} with {int} items per page',
  (page: number, limit: number) => {
    cy.get('@token').then(token => {
      UsersController.listUsersPage(page, limit, token as string)
    })
  }
)

Then('the response has pagination metadata', () => {
  cy.get('@response').its('body').then(body => {
    // Adapt according to how the API returns pagination
    const meta = body.meta ?? body.pagination ?? body
    expect(meta).to.have.any.keys('total', 'page', 'limit', 'totalPages')
  })
})

Then('the page has {int} item(s)', (count: number) => {
  cy.get('@response').its('body').then(body => {
    const items = body.data ?? body.items ?? body
    expect(items).to.have.length(count)
  })
})

Then('the items are sorted by {string} in {string} order',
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

## Permission tests by role

```typescript
// cypress/controllers/users.controller.ts (extension)
export const UsersController = {
  // ...existing...

  deleteUserAs(userId: string, role: 'admin' | 'editor' | 'viewer', token: string): void {
    UsersApi.delete(userId, token).as(`${role}DeleteResponse`)
  },
}
```

```gherkin
@api @permissions
Scenario: Only admin can delete users
  Given a test user exists
  When the viewer tries to delete the user
  Then the status code is 403
  When the editor tries to delete the user
  Then the status code is 403
  When the admin deletes the user
  Then the status code is 204
```

```typescript
// In the steps file — role tokens obtained in separate Before hooks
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

Given('a test user exists', function() {
  cy.get('@adminToken').then(token => {
    UsersController.createUserWithRole('editor', token as string)
    cy.get('@response').its('body.id').as('targetUserId')
  })
})

When('the {string} tries to delete the user', function(role: string) {
  cy.get('@targetUserId').then(userId => {
    cy.get(`@${role}Token`).then(token => {
      UsersApi.delete(userId as string, token as string).as('response')
    })
  })
})
```

---

## Retry in the controller for async resources

```typescript
// cypress/controllers/jobs.controller.ts
import { JobsApi } from '../api/jobs.api'

export const JobsController = {

  waitForJobCompletion(jobId: string, token: string, maxAttempts = 20): void {
    // Poll until the job completes or fails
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
          cy.wrap(response).as('response') // timeout — the step checks the status
        }
      })
    }

    poll()
  },
}
```

```typescript
When('it waits for the job to complete', function() {
  cy.get('@token').then(token => {
    cy.get('@jobId').then(jobId => {
      JobsController.waitForJobCompletion(jobId as string, token as string)
    })
  })
})

Then('the job completed successfully', () => {
  cy.get('@response').its('body.status').should('eq', 'completed')
})
```

---

## Schema validation in steps

```typescript
// No external library — validate with Chai's expect

Then('the response has the user schema', () => {
  cy.get('@response').its('body').then(user => {
    // Required fields
    expect(user).to.have.all.keys(['id', 'email', 'role', 'name', 'createdAt'])

    // Types
    expect(user.id).to.be.a('string')
    expect(user.email).to.be.a('string').and.include('@')
    expect(['admin', 'editor', 'viewer']).to.include(user.role)

    // Valid UUID
    expect(user.id).to.match(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    )

    // ISO datetime
    expect(user.createdAt).to.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
  })
})
```

---

## Intercepting requests for contract tests

Useful to verify that the frontend sends the correct payload:

```typescript
// In the API layer — add an intercept instead of a request for contract tests
export const UsersApiSpy = {
  interceptCreate() {
    cy.intercept('POST', `${Cypress.env('API_BASE_URL')}/users`).as('createRequest')
  },

  waitAndVerifyPayload(expectedPayload: Record<string, unknown>) {
    cy.wait('@createRequest').its('request.body').should('deep.include', expectedPayload)
  },
}

// In the controller
export const UsersController = {
  // ...existing...

  spyOnCreate(): void {
    UsersApiSpy.interceptCreate()
  },

  verifyCreatePayload(expectedPayload: Record<string, unknown>): void {
    UsersApiSpy.waitAndVerifyPayload(expectedPayload)
  },
}
```

```typescript
Then('the correct payload was sent when creating the user', () => {
  UsersController.verifyCreatePayload({
    role: 'editor',
    // email is not verified — it changes with the timestamp
  })
})
```

---

## Robust cleanup with multiple resources

```typescript
// After hook that cleans up multiple resource types
After({ tags: '@api' }, function() {
  // Clean up in reverse order of creation

  // Orders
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

  // Users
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
