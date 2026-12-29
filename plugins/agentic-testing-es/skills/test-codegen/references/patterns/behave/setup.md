# Setup de Behave — Configuración y CI

> Patrones de referencia para `test-codegen`. Se cargan solo cuando el repo no tiene una convención propia que cubra el caso. Las reglas de `.qa/conventions/` y de `.qa/CONFIG.md` siempre ganan sobre este archivo.

Referencia para configurar behave.ini, reporters y pipelines de CI. Si el
repo ya tiene esta configuración, `test-codegen` la respeta y no la modifica
sin pedirlo.

Relacionado: [ui-patterns.md](ui-patterns.md) · [api-setup.md](api-setup.md)

---

## behave.ini

```ini
[behave]
# Idioma de los keywords (Given/When/Then vs Dado/Cuando/Entonces)
lang = es

# Directorio de features
paths = features/

# Tags excluidos por defecto (ej: tests en desarrollo)
tags = ~@wip

# Formato de output
format = pretty
outfile = reports/behave-report.txt

# Reporters adicionales
format = json
outfile = reports/behave-report.json

# Mostrar snippets de steps no implementados
show_snippets = true

# Parar en la primera falla (útil para CI)
# stop = true

# Variables de userdata accesibles como context.config.userdata
[behave.userdata]
BASE_URL = http://localhost:3000
DRIVER = playwright
HEADLESS = true
```

---

## Estructura de proyecto de ejemplo

La estructura real del repo está en `.qa/conventions/folders.md`.

```
proyecto/
├── features/
│   ├── authentication.feature
│   ├── checkout.feature
│   ├── steps/
│   │   ├── common_steps.py
│   │   ├── authentication_steps.py
│   │   └── checkout_steps.py
│   ├── pages/
│   │   ├── login_page.py
│   │   └── checkout_page.py
│   ├── helpers/
│   │   ├── auth_helper.py
│   │   └── data_helper.py
│   ├── data/
│   │   ├── authentication_data.py
│   │   └── sample.pdf
│   └── environment.py
├── reports/
│   └── screenshots/
├── requirements.txt
├── behave.ini
└── .env.example
```

---

## requirements.txt mínimo

```
# Behave
behave>=1.2.6

# Driver: Playwright
playwright>=1.40.0

# Driver: Selenium (si aplica)
selenium>=4.15.0
webdriver-manager>=4.0.0

# Reporting
allure-behave>=2.13.0   # opcional — reportes Allure

# Testing utilities
python-dotenv>=1.0.0     # para leer .env
```

---

## Correr los tests

```bash
# Todos los tests
behave

# Por tag
behave --tags=@smoke
behave --tags=@PROJ-2029
behave --tags=~@wip              # excluir wip

# Feature específica
behave features/authentication.feature

# Scenario específico por nombre
behave --name="Login exitoso"

# Con un driver específico
behave -D DRIVER=selenium
behave -D DRIVER=playwright

# Sin headless (para debug)
behave -D HEADLESS=false

# Dry run — verificar steps sin ejecutar
behave --dry-run
```

---

## Variables de entorno para CI

```bash
# .env.example — versionar este archivo sin valores
BASE_URL=
TEST_USER_EMAIL=
TEST_USER_PASSWORD=
ADMIN_EMAIL=
ADMIN_PASSWORD=
EDITOR_EMAIL=
EDITOR_PASSWORD=
DRIVER=playwright
HEADLESS=true
API_BASE_URL=
```

```bash
# Cargar .env en desarrollo
# En environment.py before_all:
from dotenv import load_dotenv
load_dotenv('.env.test')
```

---

## GitHub Actions

```yaml
# .github/workflows/behave-tests.yml
name: Behave Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.11'

      - name: Install dependencies
        run: |
          pip install -r requirements.txt
          playwright install chromium  # solo si usa Playwright

      - name: Run tests
        env:
          BASE_URL: ${{ secrets.BASE_URL }}
          TEST_USER_EMAIL: ${{ secrets.TEST_USER_EMAIL }}
          TEST_USER_PASSWORD: ${{ secrets.TEST_USER_PASSWORD }}
          HEADLESS: 'true'
        run: |
          behave --tags=~@wip --format=json --outfile=reports/results.json

      - name: Upload screenshots on failure
        if: failure()
        uses: actions/upload-artifact@v3
        with:
          name: screenshots
          path: reports/screenshots/
```

---

## Reporte Allure (opcional)

```bash
# Instalar
pip install allure-behave

# Correr con output para Allure
behave -f allure_behave.formatter:AllureFormatter -o reports/allure-results

# Generar el reporte HTML
allure generate reports/allure-results -o reports/allure-report --clean
allure open reports/allure-report
```

---

## Debugging de steps no implementados

Cuando Behave encuentra un step sin implementar, muestra el snippet:

```
You can implement step definitions for undefined steps with these snippets:

@given(u'el usuario ingresa email "{email}"')
def step_impl(context, email):
    raise NotImplementedError(u'STEP: Given el usuario ingresa email "{email}"')
```

Copia el snippet al archivo `_steps.py` correspondiente y
reemplaza el `raise NotImplementedError` con la implementación.

Para listar todos los steps no implementados sin correr los tests:
```bash
behave --dry-run --no-skipped 2>&1 | grep "NotImplementedError"
```
