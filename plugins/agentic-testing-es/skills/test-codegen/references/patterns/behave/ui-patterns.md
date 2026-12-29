# Patrones de Behave (UI) — Referencia avanzada

> Patrones de referencia para `test-codegen`. Se cargan solo cuando el repo no tiene una convención propia que cubra el caso. Las reglas de `.qa/conventions/` y de `.qa/CONFIG.md` siempre ganan sobre este archivo.

Patrones para situaciones que van más allá del flujo básico.

Relacionado: [setup.md](setup.md) · [api-patterns.md](api-patterns.md)

---

## Estrategias de espera

### Playwright-Python — auto-waiting

Playwright hace auto-wait en la mayoría de las acciones. Evita los sleeps manuales.

```python
# ✅ Playwright espera automáticamente
context.page.get_by_role('button', name='Guardar').click()
context.page.get_by_role('heading', name='Dashboard').wait_for()

# ❌ Sleep manual innecesario
import time
time.sleep(2)
context.page.get_by_role('button', name='Guardar').click()
```

Cuándo sí usar un wait explícito:

```python
# Esperar a que un elemento desaparezca
context.page.get_by_test_id('loading-spinner').wait_for(state='hidden')

# Esperar una URL específica
context.page.wait_for_url('**/dashboard')

# Esperar una respuesta de red
with context.page.expect_response('**/api/users') as response_info:
    context.page.get_by_role('button', name='Cargar').click()
response = response_info.value
assert response.status == 200
```

### Selenium — explicit waits

Selenium requiere waits explícitos. Nunca uses `implicitly_wait` para
lógica de negocio — solo como fallback global.

```python
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.common.by import By

# Esperar a que un elemento sea visible
wait = WebDriverWait(context.browser, timeout=10)
element = wait.until(
    EC.visibility_of_element_located((By.CSS_SELECTOR, '[role="alert"]'))
)

# Esperar a que un elemento desaparezca
wait.until(EC.invisibility_of_element_located((By.CSS_SELECTOR, '[data-testid="spinner"]')))

# Esperar la URL
wait.until(EC.url_contains('/dashboard'))

# Helper reutilizable de Selenium
def wait_for_element(browser, selector, timeout=10):
    return WebDriverWait(browser, timeout).until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, selector))
    )
```

---

## Tabla de datos con Behave (Data Table)

Para steps que reciben datos tabulares del `.feature`:

```gherkin
Scenario: Crear usuario con múltiples campos
  Given los siguientes datos de usuario:
    | campo    | valor              |
    | nombre   | Juan García        |
    | email    | juan@test.com      |
    | rol      | editor             |
```

```python
@given('los siguientes datos de usuario')
def step_user_data(context):
    # context.table tiene las filas de la tabla
    user_data = {row['campo']: row['valor'] for row in context.table}
    context.user_data = user_data
```

Para tablas de múltiples registros:

```gherkin
Given existen los siguientes usuarios:
  | nombre       | email              | rol    |
  | Juan García  | juan@test.com      | editor |
  | Ana López    | ana@test.com       | viewer |
```

```python
@given('existen los siguientes usuarios')
def step_existing_users(context):
    context.users = [dict(row) for row in context.table]
    for user in context.users:
        # crear vía API o UI
        pass
```

---

## Múltiples ventanas / pestañas

### Playwright-Python

```python
# Esperar a que se abra una nueva página
with context.page.context.expect_page() as new_page_info:
    context.page.get_by_role('link', name='Abrir en nueva pestaña').click()
new_page = new_page_info.value
new_page.wait_for_load_state()
assert '/documento/' in new_page.url
```

### Selenium

```python
# Guardar el handle de la ventana original
original_window = context.browser.current_window_handle

# Hacer clic en el link que abre una nueva ventana
context.browser.find_element(By.LINK_TEXT, 'Abrir').click()

# Cambiar a la nueva ventana
WebDriverWait(context.browser, 10).until(EC.number_of_windows_to_be(2))
new_window = [w for w in context.browser.window_handles if w != original_window][0]
context.browser.switch_to.window(new_window)

# Volver a la ventana original
context.browser.switch_to.window(original_window)
```

---

## Upload de archivos

### Playwright-Python

```python
# Input de archivo
context.page.get_by_label('Adjuntar documento').set_input_files('features/data/sample.pdf')

# Múltiples archivos
context.page.get_by_label('Adjuntos').set_input_files([
    'features/data/file1.pdf',
    'features/data/file2.pdf',
])
```

### Selenium

```python
# El input[type=file] acepta send_keys con la ruta absoluta
import os
file_path = os.path.abspath('features/data/sample.pdf')
context.browser.find_element(By.CSS_SELECTOR, 'input[type="file"]').send_keys(file_path)
```

---

## Interceptar requests — Playwright-Python

```python
# Mockear una respuesta
def mock_users_response(route):
    route.fulfill(
        status=200,
        content_type='application/json',
        body='{"users": [{"id": "1", "name": "Mock User"}]}'
    )

context.page.route('**/api/users', mock_users_response)
context.page.goto('/users')

# Limpiar el mock después
context.page.unroute('**/api/users')
```

---

## Steps compartidos entre features

Para steps genéricos reutilizables en múltiples features,
crea un archivo `features/steps/common_steps.py`:

```python
# features/steps/common_steps.py
from behave import given, when, then


@given('el usuario está en la página "{page_name}"')
def step_navigate_to_page(context, page_name):
    pages = {
        'login':     '/login',
        'dashboard': '/dashboard',
        'usuarios':  '/users',
    }
    url = pages.get(page_name.lower(), f'/{page_name.lower()}')
    if context.driver_type == 'playwright':
        context.page.goto(f"{context.config.userdata['BASE_URL']}{url}")
    else:
        context.browser.get(f"{context.config.userdata['BASE_URL']}{url}")


@then('ve el texto "{text}"')
def step_see_text(context, text):
    if context.driver_type == 'playwright':
        assert context.page.get_by_text(text).is_visible(), \
            f'Texto "{text}" no visible en la página'
    else:
        from selenium.webdriver.common.by import By
        elements = context.browser.find_elements(By.XPATH, f'//*[contains(text(), "{text}")]')
        assert elements and elements[0].is_displayed(), \
            f'Texto "{text}" no visible en la página'


@then('la URL contiene "{path}"')
def step_url_contains(context, path):
    if context.driver_type == 'playwright':
        assert path in context.page.url, \
            f'URL esperada contiene "{path}" pero URL actual es "{context.page.url}"'
    else:
        assert path in context.browser.current_url, \
            f'URL esperada contiene "{path}" pero URL actual es "{context.browser.current_url}"'
```

---

## Captura de screenshots en fallas

Normalmente ya está incluida en `environment.py` (ver [setup.md](setup.md)).
Para forzar un screenshot en un step:

```python
@then('verifico el estado visual de la página')
def step_visual_check(context):
    if context.driver_type == 'playwright':
        context.page.screenshot(path='reports/screenshots/visual-check.png')
    else:
        context.browser.save_screenshot('reports/screenshots/visual-check.png')
```

---

## Accesibilidad con axe-playwright-python

```python
# requirements.txt: axe-playwright-python
from axe_playwright_python.sync_playwright import Axe

@then('la página no tiene errores de accesibilidad')
def step_accessibility(context):
    axe = Axe()
    results = axe.run(context.page)
    violations = results.get('violations', [])
    assert len(violations) == 0, \
        f'Se encontraron {len(violations)} errores de accesibilidad:\n' + \
        '\n'.join(f'- {v["description"]}' for v in violations)
```
