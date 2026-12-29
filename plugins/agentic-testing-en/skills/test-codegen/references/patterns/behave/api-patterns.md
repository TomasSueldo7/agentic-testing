# API Patterns with Behave + requests — Advanced Reference

> Reference patterns for `test-codegen`. Load them only when the repo has no house convention that covers the case. The rules in `.qa/conventions/` and `.qa/CONFIG.md` always win over this file.

Patterns for situations that go beyond the basic request/response flow.

Related: [api-setup.md](api-setup.md) · [ui-patterns.md](ui-patterns.md)

---

## Retry on flaky requests

For endpoints that can fail due to timing or rate limiting:

```python
# features/api/clients/base_client.py (extension)

import time
from typing import Callable
import requests


def with_retry(func: Callable, max_attempts: int = 3, delay: float = 1.0):
    """Decorator to retry requests that fail for transient reasons."""
    def wrapper(*args, **kwargs):
        last_error = None
        for attempt in range(max_attempts):
            try:
                response = func(*args, **kwargs)
                # Retry only on server errors, not client errors
                if response.status_code < 500:
                    return response
                last_error = f'Status {response.status_code}'
            except requests.ConnectionError as e:
                last_error = str(e)
            if attempt < max_attempts - 1:
                time.sleep(delay * (attempt + 1))  # incremental backoff
        raise AssertionError(f'Request failed after {max_attempts} attempts: {last_error}')
    return wrapper


# In a specific client
class JobsClient(BaseClient):
    def get_job_status(self, job_id: str) -> dict:
        """Wait for an async job to complete."""
        for attempt in range(20):  # up to 10 seconds
            response = self.get(f'/jobs/{job_id}')
            response.raise_for_status()
            body = response.json()
            if body['status'] in ('completed', 'failed'):
                return body
            time.sleep(0.5)
        raise TimeoutError(f'Job {job_id} did not complete in 10 seconds')
```

---

## Schema validation

Without an external library — validate with descriptive asserts:

```python
# features/api/helpers/schema_helper.py
import json


def assert_schema(body: dict, required_fields: list[str], optional_fields: list[str] = None):
    """Verify that the body has the required fields."""
    errors = []

    for field in required_fields:
        if field not in body:
            errors.append(f'Required field missing: "{field}"')

    if errors:
        raise AssertionError(
            f'Invalid schema in:\n{json.dumps(body, indent=2, ensure_ascii=False)}\n'
            f'Errors:\n' + '\n'.join(f'  - {e}' for e in errors)
        )


def assert_uuid(value: str, field_name: str = 'id'):
    import uuid
    try:
        uuid.UUID(str(value))
    except ValueError:
        raise AssertionError(f'Field "{field_name}" is not a valid UUID: {value!r}')


def assert_iso_datetime(value: str, field_name: str):
    import re
    pattern = r'^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}'
    if not re.match(pattern, str(value)):
        raise AssertionError(f'Field "{field_name}" is not an ISO datetime: {value!r}')
```

With Pydantic (if the project uses it):

```python
from pydantic import BaseModel, EmailStr
from typing import Literal

class UserSchema(BaseModel):
    id: str
    email: EmailStr
    role: Literal['admin', 'editor', 'viewer']
    name: str
    created_at: str

# In the step
@then('the body is a valid user')
def step_valid_user(context):
    body = context.response.json()
    try:
        user = UserSchema(**body)
    except Exception as e:
        assert False, f'Invalid schema: {e}\nBody: {body}'
```

---

## Pagination

```python
# In the client
def get_all_paginated(self, page_size: int = 10) -> list[dict]:
    """Get all resources by iterating through pages."""
    all_items = []
    page = 1
    while True:
        response = self.get(self.RESOURCE, params={'page': page, 'limit': page_size})
        response.raise_for_status()
        body = response.json()
        items = body.get('data', body) if isinstance(body, dict) else body
        all_items.extend(items)
        # End condition — adapt according to the API
        if len(items) < page_size:
            break
        page += 1
    return all_items

# Pagination steps
@then('the response has pagination with {total:d} items in total')
def step_pagination_total(context, total: int):
    body = context.response.json()
    assert 'meta' in body or 'total' in body, 'Body without pagination metadata'
    actual_total = body.get('meta', {}).get('total') or body.get('total')
    assert actual_total == total, f'Expected total: {total}, got: {actual_total}'

@then('page {page:d} has {count:d} items')
def step_page_has_items(context, page: int, count: int):
    body = context.response.json()
    items = body.get('data', body) if isinstance(body, dict) else body
    assert len(items) == count, f'Page {page}: expected {count} items, got {len(items)}'
```

---

## Role and permission tests

```python
# Fixture that creates contexts for different roles
@fixture
def multi_role_clients(context, **kwargs):
    """Creates authenticated clients for admin, editor, and viewer."""
    from features.api.clients.users_client import UsersClient

    def make_client(role: str) -> UsersClient:
        creds = {
            'admin':  (os.environ['ADMIN_EMAIL'],  os.environ['ADMIN_PASSWORD']),
            'editor': (os.environ['EDITOR_EMAIL'], os.environ['EDITOR_PASSWORD']),
            'viewer': (os.environ['VIEWER_EMAIL'], os.environ['VIEWER_PASSWORD']),
        }[role]
        token_resp = requests.post(
            f"{os.environ['API_BASE_URL']}/auth/token",
            json={'email': creds[0], 'password': creds[1]}
        )
        return UsersClient(token=token_resp.json()['token'])

    context.admin_client  = make_client('admin')
    context.editor_client = make_client('editor')
    context.viewer_client = make_client('viewer')

    yield context

# Permission steps
@then('the viewer cannot delete the resource')
def step_viewer_cannot_delete(context):
    response = context.viewer_client.delete_raw(context.created_resource_id)
    assert response.status_code == 403, (
        f'Viewer should get 403, got {response.status_code}'
    )

@then('the admin can delete the resource')
def step_admin_can_delete(context):
    response = context.admin_client.delete_raw(context.created_resource_id)
    assert response.status_code in (200, 204), (
        f'Admin should be able to delete, got {response.status_code}'
    )
```

---

## Concurrency

```python
# Verify idempotency or duplicate detection
import concurrent.futures

@then('concurrent requests do not produce duplicates')
def step_no_duplicates_on_concurrent(context):
    client = UsersClient(token=context.auth_token)
    payload = {'email': f'concurrent-{int(time.time())}@test.com', 'role': 'editor', 'name': 'Test'}

    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
        futures = [executor.submit(client.create_raw, payload) for _ in range(3)]
        responses = [f.result() for f in concurrent.futures.as_completed(futures)]

    statuses = [r.status_code for r in responses]
    successful = [s for s in statuses if s == 201]
    conflicts  = [s for s in statuses if s == 409]

    assert len(successful) == 1, f'Expected 1 successful creation, got: {statuses}'
    assert len(conflicts)  == 2, f'Expected 2 conflicts, got: {statuses}'
```

---

## Handling network errors

```python
@then('the system handles connection errors gracefully')
def step_handles_connection_error(context):
    # Client pointing to a port that doesn't exist
    client = UsersClient(base_url='http://localhost:9999')
    try:
        client.get('/users')
        assert False, 'It should have raised an exception'
    except requests.ConnectionError:
        pass  # expected
    except requests.Timeout:
        pass  # also acceptable
```

---

## Filters and sorting

```python
@when('it does a GET to "{path}" with filter "{param}" equal to "{value}"')
def step_get_with_filter(context, path: str, param: str, value: str):
    client = UsersClient(token=context.auth_token)
    context.response = client.get(path, params={param: value})


@then('all items have "{field}" equal to "{expected}"')
def step_all_have_field_value(context, field: str, expected: str):
    items = context.response.json()
    if isinstance(items, dict):
        items = items.get('data', [])
    for item in items:
        actual = str(item.get(field, ''))
        assert actual == expected, (
            f'Item with {field}={actual!r}, expected {expected!r}: {item}'
        )


@then('the list is sorted by "{field}" in "{order}" order')
def step_list_sorted(context, field: str, order: str):
    items = context.response.json()
    if isinstance(items, dict):
        items = items.get('data', [])
    values = [item.get(field) for item in items]
    sorted_values = sorted(values, reverse=(order == 'desc'))
    assert values == sorted_values, (
        f'List not sorted by {field} {order}.\n'
        f'Got: {values}\nExpected: {sorted_values}'
    )
```
