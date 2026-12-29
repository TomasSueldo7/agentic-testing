# Behave Patterns (UI) — Advanced Reference

> Reference patterns for `test-codegen`. Load them only when the repo has no house convention that covers the case. The rules in `.qa/conventions/` and `.qa/CONFIG.md` always win over this file.

Patterns for situations that go beyond the basic flow.

Related: [setup.md](setup.md) · [api-patterns.md](api-patterns.md)

---

## Wait strategies

### Playwright-Python — auto-waiting

Playwright auto-waits on most actions. Avoid manual sleeps.

```python
# ✅ Playwright waits automatically
context.page.get_by_role('button', name='Save').click()
context.page.get_by_role('heading', name='Dashboard').wait_for()

# ❌ Unnecessary manual sleep
import time
time.sleep(2)
context.page.get_by_role('button', name='Save').click()
```

When to actually use an explicit wait:

```python
# Wait for an element to disappear
context.page.get_by_test_id('loading-spinner').wait_for(state='hidden')

# Wait for a specific URL
context.page.wait_for_url('**/dashboard')

# Wait for a network response
with context.page.expect_response('**/api/users') as response_info:
    context.page.get_by_role('button', name='Load').click()
response = response_info.value
assert response.status == 200
```

### Selenium — explicit waits

Selenium requires explicit waits. Never use `implicitly_wait` for business
logic — only as a global fallback.

```python
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.common.by import By

# Wait for an element to be visible
wait = WebDriverWait(context.browser, timeout=10)
element = wait.until(
    EC.visibility_of_element_located((By.CSS_SELECTOR, '[role="alert"]'))
)

# Wait for an element to disappear
wait.until(EC.invisibility_of_element_located((By.CSS_SELECTOR, '[data-testid="spinner"]')))

# Wait for a URL
wait.until(EC.url_contains('/dashboard'))

# Reusable helper in a Selenium helper
def wait_for_element(browser, selector, timeout=10):
    return WebDriverWait(browser, timeout).until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, selector))
    )
```

---

## Data Table with Behave

For steps that receive tabular data from the `.feature`:

```gherkin
Scenario: Create a user with multiple fields
  Given the following user data:
    | field  | value          |
    | name   | Juan García    |
    | email  | juan@test.com  |
    | role   | editor         |
```

```python
@given('the following user data')
def step_user_data(context):
    # context.table has the table rows
    user_data = {row['field']: row['value'] for row in context.table}
    context.user_data = user_data
```

For tables with multiple records:

```gherkin
Given the following users exist:
  | name         | email          | role   |
  | Juan García  | juan@test.com  | editor |
  | Ana López    | ana@test.com   | viewer |
```

```python
@given('the following users exist')
def step_existing_users(context):
    context.users = [dict(row) for row in context.table]
    for user in context.users:
        # create via API or UI
        pass
```

---

## Multi-window / Multi-tab

### Playwright-Python

```python
# Wait for a new page to open
with context.page.context.expect_page() as new_page_info:
    context.page.get_by_role('link', name='Open in new tab').click()
new_page = new_page_info.value
new_page.wait_for_load_state()
assert '/document/' in new_page.url
```

### Selenium

```python
# Save the original window handle
original_window = context.browser.current_window_handle

# Click the link that opens a new window
context.browser.find_element(By.LINK_TEXT, 'Open').click()

# Switch to the new window
WebDriverWait(context.browser, 10).until(EC.number_of_windows_to_be(2))
new_window = [w for w in context.browser.window_handles if w != original_window][0]
context.browser.switch_to.window(new_window)

# Return to the original window
context.browser.switch_to.window(original_window)
```

---

## File upload

### Playwright-Python

```python
# File input
context.page.get_by_label('Attach document').set_input_files('features/data/sample.pdf')

# Multiple files
context.page.get_by_label('Attachments').set_input_files([
    'features/data/file1.pdf',
    'features/data/file2.pdf',
])
```

### Selenium

```python
# The input[type=file] accepts send_keys with the absolute path
import os
file_path = os.path.abspath('features/data/sample.pdf')
context.browser.find_element(By.CSS_SELECTOR, 'input[type="file"]').send_keys(file_path)
```

---

## Intercepting requests — Playwright-Python

```python
# Mock a response
def mock_users_response(route):
    route.fulfill(
        status=200,
        content_type='application/json',
        body='{"users": [{"id": "1", "name": "Mock User"}]}'
    )

context.page.route('**/api/users', mock_users_response)
context.page.goto('/users')

# Clear the mock afterward
context.page.unroute('**/api/users')
```

---

## Steps shared between features

For generic steps reusable across multiple features, create a
`features/steps/common_steps.py` file:

```python
# features/steps/common_steps.py
from behave import given, when, then


@given('the user is on the "{page_name}" page')
def step_navigate_to_page(context, page_name):
    pages = {
        'login':     '/login',
        'dashboard': '/dashboard',
        'users':     '/users',
    }
    url = pages.get(page_name.lower(), f'/{page_name.lower()}')
    if context.driver_type == 'playwright':
        context.page.goto(f"{context.config.userdata['BASE_URL']}{url}")
    else:
        context.browser.get(f"{context.config.userdata['BASE_URL']}{url}")


@then('they see the text "{text}"')
def step_see_text(context, text):
    if context.driver_type == 'playwright':
        assert context.page.get_by_text(text).is_visible(), \
            f'Text "{text}" not visible on the page'
    else:
        from selenium.webdriver.common.by import By
        elements = context.browser.find_elements(By.XPATH, f'//*[contains(text(), "{text}")]')
        assert elements and elements[0].is_displayed(), \
            f'Text "{text}" not visible on the page'


@then('the URL contains "{path}"')
def step_url_contains(context, path):
    if context.driver_type == 'playwright':
        assert path in context.page.url, \
            f'Expected URL to contain "{path}" but current URL is "{context.page.url}"'
    else:
        assert path in context.browser.current_url, \
            f'Expected URL to contain "{path}" but current URL is "{context.browser.current_url}"'
```

---

## Capturing screenshots on failure

Usually already included in `environment.py` (see [setup.md](setup.md)).
To force a screenshot in a step:

```python
@then('I check the visual state of the page')
def step_visual_check(context):
    if context.driver_type == 'playwright':
        context.page.screenshot(path='reports/screenshots/visual-check.png')
    else:
        context.browser.save_screenshot('reports/screenshots/visual-check.png')
```

---

## Accessibility with axe-playwright-python

```python
# requirements.txt: axe-playwright-python
from axe_playwright_python.sync_playwright import Axe

@then('the page has no accessibility errors')
def step_accessibility(context):
    axe = Axe()
    results = axe.run(context.page)
    violations = results.get('violations', [])
    assert len(violations) == 0, \
        f'Found {len(violations)} accessibility errors:\n' + \
        '\n'.join(f'- {v["description"]}' for v in violations)
```
