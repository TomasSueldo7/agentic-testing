# Framework conventions — tags, naming and Gherkin style

`test-planning` reference for Steps 3 and 6. The plan's Gherkin is framework-agnostic: this file only covers how to leave it ready for `test-codegen` to consume without reinterpreting anything.

**None of this changes Gherkin syntax.** What changes per framework: how tags are consumed, which constructs break the parser when the `.feature` is executable, and what's worth respecting from the plan.

CONFIG and `.qa/conventions/` win over this file.

---

## Tag rules for any framework

- **The traceability tag goes first** (`@PROJ-150` before `@ui`, or the form in CONFIG → Gherkin tags): the Xray/Zephyr import expects it, regardless of who executes.
- **The plan tag (`@<domain>-<capability>`) is never omitted.** It lets you run the whole plan (`--grep`, `--tags`, `--include-tags`) regardless of which issues the scenarios came from.
- **Several issues → several tags** (`@PROJ-150 @PROJ-152`), never a combined tag.
- **No runner-proprietary tags** (`@focus`, `@only`, JUnit `@Tag`) unless CONFIG asks for them.

---

## Frameworks that don't execute `.feature` (Playwright, Cypress without Cucumber, Maestro, Detox)

The `.feature` is the specification; the code is the implementation. `test-codegen` maps the tags and the ID.

- Write tags as `@tag` in the Gherkin, without preformatting them for the runner.
- The scenario ID (`@AB-01`) will end up in the title or in a test tag: it must be unique and stable.
- `Scenario Outline`: the `Examples` map to a loop or a parameterized test. Keep it small (2–4 rows).
- API: the `Then` describes the observable contract (status, fields, business rules), not "the response is correct".

### Maestro (mobile)

- The `.yaml` flow doesn't replicate every tag from the `.feature`. Usually: the scenario ID, the issue IDs and the suite tags (`smoke`, `regression`). Whatever CONFIG → Tags says wins.
- That's why the `.feature`'s `@smoke` / `@regression` defines which suite the flow ends up in: choose them carefully.
- Steps that depend on real hardware (GPS, camera, airplane mode from outside the app) → consider `@possible-auto` or `@manual`. The agent can run a `@manual` one if the driver reaches it ("Route" column of the plan).

---

## Frameworks where the `.feature` is executable (Cypress + Cucumber, Behave, pytest-bdd, cucumber-js, cucumber-jvm)

The plan's Gherkin **is** the file that runs. The bar goes up:

- **Avoid `Rule:`** — several preprocessors don't support it. Flatten into several `Feature:` or groups of `Scenario:`.
- **Avoid complex Doc Strings** — prefer Data Tables for structured data.
- **Tags are the real filter** (`--tags`, `grepTags`), not documentation.
- **Localized keywords** (`Dado/Cuando/Entonces`) only if the runner is configured in that language (`lang = es` in `behave.ini`, `# language: es` in the `.feature`). Mixing keyword language and configuration breaks the parser.
- A Scenario doesn't mix `@ui` and `@api`: each layer owns its half.
- Reuse the text of steps that already exist in the repo when the meaning is the same: every new step is a new step definition.

---

## No framework — pure Gherkin

- Write as if it were executable (no `Rule:`, simple Doc Strings): it maximizes portability to Xray/Zephyr.
- In the plan, Framework = `Pure Gherkin — no implementation framework`.
- Jest + RTL or pytest without BDD: the `.feature` is the spec and the translation to tests is manual or done by `test-codegen` with the generic adapter. Note it in "Notes for the implementer".

---

## Common Gherkin style

- Feature in the CONFIG language. Don't mix languages within a Feature.
- Short Background. If it starts telling a story, it's a Scenario.
- Never `And` as the first step.
- No magic numbers without a business name ("an order of 25,000,000" → "an order above the credit limit").
- Steps describe behavior, never selectors, internal endpoints or function names: `When they save the draft`, not `When they click #save-btn`.
