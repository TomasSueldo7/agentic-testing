# Adapter — Maestro

The `.feature` is the specification; the `.yaml` flow is the implementation.

## Where each thing goes

- Flows: the folder CONFIG or the repo already uses (`.maestro/flows/`, `mobile/.maestro/`), with the same domain tree as the `.feature` files.
- Reusable subflows: per story (`subflows/`), per domain (`<domain>/common/`) and global (`common/`: login, launch, reset).
- Locators: if the repo centralizes ids and texts in modules (`elements/`), use them; do not repeat ids in the flows.
- Data: data files or `env`, never real users in the flow.

## Rules learned on real projects

- **Flow vs subflow.** A real flow has a `tags:` block; a subflow does **not** have `tags:` and is only invoked with `runFlow`. Never put `tags:` on a subflow.
- **Always filter by tag when running a folder.** `maestro test <folder>` without `--include-tags` runs every `.yaml`, subflows included, as if they were tests. The repo's scripts and any manual run pass `--include-tags`.
- **A tag shared by every real flow** (e.g. `flow`) lets you build the regression run with `--include-tags flow` without depending on each flow having the suite tag.
- **Suite tags in sync with the `.feature`.** The flow's `smoke` / `regression` mirrors exactly its scenario's `@smoke` / `@regression`. If you touch a flow for another reason and it is out of sync, fix it.
- **Always restore the device.** Every flow that changes device state (airplane mode, permissions, orientation) declares an `onFlowComplete` with a reset subflow that forces the state (`setAirplaneMode: disabled`, not a toggle). `onFlowComplete` runs even if the flow fails; a reset at the end of the flow does not.
- **Fixed orientation.** If the app or a login webview breaks in landscape, force the orientation at the start (`onFlowStart` + `setOrientation: PORTRAIT`). Maestro has no global hook: it goes in each flow.
- **Debug output inside the repo.** Pass an explicit `--test-output-dir` on the CLI; the config's `testOutputDir` is not always applied.
- **Unlocked device.** If almost everything fails in the first seconds with the same `assertVisible`, check that the device is not locked before diagnosing: it is `infra`.

## Patterns

- One flow per Scenario. An Outline = one parameterized flow or a few small flows, not a 400-line yaml.
- Login and navigation in subflows.
- Selectors: `id` first; visible text only when the element has no id (messages, toasts, titles); `childOf` + index only for children without an id.
- `extendedWaitUntil` or `assertVisible` as the wait; never a fixed `wait`.
- Assertions on the text or state of the element that matches the Then.
- Flow name and tag with the scenario ID.

## Typical command

```
maestro test <path/to/flow.yaml> --include-tags <tag>
```
