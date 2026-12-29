# Behave Setup — Configuration and CI

> Reference patterns for `test-codegen`. Load them only when the repo has no house convention that covers the case. The rules in `.qa/conventions/` and `.qa/CONFIG.md` always win over this file.

Reference for configuring behave.ini, reporters, and CI pipelines. If the
repo already has this configuration, `test-codegen` follows it and does not
change it unless asked.

Related: [ui-patterns.md](ui-patterns.md) · [api-setup.md](api-setup.md)

---

## behave.ini

```ini
[behave]
# Keyword language (Given/When/Then vs Dado/Cuando/Entonces)
lang = en

# Features directory
paths = features/

# Tags excluded by default (e.g. tests in development)
tags = ~@wip

# Output format
format = pretty
outfile = reports/behave-report.txt

# Additional reporters
format = json
outfile = reports/behave-report.json

# Show snippets for unimplemented steps
show_snippets = true

# Stop on the first failure (useful for CI)
# stop = true

# userdata variables accessible as context.config.userdata
[behave.userdata]
BASE_URL = http://localhost:3000
DRIVER = playwright
HEADLESS = true
```

---

## Example project structure

The repo's real structure is in `.qa/conventions/folders.md`.

```
project/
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

## Minimal requirements.txt

```
# Behave
behave>=1.2.6

# Driver: Playwright
playwright>=1.40.0

# Driver: Selenium (if applicable)
selenium>=4.15.0
webdriver-manager>=4.0.0

# Reporting
allure-behave>=2.13.0   # optional — Allure reports

# Testing utilities
python-dotenv>=1.0.0     # to read .env
```

---

## Running the tests

```bash
# All tests
behave

# By tag
behave --tags=@smoke
behave --tags=@PROJ-2029
behave --tags=~@wip              # exclude wip

# Specific feature
behave features/authentication.feature

# Specific scenario by name
behave --name="Successful login"

# With a specific driver
behave -D DRIVER=selenium
behave -D DRIVER=playwright

# Headless off (for debugging)
behave -D HEADLESS=false

# Dry run — verify steps without running them
behave --dry-run
```

---

## Environment variables for CI

```bash
# .env.example — version this file without values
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
# Load .env in development
# In environment.py before_all:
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
          playwright install chromium  # only if using Playwright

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

## Allure report (optional)

```bash
# Install
pip install allure-behave

# Run with output for Allure
behave -f allure_behave.formatter:AllureFormatter -o reports/allure-results

# Generate the HTML report
allure generate reports/allure-results -o reports/allure-report --clean
allure open reports/allure-report
```

---

## Debugging unimplemented steps

When Behave finds an unimplemented step, it shows the snippet:

```
You can implement step definitions for undefined steps with these snippets:

@given(u'the user enters email "{email}"')
def step_impl(context, email):
    raise NotImplementedError(u'STEP: Given the user enters email "{email}"')
```

Copy the snippet into the corresponding `_steps.py` file and replace the
`raise NotImplementedError` with the implementation.

To list all unimplemented steps without running the tests:
```bash
behave --dry-run --no-skipped 2>&1 | grep "NotImplementedError"
```
