# API Setup with Behave

> Reference patterns for `test-codegen`. Load them only when the repo has no house convention that covers the case. The rules in `.qa/conventions/` and `.qa/CONFIG.md` always win over this file.

Specific configuration for projects that use Behave for API testing only
(no browser), or combined with UI tests in the same repo. If the repo already
has this configuration, `test-codegen` follows it and does not change it
unless asked.

Related: [api-patterns.md](api-patterns.md) · [setup.md](setup.md)

---

## Project structure

Example structures. The repo's real structure is in
`.qa/conventions/folders.md`.

### API testing only

```
project/
├── features/
│   ├── api/
│   │   ├── users.feature
│   │   ├── products.feature
│   │   ├── steps/
│   │   │   ├── common_api_steps.py
│   │   │   ├── users_steps.py
│   │   │   └── products_steps.py
│   │   ├── clients/
│   │   │   ├── base_client.py
│   │   │   ├── users_client.py
│   │   │   └── products_client.py
│   │   ├── helpers/
│   │   │   └── schema_helper.py
│   │   └── data/
│   │       ├── users_data.py
│   │       └── products_data.py
│   └── environment.py
├── requirements.txt
├── behave.ini
└── .env.example
```

### Repo with UI + API

```
project/
├── features/
│   ├── ui/                    ← UI tests
│   │   ├── login.feature
│   │   ├── steps/
│   │   └── pages/
│   ├── api/                   ← API tests (requests)
│   │   ├── users.feature
│   │   ├── steps/
│   │   └── clients/
│   └── environment.py         ← fixtures for both
├── requirements.txt
└── behave.ini
```

---

## behave.ini for API testing

```ini
[behave]
# Only run API features by default
paths = features/api/

# Exclude tests in development
tags = ~@wip

# Output
format = pretty
outfile = reports/api-report.txt

# JSON for CI
format = json
outfile = reports/api-report.json

# Variables accessible as context.config.userdata
[behave.userdata]
API_BASE_URL = http://localhost:3000/api
```

### behave.ini for a repo with UI + API

```ini
[behave]
# Both directories
paths = features/ui/ features/api/

# Run by type with tags
# API: behave --tags=@api
# UI:  behave --tags=@ui

tags = ~@wip

[behave.userdata]
API_BASE_URL = http://localhost:3000/api
BASE_URL = http://localhost:3000
DRIVER = playwright
HEADLESS = true
```

---

## requirements.txt

```
# Runner
behave>=1.2.6

# HTTP client
requests>=2.31.0

# For repos with UI:
playwright>=1.40.0
# or selenium>=4.15.0

# Schema validation (optional)
pydantic>=2.0.0

# Reporting
allure-behave>=2.13.0

# Utilities
python-dotenv>=1.0.0
```

---

## Running the tests

```bash
# API only
behave features/api/

# UI only (repo with UI + API)
behave features/ui/

# By tag
behave --tags=@api
behave --tags=@PROJ-2029
behave --tags=@api and @happy-path

# Specific feature
behave features/api/users.feature

# Specific scenario
behave features/api/users.feature --name="GET /users returns a list"

# Dry run — verify steps without running them
behave --dry-run features/api/

# With custom environment variables
API_BASE_URL=http://staging.api.com behave features/api/
```

---

## environment.py for a repo with UI + API

```python
# features/environment.py

import os
from behave import fixture, use_fixture
from dotenv import load_dotenv

# Load environment variables
load_dotenv('.env.test')


# ── API fixtures ──────────────────────────────────────────────────

@fixture
def api_auth(context, role: str = 'user', **kwargs):
    import requests
    credentials = {
        'admin':  {'email': os.environ['ADMIN_EMAIL'],  'password': os.environ['ADMIN_PASSWORD']},
        'editor': {'email': os.environ['EDITOR_EMAIL'], 'password': os.environ['EDITOR_PASSWORD']},
        'user':   {'email': os.environ['TEST_USER_EMAIL'], 'password': os.environ['TEST_USER_PASSWORD']},
    }
    creds = credentials.get(role, credentials['user'])
    response = requests.post(f"{os.environ['API_BASE_URL']}/auth/token", json=creds)
    response.raise_for_status()
    context.auth_token = response.json()['token']
    context.created_resource_id = None
    context.created_resource_path = None
    yield context
    context.auth_token = None


# ── UI fixtures (if the repo also has UI) ────────────────────────

@fixture
def playwright_browser(context, **kwargs):
    from playwright.sync_api import sync_playwright
    pw = sync_playwright().start()
    browser = pw.chromium.launch(
        headless=os.environ.get('HEADLESS', 'true').lower() == 'true'
    )
    context.page = browser.new_page()
    context.driver_type = 'playwright'
    yield context
    context.page.close()
    browser.close()
    pw.stop()


# ── Hooks ─────────────────────────────────────────────────────────

def before_all(context):
    context.config.userdata.setdefault('API_BASE_URL', os.environ.get('API_BASE_URL', ''))
    context.config.userdata.setdefault('BASE_URL', os.environ.get('BASE_URL', ''))


def before_scenario(context, scenario):
    tags = scenario.effective_tags

    # API auth
    if 'api' in tags:
        role = 'user'
        for tag in tags:
            if tag.startswith('auth.'):
                role = tag.split('.')[1]
                break
        use_fixture(api_auth, context, role=role)

    # Browser for UI
    if 'ui' in tags or 'e2e' in tags:
        driver = context.config.userdata.get('DRIVER', 'playwright')
        if driver == 'playwright':
            use_fixture(playwright_browser, context)


def after_scenario(context, scenario):
    # Cleanup of API resources created in the test
    if hasattr(context, 'created_resource_id') and context.created_resource_id:
        import requests
        try:
            requests.delete(
                f"{os.environ['API_BASE_URL']}{context.created_resource_path}/{context.created_resource_id}",
                headers={'Authorization': f'Bearer {context.auth_token}'},
                timeout=5,
            )
        except Exception:
            pass
        finally:
            context.created_resource_id = None

    # Screenshot on failure for UI
    if scenario.status == 'failed' and hasattr(context, 'page'):
        import os
        os.makedirs('reports/screenshots', exist_ok=True)
        context.page.screenshot(path=f'reports/screenshots/{scenario.name}.png')
```

---

## GitHub Actions

```yaml
name: Behave API Tests

on: [push, pull_request]

jobs:
  api-tests:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.11'

      - name: Install dependencies
        run: pip install -r requirements.txt

      - name: Run API tests
        env:
          API_BASE_URL:        ${{ secrets.API_BASE_URL }}
          TEST_USER_EMAIL:     ${{ secrets.TEST_USER_EMAIL }}
          TEST_USER_PASSWORD:  ${{ secrets.TEST_USER_PASSWORD }}
          ADMIN_EMAIL:         ${{ secrets.ADMIN_EMAIL }}
          ADMIN_PASSWORD:      ${{ secrets.ADMIN_PASSWORD }}
        run: |
          behave features/api/ --tags=~@wip \
            --format=json --outfile=reports/api-results.json

      - name: Upload reports
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: api-test-reports
          path: reports/
```

---

## .env.example

```bash
# API
API_BASE_URL=http://localhost:3000/api/v1

# Test credentials
TEST_USER_EMAIL=
TEST_USER_PASSWORD=
ADMIN_EMAIL=
ADMIN_PASSWORD=
EDITOR_EMAIL=
EDITOR_PASSWORD=
VIEWER_EMAIL=
VIEWER_PASSWORD=

# Seeds (read-only resources)
SEED_USER_ID=

# UI (only if the repo also has UI)
BASE_URL=http://localhost:3000
DRIVER=playwright
HEADLESS=true
```
