# Setup de API con Behave

> Patrones de referencia para `test-codegen`. Se cargan solo cuando el repo no tiene una convención propia que cubra el caso. Las reglas de `.qa/conventions/` y de `.qa/CONFIG.md` siempre ganan sobre este archivo.

Configuración específica para proyectos que usan Behave solo para testing de
API (sin browser), o combinado con tests de UI en el mismo repo. Si el repo ya
tiene esta configuración, `test-codegen` la respeta y no la modifica sin
pedirlo.

Relacionado: [api-patterns.md](api-patterns.md) · [setup.md](setup.md)

---

## Estructura de proyecto

Estructuras de ejemplo. La estructura real del repo está en
`.qa/conventions/folders.md`.

### Solo testing de API

```
proyecto/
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

### Repo con UI + API

```
proyecto/
├── features/
│   ├── ui/                    ← tests de UI
│   │   ├── login.feature
│   │   ├── steps/
│   │   └── pages/
│   ├── api/                   ← tests de API (requests)
│   │   ├── users.feature
│   │   ├── steps/
│   │   └── clients/
│   └── environment.py         ← fixtures para ambos
├── requirements.txt
└── behave.ini
```

---

## behave.ini para testing de API

```ini
[behave]
# Solo correr features de API por defecto
paths = features/api/

# Excluir tests en desarrollo
tags = ~@wip

# Output
format = pretty
outfile = reports/api-report.txt

# JSON para CI
format = json
outfile = reports/api-report.json

# Variables accesibles como context.config.userdata
[behave.userdata]
API_BASE_URL = http://localhost:3000/api
```

### behave.ini para repo con UI + API

```ini
[behave]
# Ambos directorios
paths = features/ui/ features/api/

# Correr por tipo con tags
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

# Para repos con UI:
playwright>=1.40.0
# o selenium>=4.15.0

# Schema validation (opcional)
pydantic>=2.0.0

# Reporting
allure-behave>=2.13.0

# Utilities
python-dotenv>=1.0.0
```

---

## Correr los tests

```bash
# Solo API
behave features/api/

# Solo UI (repo con UI + API)
behave features/ui/

# Por tag
behave --tags=@api
behave --tags=@PROJ-2029
behave --tags=@api and @happy-path

# Feature específica
behave features/api/users.feature

# Scenario específico
behave features/api/users.feature --name="GET /users retorna lista"

# Dry run — verificar steps sin ejecutar
behave --dry-run features/api/

# Con variables de entorno custom
API_BASE_URL=http://staging.api.com behave features/api/
```

---

## environment.py para repo con UI + API

```python
# features/environment.py

import os
from behave import fixture, use_fixture
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv('.env.test')


# ── Fixtures de API ───────────────────────────────────────────────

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


# ── Fixtures de UI (si el repo también tiene UI) ─────────────────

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

    # Auth de API
    if 'api' in tags:
        role = 'user'
        for tag in tags:
            if tag.startswith('auth.'):
                role = tag.split('.')[1]
                break
        use_fixture(api_auth, context, role=role)

    # Browser para UI
    if 'ui' in tags or 'e2e' in tags:
        driver = context.config.userdata.get('DRIVER', 'playwright')
        if driver == 'playwright':
            use_fixture(playwright_browser, context)


def after_scenario(context, scenario):
    # Cleanup de recursos de API creados en el test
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

    # Screenshot en falla para UI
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

# Credenciales de test
TEST_USER_EMAIL=
TEST_USER_PASSWORD=
ADMIN_EMAIL=
ADMIN_PASSWORD=
EDITOR_EMAIL=
EDITOR_PASSWORD=
VIEWER_EMAIL=
VIEWER_PASSWORD=

# Seeds (recursos de solo lectura)
SEED_USER_ID=

# UI (solo si el repo también tiene UI)
BASE_URL=http://localhost:3000
DRIVER=playwright
HEADLESS=true
```
