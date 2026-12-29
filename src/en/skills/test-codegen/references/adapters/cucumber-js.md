# Adapter — cucumber-js (Playwright as the driver: web or Electron)

For repos where `@cucumber/cucumber` runs the `.feature` files and Playwright only drives the app (`chromium.launch`, a shared `page`, or `_electron.launch` for a desktop app). If the repo runs `.spec` files with the Playwright runner, use `playwright.md` instead.

## Where each thing goes

Use the paths from CONFIG. If they are `TODO`, read the runner config (`cucumber.config.js`, `cucumber.js`, `cucumber.mjs`):

- `paths` → where the `.feature` files are loaded from. If the paths are fixed in the config, a path on the command line does not narrow the run: filter by tag.
- `require` / `import` → where steps and support files are loaded from. A new file outside those globs never runs.
- Steps: one file per domain or area, with the name pattern the repo already uses. Not one file per scenario.
- Page / screen objects: the folder the repo uses. Locators and expected texts live there.
- Hooks, launcher, environment and users: `support/` (or equivalent). Do not create a second launcher.

## Rules

- **One definition per step phrase in the whole repo.** cucumber-js fails with "ambiguous step" when two definitions match. Before adding a step, grep its text and its expression in the steps folder and reuse the existing phrasing when the meaning is the same.
- Cucumber expressions (`{string}`, `{int}`) unless the repo uses regular expressions.
- Thin steps: create the page object and call one or two of its methods. No locators in steps.
- Scenario state: follow what the repo does (World `this` or globals such as `global.page`). Do not mix both in one file. Arrow functions do not receive `this`: if the repo uses the World, write `async function () {}`.
- A `Then` uses web-first assertions (`await expect(locator).toBeVisible()`, `toHaveText`, `toBeEnabled`): they retry. Never `if (await locator.isVisible())` followed by an assertion for a `Then`.
- Timeouts: the default comes from `setDefaultTimeout`. A per-step `{ timeout: N }` only for a step that waits on something known to be slow (app launch, backend job), and the handoff says why.
- Setup in `Before` or in the `Given`; cleanup in `After`. Tagged hooks (`Before({ tags: '@x' })`) for setup that only some scenarios need.
- **Independence:** a scenario never relies on the state the previous one left. If the app is launched once (`BeforeAll`), each scenario's `Given` (or a `Before` hook) brings the app to its known starting state: close open dialogs, log out or log in, go to the start screen. If that is not possible, report it in the approach: do not chain scenarios.
- The scenario ID is a tag on the scenario, so the runner can filter by it.
- Do not leave `failFast`, a narrowed `paths` or a hardcoded `tags` in the shared config.

## Electron (Playwright `_electron`)

- The app is launched with `_electron.launch({ executablePath, args })` and the window is `electronApp.firstWindow()`. There is no `baseURL` and there are no browser projects: the browser and device projects of a `playwright.config.*` do not apply to cucumber runs.
- New windows: `electronApp.waitForEvent('window')`. Native OS dialogs (file pickers, message boxes) are not in the DOM: stub them in the main process (`electronApp.evaluate(({ dialog }) => …)`) only if the repo already does; otherwise the scenario is `@possible-auto` with a note.
- Offline: `page.context().setOffline(true)`, and always restore it in `After`.
- Restarting the app inside a scenario goes through the repo's helper (close + launch) and must leave a live window for the next scenario.
- Embedded canvases (game engines, WebGL, Unity) cannot be inspected through the DOM. Do not automate interactions inside them with coordinates or screenshots compared against a baseline recorded by the same run. If a step depends on one, it is `@manual` (CONFIG → "Surfaces the framework cannot drive").

## Typical command

```
npx cucumber-js --config cucumber.config.js --tags "@AB-01"
```

Use the repo's script if it forwards arguments. Quote the tag expression with double quotes: single quotes do not work in Windows shells.
