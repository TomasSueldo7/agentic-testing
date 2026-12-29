# Patrones de API con Behave + requests — Referencia avanzada

> Patrones de referencia para `test-codegen`. Se cargan solo cuando el repo no tiene una convención propia que cubra el caso. Las reglas de `.qa/conventions/` y de `.qa/CONFIG.md` siempre ganan sobre este archivo.

Patrones para situaciones que van más allá del flujo básico request/response.

Relacionado: [api-setup.md](api-setup.md) · [ui-patterns.md](ui-patterns.md)

---

## Retry en requests flaky

Para endpoints que pueden fallar por timing o rate limiting:

```python
# features/api/clients/base_client.py (extensión)

import time
from typing import Callable
import requests


def with_retry(func: Callable, max_attempts: int = 3, delay: float = 1.0):
    """Decorator para reintentar requests que fallan por razones transitorias."""
    def wrapper(*args, **kwargs):
        last_error = None
        for attempt in range(max_attempts):
            try:
                response = func(*args, **kwargs)
                # Reintentar solo en errores de servidor, no de cliente
                if response.status_code < 500:
                    return response
                last_error = f'Status {response.status_code}'
            except requests.ConnectionError as e:
                last_error = str(e)
            if attempt < max_attempts - 1:
                time.sleep(delay * (attempt + 1))  # backoff incremental
        raise AssertionError(f'Request falló después de {max_attempts} intentos: {last_error}')
    return wrapper


# En un cliente específico
class JobsClient(BaseClient):
    def get_job_status(self, job_id: str) -> dict:
        """Esperar a que un job async termine."""
        for attempt in range(20):  # hasta 10 segundos
            response = self.get(f'/jobs/{job_id}')
            response.raise_for_status()
            body = response.json()
            if body['status'] in ('completed', 'failed'):
                return body
            time.sleep(0.5)
        raise TimeoutError(f'Job {job_id} no terminó en 10 segundos')
```

---

## Validación de schema

Sin librería externa — valida con asserts descriptivos:

```python
# features/api/helpers/schema_helper.py
import json


def assert_schema(body: dict, required_fields: list[str], optional_fields: list[str] = None):
    """Verificar que el body tiene los campos requeridos."""
    errors = []

    for field in required_fields:
        if field not in body:
            errors.append(f'Campo requerido ausente: "{field}"')

    if errors:
        raise AssertionError(
            f'Schema inválido en:\n{json.dumps(body, indent=2, ensure_ascii=False)}\n'
            f'Errores:\n' + '\n'.join(f'  - {e}' for e in errors)
        )


def assert_uuid(value: str, field_name: str = 'id'):
    import uuid
    try:
        uuid.UUID(str(value))
    except ValueError:
        raise AssertionError(f'Campo "{field_name}" no es UUID válido: {value!r}')


def assert_iso_datetime(value: str, field_name: str):
    import re
    pattern = r'^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}'
    if not re.match(pattern, str(value)):
        raise AssertionError(f'Campo "{field_name}" no es ISO datetime: {value!r}')
```

Con Pydantic (si el proyecto lo usa):

```python
from pydantic import BaseModel, EmailStr
from typing import Literal

class UserSchema(BaseModel):
    id: str
    email: EmailStr
    role: Literal['admin', 'editor', 'viewer']
    name: str
    created_at: str

# En el step
@then('el body es un usuario válido')
def step_valid_user(context):
    body = context.response.json()
    try:
        user = UserSchema(**body)
    except Exception as e:
        assert False, f'Schema inválido: {e}\nBody: {body}'
```

---

## Paginación

```python
# En el cliente
def get_all_paginated(self, page_size: int = 10) -> list[dict]:
    """Obtener todos los recursos iterando páginas."""
    all_items = []
    page = 1
    while True:
        response = self.get(self.RESOURCE, params={'page': page, 'limit': page_size})
        response.raise_for_status()
        body = response.json()
        items = body.get('data', body) if isinstance(body, dict) else body
        all_items.extend(items)
        # Condición de fin — adaptar según la API
        if len(items) < page_size:
            break
        page += 1
    return all_items

# Steps de paginación
@then('la respuesta tiene paginación con {total:d} elementos en total')
def step_pagination_total(context, total: int):
    body = context.response.json()
    assert 'meta' in body or 'total' in body, 'Body sin metadata de paginación'
    actual_total = body.get('meta', {}).get('total') or body.get('total')
    assert actual_total == total, f'Total esperado: {total}, obtenido: {actual_total}'

@then('la página {page:d} tiene {count:d} elementos')
def step_page_has_items(context, page: int, count: int):
    body = context.response.json()
    items = body.get('data', body) if isinstance(body, dict) else body
    assert len(items) == count, f'Página {page}: esperados {count} items, obtenidos {len(items)}'
```

---

## Tests de roles y permisos

```python
# Fixture que crea clientes para distintos roles
@fixture
def multi_role_clients(context, **kwargs):
    """Crea clientes autenticados para admin, editor y viewer."""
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

# Steps de permisos
@then('el viewer no puede eliminar el recurso')
def step_viewer_cannot_delete(context):
    response = context.viewer_client.delete_raw(context.created_resource_id)
    assert response.status_code == 403, (
        f'Viewer debería recibir 403, obtuvo {response.status_code}'
    )

@then('el admin puede eliminar el recurso')
def step_admin_can_delete(context):
    response = context.admin_client.delete_raw(context.created_resource_id)
    assert response.status_code in (200, 204), (
        f'Admin debería poder eliminar, obtuvo {response.status_code}'
    )
```

---

## Concurrencia

```python
# Verificar idempotencia o detección de duplicados
import concurrent.futures

@then('requests concurrentes no producen duplicados')
def step_no_duplicates_on_concurrent(context):
    client = UsersClient(token=context.auth_token)
    payload = {'email': f'concurrent-{int(time.time())}@test.com', 'role': 'editor', 'name': 'Test'}

    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
        futures = [executor.submit(client.create_raw, payload) for _ in range(3)]
        responses = [f.result() for f in concurrent.futures.as_completed(futures)]

    statuses = [r.status_code for r in responses]
    successful = [s for s in statuses if s == 201]
    conflicts  = [s for s in statuses if s == 409]

    assert len(successful) == 1, f'Se esperaba 1 creación exitosa, se obtuvo: {statuses}'
    assert len(conflicts)  == 2, f'Se esperaban 2 conflictos, se obtuvo: {statuses}'
```

---

## Manejo de errores de red

```python
@then('el sistema maneja los errores de conexión de forma controlada')
def step_handles_connection_error(context):
    # Cliente apuntando a un puerto que no existe
    client = UsersClient(base_url='http://localhost:9999')
    try:
        client.get('/users')
        assert False, 'Debería haber lanzado una excepción'
    except requests.ConnectionError:
        pass  # esperado
    except requests.Timeout:
        pass  # también aceptable
```

---

## Filtros y ordenamiento

```python
@when('hace GET a "{path}" con filtro "{param}" igual a "{value}"')
def step_get_with_filter(context, path: str, param: str, value: str):
    client = UsersClient(token=context.auth_token)
    context.response = client.get(path, params={param: value})


@then('todos los elementos tienen "{field}" igual a "{expected}"')
def step_all_have_field_value(context, field: str, expected: str):
    items = context.response.json()
    if isinstance(items, dict):
        items = items.get('data', [])
    for item in items:
        actual = str(item.get(field, ''))
        assert actual == expected, (
            f'Elemento con {field}={actual!r}, esperaba {expected!r}: {item}'
        )


@then('la lista está ordenada por "{field}" de forma "{order}"')
def step_list_sorted(context, field: str, order: str):
    items = context.response.json()
    if isinstance(items, dict):
        items = items.get('data', [])
    values = [item.get(field) for item in items]
    sorted_values = sorted(values, reverse=(order == 'desc'))
    assert values == sorted_values, (
        f'Lista no ordenada por {field} {order}.\n'
        f'Obtenido: {values}\nEsperado: {sorted_values}'
    )
```
