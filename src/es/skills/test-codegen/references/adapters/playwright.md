# Adapter — Playwright (TS o JS)

## Dónde va cada cosa

Usa las rutas de CONFIG. Si están en `TODO`, imita el repo:

- Specs: junto a los tests existentes (`tests/`, `e2e/`, `api/tests/`).
- Page objects: `pages/`, `screens/` o la carpeta que el repo ya use.
- Fixtures: `test.extend`, fixtures del config o JSON versionados.

No introduzcas un runner de Cucumber si el repo corre specs `.spec.ts`: el `.feature` queda como especificación y el spec es la implementación. Si el repo ya usa `@cucumber/cucumber` + Playwright, entonces steps + page objects.

## Reglas

- Spec en lenguaje de dominio; locators en el page object.
- `getByRole` / `getByLabel` / `getByTestId` según CONFIG y `conventions/selectors.md`.
- ID del escenario en el título: `test('AB-01 — <escenario>', …)`. Tags del Gherkin en `tag: [...]` si el repo filtra por tag.
- `test.step` para mapear Given/When/Then si ayuda al reporte.
- API: fixture `request` o el cliente del repo. Aserción de status + el cuerpo relevante para el Then; sin snapshots gigantes salvo que el repo ya los use.
- `storageState` para no iniciar sesión en cada test, si el repo ya lo tiene.
- Datos únicos por test (`${test.info().workerIndex}-${Date.now()}`) cuando el escenario crea entidades.
- Esperas: aserciones web-first (`await expect(...).toBeVisible()`), `expect.poll`, `waitForResponse`. Nunca `waitForTimeout`.

## Comando típico

```
npx playwright test <ruta/al/spec> --grep "AB-01"
```

Patrones profundos (primer page object, fixtures, clientes de API, datos de API): `patterns/playwright/`.
