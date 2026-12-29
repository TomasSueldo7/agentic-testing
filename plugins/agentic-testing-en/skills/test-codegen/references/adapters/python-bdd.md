# Adapter — Behave / pytest-bdd

- Steps in the tree the repo already uses (`features/steps/`, `tests/step_defs/`).
- Reuse existing step definitions if the Gherkin text matches or is a clear alias. Do not duplicate "the user logs in" across three files.
- Page objects as Python classes. The step calls the page object, not the driver directly.
- Data: pytest fixtures, behave's `environment.py` or factories.
- Feature tags aligned with the plan's.
- Explicit driver waits (Playwright-Python, Selenium `WebDriverWait`); never `time.sleep`.

```
behave <path/to.feature> --tags=@AB-01
pytest <path> -k AB-01
```

Deep patterns: `patterns/behave/`.
