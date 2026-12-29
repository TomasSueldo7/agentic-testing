# Adapters — índice

Carga **un solo** adapter. Es corto a propósito: dónde va cada cosa, reglas que no se negocian y el comando típico. El detalle vive en `patterns/<framework>/` y se carga solo si hace falta (ver SKILL.md, Paso 1).

| Clave de CONFIG / señal | Adapter | Patrones profundos |
|---|---|---|
| playwright-ts / playwright-js | `adapters/playwright.md` | `patterns/playwright/` |
| cypress | `adapters/cypress.md` | `patterns/cypress/` |
| cypress-cucumber | `adapters/cypress.md` + `adapters/generic-bdd.md` | `patterns/cypress-cucumber/` |
| maestro | `adapters/maestro.md` | — |
| behave / pytest-bdd | `adapters/python-bdd.md` | `patterns/behave/` |
| cucumber-js (Playwright como driver, web o Electron) | `adapters/cucumber-js.md` + `adapters/generic-bdd.md` | `patterns/playwright/` (solo page objects) |
| cucumber-jvm / webdriverio / detox | `adapters/generic-bdd.md` | — |

Si tu runner no está, usa `adapters/generic-bdd.md` y respeta las convenciones reales del repo por encima del adapter.

Las convenciones de *este* repo no van acá: van en `.qa/conventions/` y ganan.
