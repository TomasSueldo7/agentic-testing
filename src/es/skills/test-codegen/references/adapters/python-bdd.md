# Adapter — Behave / pytest-bdd

- Steps en el árbol que el repo ya usa (`features/steps/`, `tests/step_defs/`).
- Reutiliza step definitions existentes si el texto Gherkin coincide o es un alias claro. No dupliques "el usuario inicia sesión" en tres archivos.
- Page objects en clases Python. El step llama al page object, no al driver directo.
- Datos: fixtures de pytest, `environment.py` de behave o factories.
- Tags del feature alineados con los del plan.
- Esperas explícitas del driver (Playwright-Python, Selenium `WebDriverWait`); nunca `time.sleep`.

```
behave <ruta/al.feature> --tags=@AB-01
pytest <ruta> -k AB-01
```

Patrones profundos: `patterns/behave/`.
