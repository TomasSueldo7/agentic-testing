# Adapter — Playwright (TS or JS)

## Where each thing goes

Use the paths from CONFIG. If they are `TODO`, mimic the repo:

- Specs: next to the existing tests (`tests/`, `e2e/`, `api/tests/`).
- Page objects: `pages/`, `screens/` or the folder the repo already uses.
- Fixtures: `test.extend`, config fixtures or versioned JSON.

Do not introduce a Cucumber runner if the repo runs `.spec.ts` specs: the `.feature` stays as the specification and the spec is the implementation. If the repo already uses `@cucumber/cucumber` + Playwright, then steps + page objects.

## Rules

- Spec in domain language; locators in the page object.
- `getByRole` / `getByLabel` / `getByTestId` according to CONFIG and `conventions/selectors.md`.
- Scenario ID in the title: `test('AB-01 — <scenario>', …)`. Gherkin tags in `tag: [...]` if the repo filters by tag.
- `test.step` to map Given/When/Then if it helps the report.
- API: the `request` fixture or the repo's client. Assert the status + the body relevant to the Then; no giant snapshots unless the repo already uses them.
- `storageState` to avoid logging in on every test, if the repo already has it.
- Unique data per test (`${test.info().workerIndex}-${Date.now()}`) when the scenario creates entities.
- Waits: web-first assertions (`await expect(...).toBeVisible()`), `expect.poll`, `waitForResponse`. Never `waitForTimeout`.

## Typical command

```
npx playwright test <path/to/spec> --grep "AB-01"
```

Deep patterns (first page object, fixtures, API clients, API data): `patterns/playwright/`.
