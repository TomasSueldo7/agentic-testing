# Adapter — Generic BDD

For cucumber-js, cucumber-jvm, webdriverio, detox, cypress-cucumber or any other step-based runner.

1. Copy the repo's real structure (step globs, packages, tsconfig).
2. One step set per domain, not one file per scenario.
3. Thin steps; page / screen objects hold the logic.
4. World / context for scenario state, not global variables.
5. The feature's tags are the runner's filter.
6. Detox: Detox matchers and synchronization with `waitFor`; do not copy Playwright patterns.

If you cannot find the convention in 2–3 example files, ask before inventing a new layout.
